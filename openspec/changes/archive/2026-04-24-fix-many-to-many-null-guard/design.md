## Context

El CLI genera un Sequelize repository por aggregate desde la plantilla `__bounded_context_name__-sequelize-__module_name__.repository.ts.eta`. Cuando el aggregate declara una o más relaciones `many-to-many` en el YAML, la plantilla emite DOS hooks en el repository:

1. `createdAggregateHook(aggregate, model, createOptions)` — llamado después del insert del aggregate, itera los arrays m2m del payload y hace `model.$add('<relation>', ids, ...)` para persistir las asociaciones en la tabla pivot.
2. `updatedByIdAggregateHook(aggregate, model, updateByIdOptions)` — análogo para update, usa `model.$set('<relation>', ids, ...)`.

**Estado actual del template** (`...-sequelize-...repository.ts.eta`):

```eta
// LÍNEA 49 — createdAggregateHook (BUGGY):
if (aggregate?.<%= it.fmt.toCamelCase(it.mappers.getPropertyName(prop)) %>.length > 0)

// LÍNEA 76 — updatedByIdAggregateHook (CORRECTO):
if (Array.isArray(aggregate?.<%= it.fmt.toCamelCase(it.mappers.getPropertyName(prop)) %>))
```

El optional chaining `aggregate?.prop` evalúa a `undefined` si `aggregate` es `null`/`undefined`, pero acceder `.length` a `undefined` lanza `TypeError: Cannot read properties of undefined (reading 'length')`. El guard correcto requiere `?.` ANTES de `.length` o (mejor) un `Array.isArray()` check.

**DTO generado del aggregate** (ver p.ej. `backend/src/@api/iam/account/dto/iam-create-account.dto.ts`):

```typescript
@ApiProperty({ type: [String], description: '...' })
roleIds?: string[];   // opcional — cliente puede omitirlo
tenantIds?: string[]; // opcional
```

Los arrays m2m están marcados como opcionales en el DTO (coherente con el YAML que declara `type: relationship, nullable: true`). Clientes legítimos los omiten → repositorio crashea.

**Pipeline del fallo**:

1. Cliente POSTea payload sin `roleIds`.
2. `@ApplySchema(IamAccountFieldSchema)` → `sanitizeRecord` sin errores (los m2m no están en el FieldSchema generado por este CLI, son parte del DTO pero no del schema de recursión). `roleIds === undefined` sigue.
3. Handler llama a `createService.main(payload)` → `repository.create(payload)`.
4. Sequelize persiste el aggregate. Éxito.
5. `SequelizeCatalystRepository` invoca `createdAggregateHook(aggregate, model, createOptions)` automáticamente tras el insert.
6. El hook evalúa `aggregate?.roleIds.length > 0`. `aggregate.roleIds === undefined`. `undefined.length` → TypeError.
7. NestJS exception filter mapea la excepción a HTTP 409 Conflict con el mensaje del TypeError. Cliente ve un 409 críptico pero el aggregate ya está persistido en DB.

Este comportamiento inconsistente (INSERT OK + error 409) es lo que hace el bug difícil de diagnosticar.

**Stakeholders**: el maintainer del CLI (coherencia del generador), los consumers (aurora, aurora-catalyst, aurora-dev — todos los proyectos con aggregates many-to-many), y los desarrolladores de clientes HTTP (deberían poder omitir campos opcionales sin que el servidor crashee).

**Constraints**:

- El template ya tiene el patrón correcto en el update hook — la consistencia con él es el menor cambio posible.
- No cambiar el contrato del YAML ni del DTO.
- No cambiar la semántica de `$add` vs `$set` upstream.

## Goals / Non-Goals

**Goals:**

- Eliminar el TypeError en `createdAggregateHook` cuando el cliente omite un campo m2m en el payload.
- Alinear el patrón de guard entre create hook y update hook (ambos deberían usar la misma defensa).
- Tests de regresión que bloqueen reintroducción del bug.
- Documentar el fix en CHANGELOG.

**Non-Goals:**

- **Cambiar la semántica de `$add` para array vacío**. Si `roleIds === []` (array vacío explícito), el hook sigue skippeando el `$add` (no-op). Si el cliente quiere "remover todas las roles" al crear, no es un caso real — el aggregate es nuevo, no tiene relaciones que remover.
- **Uniformar create y update hook a idéntico condicional**. El update usa `Array.isArray` SIN `&& length > 0` porque `$set([])` tiene semántica (remover todas las asociaciones). El create no tiene esa necesidad; mantener ambos hooks con su semántica específica es correcto. El fix alinea el **estilo del guard** (`Array.isArray` en ambos), no el condicional completo.
- **Auditar otros usos de `?.` en el repo del CLI**. Si hay bugs similares en otras plantillas, se abordan en changes separados.
- **Fix en proyectos consumer sin regenerar**. El fix requiere regeneración. Proyectos que no regeneren mantienen el bug; es responsabilidad del maintainer del consumer actualizar.
- **Cambio del DTO para marcar m2m como requeridos**. Sería backward-incompatible para clientes existentes y contradice el YAML (`nullable: true`).

## Decisions

### Decisión 1: Adoptar el patrón `Array.isArray(aggregate?.<prop>) && aggregate.<prop>.length > 0`

**Elegido**: reemplazar la línea 49 del template por:

