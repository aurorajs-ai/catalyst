## Context

El pipeline actual de type handlers (`src/modules/type-handlers/`) se compone de:

1. **FieldSchema** (`shared/type-handler.types.ts`): array de entries con `name`, `type`, `nullable`, `maxLength`, `enumOptions`, `decimals`, `rules`.
2. **Handlers por tipo** (`handlers/*.type-handler.ts`): implementan `validate?` / `sanitize?` / `format?`. Registro estático en `shared/type-handler.mapper.ts` (`typeHandlers: Record<string, TypeHandler>`).
3. **Funciones puras** (`functions/*.function{,s}.ts`): `sanitizeRecord` y `formatRecord`, que iteran el schema de un aggregate y aplican los handlers correspondientes.
4. **Decoradores** (`decorators/*.decorator.ts`): `@Sanitize` (in), `@Format` (out), `@ApplySchema` (both).

Este pipeline reemplaza al dúo legacy **Value Objects + Mapper** (ver `iam-account.mapper.ts` y `domain/value-objects/` en aurora) como punto único de validación y transformación. El mapper legacy llamaba recursivamente a `IamUserMapper.mapModelToAggregate(account.user, cQMetadata)` cuando cargaba un account con sus relaciones — la responsabilidad de aplicar timezone, validar UUID, etc. en niveles anidados estaba **explícita y duplicada** en cada mapper.

El pipeline nuevo declarativo no tiene equivalente de esa recursión. Itera sólo las entries del schema del aggregate root y ignora claves cargadas por `QueryStatement.include`. Esto es la causa del agujero P0 documentado en el ROADMAP de catalyst-cli (SPEC-07).

Stakeholders:
- Consumers upstream del core (aurora-catalyst, aurora, aurora-dev): dependen de que el pipeline reemplace al mapper legacy sin regresiones de seguridad.
- catalyst-cli: genera `*.field-schema.ts` desde YAML; depende del contrato nuevo de `FieldSchema` para emitir entries de relación.
- Usuarios del framework: no tocan `formatRecord` ni `sanitizeRecord` directamente — usan los decoradores; el contrato del decorador es lo único expuesto.

Constraints:
- **Backward compatibility**: schemas existentes (sin entries `relation`) SHALL comportarse idénticos al pipeline previo. Ningún consumer existente recompila ni cambia código.
- **Función pura**: `formatRecord` y `sanitizeRecord` siguen siendo puras — sin side effects, sin dependencia de ORM ni contexto de request.
- **Single-pass**: no introducimos una fase de "resolver relaciones" separada; la recursión se integra en el mismo loop.
- **Thread-safe**: nada de estado global.

## Goals / Non-Goals

**Goals:**

- Declarar relaciones dentro del `FieldSchema` como entries de primera clase con cardinalidad y thunk al schema target.
- Recursión simétrica en `formatRecord` y `sanitizeRecord` sobre entries de tipo `relation`.
- Errores de validación anidados con path completo en notación de puntos (`user.password: ...`).
- Acumulación de errores a través del árbol de recursión — una sola `BadRequestException` al final.
- Propagación de `timezone` a todos los niveles.
- Backward compatibility byte-a-byte para schemas sin relaciones.
- Documentación del contrato en `TYPE-HANDLERS.md`.

**Non-Goals:**

- **Validar columnas del pivot en relaciones many-to-many.** La recursión aplica al aggregate target (p. ej. cada `IamRole` en `account.roles`), no a propiedades exclusivas del pivot (`IamRoleAccount.assignedAt`). Si el cliente necesita validar pivot, hace query directa a la entidad pivot con su propio `@Format`.
- **Guard de ciclos vía `WeakSet`.** Por construcción `formatRecord` empieza con `JSON.parse(JSON.stringify(record))` que lanza en referencias circulares antes de entrar al loop. `sanitizeRecord` recibe un payload ya deserializado de JSON (HTTP body) — imposible tener ciclos. La protección es innecesaria hasta que aparezca un caso concreto.
- **Integración con Sequelize.** El pipeline sigue ignorando el ORM. La detección de relaciones NO lee metadata del modelo; se basa exclusivamente en las entries `type: 'relation'` que el generador (o el usuario) declare en el `FieldSchema`.
- **Registro global de schemas.** Rechazada. Se usa thunk `target: () => FieldSchema[]` — resuelve ciclos de import, no requiere bootstrap, no acopla a side effects de módulo.
- **Auto-generación del schema en runtime** desde el modelo Sequelize. Fuera de scope; catalyst-cli genera en build time.
- **Error con stack trace completo** del path anidado (más allá del prefijo del nombre del field). Los mensajes llevan path; el stack queda como ahora.

## Decisions

### Decisión 1: Discriminated union en `FieldSchema` con variant `relation`

**Elegido:** `FieldSchema` pasa de `interface` a `type` unión discriminada por `type`. La variant nueva es:

```typescript
export type FieldSchema =
  | FieldSchemaScalar
  | FieldSchemaRelation;

export interface FieldSchemaScalar {
  name: string;
  type: string;            // 'id' | 'varchar' | 'password' | 'timestamp' | ... (keys de typeHandlers)
  nullable?: boolean;
  maxLength?: number;
  enumOptions?: string[];
  decimals?: [number, number];
  rules?: Record<string, unknown>;
}

export interface FieldSchemaRelation {
  name: string;
  type: 'relation';
  cardinality: 'one' | 'many';
  target: () => FieldSchema[];  // thunk: rompe ciclos de import
}
```

**Alternativa descartada 1:** Campo `relation?: { ... }` opcional en el mismo interface.

- Rompe la simplicidad del discriminator: el branch del loop requeriría `if (field.relation !== undefined)` en lugar de `if (field.type === 'relation')`. Menos type-safe.
- Hace que un field mal formado (`type: 'varchar'` + `relation: { ... }`) sea representable.

**Alternativa descartada 2:** Prefijo en `name` (convención: relaciones con `$`).

- Encoding frágil, no self-documenting, rompe compat con YAML names.

**Rationale:** El discriminant exhaustivo hace que TypeScript fuerce el manejo de ambas ramas en cualquier código que itere el schema. Es el patrón idiomático para esto.

### Decisión 2: Target como thunk `() => FieldSchema[]`

**Elegido:** `target` es una función que retorna el schema. Se invoca al recursar.

**Alternativa descartada:** Referencia directa `target: FieldSchema[]`.

- Schemas bidireccionales (`IamAccount` declara relation a `IamUser`, `IamUser` declara relation de vuelta a `IamAccount`) requieren que ambos módulos importen el otro. Imposible sin thunk — ciclo de módulo. El thunk difiere la resolución a runtime, cuando ambos módulos ya están cargados.

**Rationale:** Patrón estándar para resolver ciclos de import (React lazy, zod lazy, etc.). Coste: un `()` adicional por recursión. Beneficio: habilita schemas bidireccionales sin splitting forzado de módulos.

### Decisión 3: Recursión cardinality-aware

**Elegido:** La entry `relation` declara `cardinality: 'one' | 'many'`. El loop decide cómo recursar:

```
si field.type === 'relation':
  si !(field.name in result): continue
  target = field.target()
  si field.cardinality === 'one':
    result[field.name] = recurse(result[field.name], target, ...)
  si field.cardinality === 'many':
    result[field.name] = result[field.name].map(r => recurse(r, target, ...))
  continue
```

**Alternativa descartada:** Inferir cardinality en runtime (`Array.isArray(result[field.name])`).

- Frágil: un one-to-one con valor `null` o vacío se detecta como no-array y se intenta recursar sobre `null`. Requiere guards adicionales.
- Cuando el YAML ya dice si es `many-to-one` / `one-to-many`, declararlo es coste cero y elimina ambigüedad.

**Rationale:** Declarativo > inferido. El generador de catalyst-cli mapea 1-a-1 cardinality desde el YAML sin heurística.

### Decisión 4: Path-aware errors con acumulador compartido

**Elegido:** `sanitizeRecord` admite un `pathPrefix` opcional (default `''`). Los errores se acumulan en un array compartido pasado por referencia a todas las llamadas recursivas. El error final es `BadRequestException(errors)` en la llamada raíz.

```typescript
function sanitizeRecord(payload, schema, timezone, pathPrefix = '', errors = []) {
  for (field of schema) {
    const fieldPath = pathPrefix ? `${pathPrefix}.${field.name}` : field.name;
    if (field.type === 'relation') {
      // recursa con pathPrefix = fieldPath y el mismo `errors`
      continue;
    }
    try { handler.validate(..., { fieldName: fieldPath, ... }); }
    catch (e) { errors.push(e.message); }
    // sanitize sin throw
  }
  if (pathPrefix === '' && errors.length > 0) throw new BadRequestException(errors);
  return result;
}
```

El `options.fieldName` pasado al handler ya será el path completo, así que `PasswordTypeHandler` no necesita saber de anidamiento: construye el mensaje con el nombre que recibe.

**Alternativa descartada 1:** Mensajes sin path (comportamiento actual).

- Rechazado por el usuario: los formularios del frontend necesitan path para mapear errores a FormControls anidadas.

**Alternativa descartada 2:** Throw inmediato en cada nivel y catch en la raíz.

- El acumulador actual ya colecta todos los errores antes de tirar. Perder esa propiedad degradaría UX (cliente ve un error, fixea, recibe otro).

**Rationale:** El prefijo de path es transparente a los handlers (reciben `fieldName` completo). Cero cambio en la lógica de cada handler.

### Decisión 5: `formatRecord` no acumula errores (sólo recursa)

**Elegido:** `formatRecord` no valida — sólo formatea. La recursión es más simple: iterar, aplicar `handler.format`, y en relaciones recursar. No hay acumulador de errores porque el output no falla por datos inválidos (ya se persistieron así).