```eta
if (Array.isArray(aggregate?.<%= it.fmt.toCamelCase(it.mappers.getPropertyName(prop)) %>) && aggregate.<%= it.fmt.toCamelCase(it.mappers.getPropertyName(prop)) %>.length > 0)
```

Esto produce output como:

```typescript
if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0) {
  await model.$add('roleIds', aggregate.roleIds, createOptions);
}
```

**Alternativa descartada 1**: `if (aggregate?.<prop>?.length > 0)` (optional chaining doble).

- Más conciso pero semánticamente más débil: si `roleIds` es, digamos, un string o un objeto (caso imposible dado el DTO tipado, pero edge defensivo), `.length` podría existir con valor no-array. `Array.isArray` es un check estructural más fuerte.
- Inconsistente con el patrón de la línea 76 (el update hook ya usa `Array.isArray`).

**Alternativa descartada 2**: `if ((aggregate?.<prop> ?? []).length > 0)` (nullish coalesce con default).

- Funcional pero introduce un cambio de estilo nuevo. El update hook no lo usa — romper la convención por ahorrar 3 caracteres no merece la pena.

**Alternativa descartada 3**: Alinear el create hook exactamente con el update hook `if (Array.isArray(aggregate?.<prop>))` (sin `&& length > 0`).

- Cambiaría la semántica del create: con `aggregate.roleIds = []`, ejecutaría `model.$add('roleIds', [], createOptions)` que es un no-op pero hace round-trip a Sequelize innecesariamente. El `&& length > 0` sigue siendo valor añadido para skippear el no-op.

**Rationale**: el fix propuesto es el mínimo cambio que (a) arregla el bug, (b) preserva la semántica existente (skippea no-ops de `$add([])`), (c) alinea el ESTILO del guard (`Array.isArray`) con el hook análogo del mismo fichero.

### Decisión 2: Test de render dedicado en `test/generator/engine/`

**Elegido**: crear un nuevo test `test/generator/engine/sequelize-repository-render.test.ts` con 2 casos:

1. Aggregate con un many-to-many → verificar que el output de `createdAggregateHook` contiene `Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0` y NO contiene el patrón defectuoso anterior (`aggregate?.roleIds.length`).
2. Aggregate SIN many-to-many → verificar que el output NO incluye la sección `createdAggregateHook` (condicional del template línea 38).

**Alternativa descartada**: Test de integración con un mock de Sequelize que recibe un aggregate con `roleIds === undefined` y verifica que no throw.

- Más complejo de montar (requiere mocking de Sequelize + aurora-core-back). El test de render confirma el fix a nivel de string generado, que es suficiente — la semántica de `Array.isArray` es JS estándar, no necesita re-probarse.

**Rationale**: el test de render es rápido, determinista, y falla inmediatamente si alguien reintroduce el patrón defectuoso. Coherente con el enfoque usado en `field-schema-render.test.ts` (change previo archivado).

### Decisión 3: No añadir test e2e contra un backend real

**Elegido**: no replicar la verificación live (POST /api/iam/account/create) que descubrió el bug. Ese escenario ya está cubierto por el test de render + la certeza de que `Array.isArray(undefined) === false`, que es comportamiento JS estándar.

**Rationale**: mantenemos la pirámide de tests (unit > render > e2e) pinned en render para este fix. Un test e2e requeriría infraestructura de servidor + DB replicable en CI, costoso para un fix de 1 línea.

## Risks / Trade-offs

- **Riesgo: Consumers que nunca regeneran siguen con el bug** → Mitigación: documentar en CHANGELOG que el fix requiere `catalyst load back module --force` para cada aggregate con m2m. Esto es coherente con el modelo de regeneración del CLI (el fix de template no se aplica retroactivamente sin regenerar).
- **Riesgo: Regeneración emite `.origin` por drift de Prettier en consumers** → Ya observado en el change previo (`emit-relation-field-schema-entries`). Mitigación: los `.origin` son revisables y el diff de este change será mínimo (1 línea por m2m), fácil de auditar y aplicar.
- **Riesgo: El fix expone otro bug más profundo** (p.ej. si `$add` falla por alguna otra razón) → Mitigación: el hook ya wrappea la llamada en `try/catch` con `console.error`; cualquier error post-fix es silencioso en logs. Coherente con el comportamiento actual.
- **Trade-off: Output ligeramente más verboso** (`Array.isArray(aggregate?.<prop>) && aggregate.<prop>.length > 0` vs `aggregate?.<prop>.length > 0`) → Acepto. Legibilidad y consistencia con el update hook valen el char count.

## Migration Plan

1. Merge del fix del template en el CLI.
2. Publicar nuevo patch del CLI en npm.
3. Consumers actualizan el CLI y ejecutan `catalyst load back module --name=<bc>/<aggregate> --force` para cada aggregate con many-to-many. Los `.origin` generados se revisan (diff esperado: 1 línea por m2m) y se aplican.
4. Deploy de los consumers. El fix activa automáticamente.

**Rollback**: revertir la línea 49 del template. Proyectos ya regenerados mantienen el fix; solo regresan al estado buggy si vuelven a regenerar con el CLI rollback.

## Open Questions

Ninguna. El fix es quirúrgico y el patrón correcto ya está validado en producción en el update hook del mismo fichero.