**Rationale:** Separación de responsabilidades. Sanitize es input-side (puede fallar); format es output-side (nunca falla por schema).

### Decisión 6: `JSON.parse(JSON.stringify(record))` se mantiene en la raíz, NO en la recursión

**Elegido:** El clon serializado sólo pasa una vez en la llamada raíz de `formatRecord`. Las llamadas recursivas reciben ya objetos planos (sub-árboles del clon root) y mutan in-place sus keys. Beneficio: O(n) una sola vez, no O(n²).

**Rationale:** El clon raíz ya transforma TODO el árbol a objetos planos; recursar sobre él es seguro sin re-clonar. `sanitizeRecord` recibe un payload ya plano — no necesita clonar nunca a nivel root (hoy hace `{ ...payload }`; mantenemos ese spread superficial a nivel root y mutación en niveles internos).

### Decisión 7: Relation `null` o ausente → no-op

**Elegido:** Si la key no está en el record, se salta (mismo comportamiento que entries scalar con `!(field.name in result)`). Si está pero es `null` (one-to-one opcional no cargado), tampoco se recursa — se deja `null` tal cual.

**Rationale:** Relaciones nullable son legítimas (account.user puede ser `null` para service accounts). Recursar sobre `null` sería error artificial.

### Decisión 8: Pivot columns out-of-scope

**Elegido:** En una many-to-many, `result.roles[i]` es el aggregate target (`IamRole`). Si Sequelize expone el pivot inline (p. ej. `result.roles[i].IamRoleAccount.assignedAt`), esa sub-estructura NO se recursa por este pipeline.

**Alternativa descartada:** Declarar pivot como relation entry anidada.

- Doble árbol de recursión por relación. Complica el contrato sin necesidad — el usuario confirmó que pivot queda out-of-scope en esta entrega.

**Rationale:** KISS. Si algún día se necesita validar pivot, se añade un mecanismo específico. Hoy, YAGNI.

### Decisión 9: Sin WeakSet defensivo

**Elegido:** No hay guard contra ciclos de objeto. Razones: (1) `JSON.parse(JSON.stringify(record))` en la raíz de `formatRecord` lanza en referencias circulares antes de entrar al loop; (2) `sanitizeRecord` recibe payloads HTTP (JSON deserializado, sin ciclos por construcción); (3) `include` de Sequelize es un árbol finito explícito, no genera ciclos de datos aunque el modelo los permita.

**Rationale:** No añadir complejidad contra un problema que no puede ocurrir.

## Risks / Trade-offs

- **Generador catalyst-cli desfasado** → durante la ventana entre que se publica core-back y se actualiza catalyst-cli, schemas NO tendrán entries `relation` → la fuga sigue. Mitigación: change de catalyst-cli arranca inmediatamente después; mientras tanto, `catalyst-field-schema` skill documenta workarounds manuales.
- **Schemas compuestos a mano que olviden el thunk** → `target` como valor directo produciría error de tipo (el union type exige función). TypeScript lo pilla en compile time.
- **Pérdida de errores por mala composición de paths** (p. ej. `user..password` por bug) → tests unitarios cubren este caso; los paths se computan con guard para prefijo vacío.
- **Performance en respuestas grandes con relaciones profundas** → recursión es O(n) sobre total de fields del árbol. Para una respuesta típica (1 aggregate con 3 relaciones × 10 fields cada una = 40 operaciones), despreciable comparado con la query SQL. No introducimos bucles anidados extra.
- **Mensajes de error que sean parseados por clients existentes** → el formato cambia sólo para errors anidados (antes no existían; eran silentes por el bug). Clients nuevos no tienen expectativa previa. Backward compat de facto.

## Migration Plan

1. Merge del change y publicación de `@aurorajs.dev/core-back` con minor bump (p. ej. `X.Y.Z` → `X.(Y+1).0`).
2. Consumers (catalyst-cli, aurora, aurora-dev) actualizan el pin al nuevo minor. Sin cambios de código requeridos — schemas sin relaciones siguen funcionando idénticos.
3. catalyst-cli aterriza su change `emit-relation-field-schema-entries` — a partir de ahí, cada `catalyst generate` emite schemas con entries `relation` y el fix se activa.
4. Proyectos que usan aurora-catalyst corren `catalyst generate` y re-deploy. La fuga de password y el resto de problemas anidados quedan cerrados.

**Rollback:** Revertir el minor bump. Schemas con entries `relation` emitidos por catalyst-cli vuelven a ser ignorados silenciosamente (no hay handler para `type: 'relation'` en la versión vieja). Pérdida del fix pero no error en runtime.

## Open Questions

Ninguna pendiente. Todas las decisiones de diseño están cerradas:

- Target como thunk (confirmado).
- Path-aware errors con acumulador (confirmado por el usuario).
- Pivot out-of-scope (confirmado por el usuario con el ejemplo empresa-empleado).
- Creates anidados son patrón real → sanitize recursivo mandatorio (confirmado).
- No WeakSet defensivo (confirmado tras aclaración del usuario).
