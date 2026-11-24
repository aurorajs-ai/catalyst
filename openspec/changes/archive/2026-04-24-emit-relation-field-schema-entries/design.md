## Context

El CLI aurora-catalyst genera `*.field-schema.ts` por módulo desde `*.aurora.yaml` (definiciones de aggregate). La sección `aggregateProperties` contiene dos shapes que involucran relaciones. La discriminación entre shapes es por `property.type`, no por `relationship.type`.

**Shape 1 — FK escalar con bloque `relationship`** (property cuyo `type !== 'relationship'` pero declara `relationship`):

```yaml
# Variante A — many-to-one (dominante, 57 de 62 ocurrencias en el monorepo)
- name: clientId
  type: id
  nullable: false
  relationship:
    type: many-to-one
    aggregateName: OAuthClient
    modulePath: o-auth/client
    field: client        # ← alias bajo el que vive la asociación cargada
    avoidConstraint: true

# Variante B — one-to-one owning side (5 ocurrencias reales:
# IamUser.accountId, OAuthRefreshToken.accessTokenId,
# BusinessPartnerPortalBusinessPartner.tenantId, etc.)
- name: accountId
  type: id
  relationship:
    type: one-to-one
    aggregateName: IamAccount
    modulePath: iam/account
    field: account
```

La propiedad en sí es escalar (`type: id`), pero declara metadatos de relación. En runtime, un `findByIdService.main(..., { include: [{ association: 'client' }] })` devuelve un record con DOS claves: `account.clientId` (UUID plano) y `account.client` (objeto `OAuthClient`). El caso owning-side one-to-one se comporta igual — la única diferencia semántica es la unicidad de la asociación, pero la cardinalidad del campo cargado sigue siendo `'one'`.

`one-to-many` y `many-to-many` en shape 1 son imposibles conceptualmente (un FK escalar no puede apuntar a una colección) — el generador SHALL fallar con error.

**Shape 2 — Relación dedicada** (`type: 'relationship'`, sin FK escalar asociado):

```yaml
- name: user
  type: relationship
  nullable: true
  relationship:
    type: one-to-one       # inverse side
    aggregateName: IamUser
    modulePath: iam/user
```

Aquí el property NO tiene un escalar asociado en el record del aggregate padre — la key de la asociación es el propio `name`. `one-to-one` aparece aquí como "inverse side" (la tabla NO tiene la FK); el resto de cardinalidades (`one-to-many`, `many-to-many`) son exclusivamente shape 2. `many-to-one` en shape 2 es YAML inválido (la "owning side" siempre tiene FK escalar).

Many-to-many añade un bloque `pivot` anidado que define un aggregate pivot con sus propios `aggregateProperties` (típicamente `FK1 + FK2` con sus propias declaraciones `relationship` shape 1 de vuelta a los dos extremos).

El generador actual procesa correctamente las propiedades scalar (`id`, `varchar`, `password`, `timestamp`, etc.) y emite entries válidas para el `FieldSchema`. Pero no emite nada derivado de los bloques `relationship`: por eso el pipeline upstream no recursa en niveles anidados.

**Auditoría de referencia** (63 YAMLs en `/Users/carlos/Projects/aurora/aurora/blueprint/`, ver `investigation-notes.md`): 57 many-to-one shape-1, 5 one-to-one shape-1 (owning side), 2 one-to-one shape-2 (inverse side), 12 one-to-many, 10 many-to-many, 10 pivots, cero colisiones, cero casos que ejerciten el fallback "minus Id" (todos tienen `field` explícito).

Stakeholders: el mantenedor del CLI (coherencia del generador), los consumers (aurora, aurora-catalyst, aurora-dev — todos los proyectos que regeneran desde YAML), y la capability `schema-pipeline` upstream que depende de que los schemas emitidos sean compatibles con su variant `FieldSchemaRelation`.

Constraints:

- El YAML es la única fuente de verdad. No inferimos nada que el YAML no declare.
- El `.field-schema.ts` generado es un fichero "fully generated" (header `@aurora-catalyst-generated`). El usuario no lo edita a mano; si lo edita, el flujo de regeneración crea `.origin` y avisa.
- Preservation regions (capability previa): los `*.field-schema.ts` no declaran regions — son 100% deterministas desde el YAML.
- Los schemas cross-aggregate se importan entre sí; debe soportar ciclos (A↔B, A→B→A).

## Goals / Non-Goals

**Goals:**

- Emitir entries `relation` en `*.field-schema.ts` para cada relación declarada en el YAML.
- Dual emission para many-to-one (shape 1): mantener la scalar entry del FK Y añadir la relation entry del alias.
- Single emission para one-to-one / one-to-many / many-to-many (shape 2): una relation entry con el property `name` como key.
- Imports top-level en el fichero generado, thunk `() => TargetFieldSchema` en la entry — rompe ciclos de módulo en runtime.
- Regenerar todo el monorepo sin errores de compilación.
- Tests unitarios del mapping YAML → entries.
- Bump de la dep de `@aurorajs.dev/core-back` al minor que incluye la capability `schema-pipeline`.
- Cerrar SPEC-07 en `ROADMAP.md`.

**Non-Goals:**

- **Emitir entries para columnas del pivot en el aggregate padre**. El pipeline upstream no recursa pivots (out-of-scope de su capability). El pivot tiene su propio `*.field-schema.ts` con sus propias relaciones shape 1 de vuelta a los dos extremos — eso sí se emite, pero sólo cuando se genera el módulo pivot, no como entry del padre.
- **Extender el YAML con nuevos campos**. El YAML ya tiene todo lo necesario (`type`, `aggregateName`, `modulePath`, `field`).
- **Validación cross-aggregate**. Si un YAML apunta a un `aggregateName` que no existe en otro YAML del proyecto, el CLI no bloquea — se delega al compilador TS del proyecto consumidor (el import de `TargetFieldSchema` fallará al compilar; mensaje de error útil).
- **Orden topológico de generación**. Se generan todos los módulos como hoy; los imports son entre ficheros ya emitidos (o que se emiten en el mismo run).
- **Migración de schemas en el proyecto consumidor que estén modificados a mano**. Si un `*.field-schema.ts` está marcado como modificado, el flujo estándar de `.origin` aplica — el usuario fusiona manualmente.
- **Soporte para `type: 'relation'` en YAMLs legacy**. No hay tal cosa; el YAML siempre declaró relaciones vía el bloque `relationship`. Este change NO introduce nuevo vocabulario YAML.

## Decisions

### Decisión 1: Dual emission para FK escalar con relationship (shape 1)

**Elegido:** Cuando el YAML tiene una property cuyo `type !== 'relationship'` pero declara un bloque `relationship`, el generador emite DOS entries:

1. La entry scalar del FK (idéntica a hoy): `{ name: 'clientId', type: 'id', nullable: false, maxLength: 36 }`.
2. Una entry de relación adicional: `{ name: 'client', type: 'relation', cardinality: 'one', target: () => OAuthClientFieldSchema }`.

**Cardinalidad derivada del `relationship.type`** en shape 1:

- `many-to-one` → `cardinality: 'one'` (57 casos reales)
- `one-to-one` → `cardinality: 'one'` (5 casos reales: owning-side hybrid)
- `one-to-many` → YAML inválido; el generador SHALL fallar (un FK escalar no puede apuntar a una colección)
- `many-to-many` → YAML inválido; el generador SHALL fallar (many-to-many requiere pivot, no FK escalar directa)

El `name` de la entry de relación se resuelve según la Decisión 6.

**Alternativa descartada 1:** Reemplazar la entry scalar por la entry relation.

- Pierde validación del FK en writes planos. Un `POST /account { clientId: 'xxx' }` (sin nested `client`) es el patrón dominante de create — sin entry scalar, `clientId` no se valida.

**Alternativa descartada 2:** Merge en una única entry con ambos metadatos.

- Rompe la discriminación del union type de core-back (`{ type: 'id' }` vs `{ type: 'relation' }` son variants distintas). Hackear un third variant acopla dos contratos ortogonales.

**Alternativa descartada 3:** Restringir shape 1 a `many-to-one` y forzar migración de los 5 casos one-to-one-owning-side a shape 2.

- Cambio de contrato cross-cutting en YAMLs productivos; no aporta valor semántico (la dual emission se comporta idéntica para ambas cardinalidades); perdería la entry scalar del FK que sigue siendo válida para writes planos.

**Rationale:** Los dos roles son ortogonales — `clientId`/`accountId` es el FK plano (input de writes, salida de reads sin include); `client`/`account` es el objeto cargado (salida de reads con include). Esto vale igualmente para many-to-one y para one-to-one owning-side; no hay razón de modelado para separarlos.

### Decisión 2: Single emission para relaciones dedicadas (shape 2)

**Elegido:** Cuando el YAML tiene un property con `type: 'relationship'` (sin FK escalar), el generador emite UNA entry:

```typescript
{ name: <property.name>, type: 'relation', cardinality: 'one'|'many', target: () => <Target>FieldSchema }
```

Mapping de cardinalidad en shape 2:
- `one-to-one` → `'one'` (inverse side — la tabla NO posee la FK)
- `one-to-many` → `'many'`
- `many-to-many` → `'many'`
- `many-to-one` → YAML inválido; el generador SHALL fallar (la "owning side" de many-to-one siempre tiene FK escalar, debe declararse como shape 1)

**Nota sobre one-to-one dual-shape:** `one-to-one` puede aparecer en AMBAS shapes según el lado del modelado:
- Shape 1 (owning side): `type: id` + `relationship { type: 'one-to-one', field: ... }` — la tabla tiene la FK (5 casos reales).
- Shape 2 (inverse side): `type: relationship` + `relationship { type: 'one-to-one' }` — la tabla NO tiene la FK, se accede por asociación (2 casos reales).

El generador discrimina por `prop.type`: si es `'relationship'` → shape 2; si no → shape 1. No hay ambigüedad.

**Rationale:** El property en shape 2 no tiene correspondencia escalar — sólo tiene sentido como relation. Emitir una sola entry es 1-a-1 con el YAML.

### Decisión 3: Thunk como `() => TargetFieldSchema`

**Elegido:** La entry emitida siempre envuelve el target en un thunk. El fichero generado importa el target con `import` normal (no `import type`).

```typescript
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain';

export const IamAccountFieldSchema: FieldSchema[] = [
  // ...
  { name: 'client', type: 'relation', cardinality: 'one', target: () => OAuthClientFieldSchema },
  // ...
];
```

**Alternativa descartada:** Referencia directa `target: OAuthClientFieldSchema`.

- Ciclos de import (A↔B) causan una de las dos referencias a ser `undefined` al momento de leer el array top-level — en runtime no se manifiesta con thunk (se invoca tras bootstrap), pero con referencia directa sí (`undefined` en el array). Thunk elimina el timing issue por diseño.

**Rationale:** El coste (un `()` extra por recursión) es despreciable comparado con el overhead de eliminar ciclos a mano vía split de módulos o lazy imports de Node. Patrón estándar (React lazy, zod lazy).

**Contrato del thunk (verificado contra `@aurorajs.dev/core-back` tras landing de `recursive-schema-pipeline`):**

El thunk `target: () => FieldSchema[]` asume invocación lazy en request-time. El pipeline upstream respeta este contrato por diseño:

- `target()` se invoca en exactamente dos sitios: `formatRecord` (`format-record.functions.ts:41`) y `sanitizeRecord` (`sanitize-record.function.ts:35`).
- Ambas funciones corren únicamente desde los decoradores `@Sanitize`, `@Format` y `@ApplySchema`, que envuelven el método decorado mediante reemplazo de `descriptor.value`. El decorador SE ejecuta al cargar la clase, pero el wrapper que llama a las funciones SÓLO se ejecuta cuando el método envuelto se invoca (request-time).
- Consecuencia: `target()` nunca se invoca durante module load / bootstrap / registro de decoradores. Los ciclos de import A↔B funcionan porque todos los schemas están ya inicializados cuando llega el primer request.

Cambios futuros en `core-back` que inviertan esta garantía (p. ej. precomputar type handlers al registrar decoradores, o validar schemas eagerly en bootstrap) romperían este fix con TDZ (`ReferenceError: Cannot access 'X' before initialization`) en ciclos de import. Si se modifica el pipeline upstream, revisar la garantía antes de publicar.

### Decisión 4: Pivot sin recursión desde el padre

**Elegido:** En many-to-many, el generador emite una entry `relation cardinality: 'many'` en el aggregate padre apuntando al aggregate target — NO al pivot. El pivot se genera como módulo independiente con su propio `*.field-schema.ts` (que SÍ incluye entries `relation` shape 1 de vuelta a ambos extremos, porque su YAML declara `many-to-one` para cada FK).

Ejemplo (`IamAccount.roles` → many-to-many a `IamRole`):

```typescript
// iam-account.field-schema.ts
{ name: 'roles', type: 'relation', cardinality: 'many', target: () => IamRoleFieldSchema },

// iam-role-account.field-schema.ts (módulo pivot, generado aparte)
{ name: 'accountId', type: 'id', ... },
{ name: 'account', type: 'relation', cardinality: 'one', target: () => IamAccountFieldSchema },
{ name: 'roleId', type: 'id', ... },
{ name: 'role', type: 'relation', cardinality: 'one', target: () => IamRoleFieldSchema },
```

**Alternativa descartada:** Emitir en el padre una entry anidada `pivot` con su propio schema.

- Requeriría que el pipeline upstream entendiera un third level de recursión (dentro del target many-to-many, otro schema para el pivot). Out-of-scope upstream.

**Rationale:** Si el cliente necesita validar/formatear datos del pivot, consulta directamente el módulo pivot como aggregate de primera clase (que ya lo es: tiene handlers, FieldSchema, etc.). La relación many-to-many "colapsada" en el padre sólo expone el target.

### Decisión 5: Derivación de path de import desde `modulePath` y `aggregateName`

**Elegido:** El fichero generado importa `<AggregateName>FieldSchema` desde `@app/<modulePath>` (alias de TS "closest-to-root" — se usa el barrel top-level del módulo, no el sub-barrel `/domain`).

Ejemplo:
- `relationship.aggregateName: OAuthClient` + `relationship.modulePath: o-auth/client`.
- Import emitido: `import { OAuthClientFieldSchema } from '@app/o-auth/client';`.

El identificador se forma como `<aggregateName>FieldSchema` sin transformación de casing (el `aggregateName` del YAML ya viene PascalCase).

Los imports se generan vía `it.gen.importManager({ imports: buildFieldSchemaImports(entries) })` — se deduplican (dos entries al mismo target → un solo import) y se ordenan alfabéticamente por el helper estándar del CLI.

**Alternativa descartada 1:** `@app/<modulePath>/domain`.

- Técnicamente funciona (el sub-barrel `domain/index.ts` también re-exporta el FieldSchema) pero rompe la convención del repo. El top-level barrel `src/@app/<bc>/<mod>/index.ts` re-exporta `./domain` y es la API pública canónica del módulo — referenciarlo directamente alinea con el resto de imports cross-module (`from '@app/iam/tag'` visto en controllers bundled).

**Alternativa descartada 2:** Path relativo.

- Frágil a cambios de folder structure. El alias `@app` es estable por convención del proyecto consumidor.

**Rationale:** Convención del repo aurora-catalyst: preferir siempre el barrel más cercano al root cuando ambos caminos resuelven al mismo símbolo. Cero nueva convención.

### Decisión 6: Resolución del `name` de la relation entry en shape 1

**Elegido:** Aplica a toda property shape 1 (many-to-one Y one-to-one owning side). Si el YAML declara `relationship.field`, se usa tal cual como `name` de la entry de relación. Si no, fallback: `property.name` sin sufijo `Id` (case-insensitive) — `clientId` → `client`, `accountId` → `account`. Si el fallback produce colisión (ya existe un property con ese `name`) o la property no termina en `Id`, el generador falla con error descriptivo citando el YAML y la property.

**Alternativa descartada:** `relationship.field` obligatorio siempre.

- Aunque la auditoría muestra que el 100% de shape-1 hoy lo declara (0 casos que ejerciten el fallback), romper el contrato ahora obligaría a coordinar la generación con YAMLs de proyectos externos. El fallback es coste cero y previene sorpresas en YAMLs nuevos que no lo declaren.

**Rationale:** El fallback cubre el caso convencional; el error duro previene ambigüedades. La detección de colisión protege contra el caso híbrido (ej: shape 1 expandido cuyo alias computado choca con shape 2 presente en el mismo aggregate — no observado hoy, pero barato de prevenir).

### Decisión 7: Documentación del requisito de `@aurorajs.dev/core-back` (sin bump al CLI)

**Elegido:** NO añadir `@aurorajs.dev/core-back` como dependency del CLI. Documentar en CHANGELOG/README del CLI la versión mínima requerida (`@aurorajs.dev/core-back@>=1.1.0`) que los **proyectos consumidores** deben tener instalada para que el fix aplique en runtime.

**Contexto descubierto durante la aplicación (block 4):** El CLI no depende de `@aurorajs.dev/core-back`. No está en `dependencies` ni en `devDependencies`, y ningún fichero TS del CLI lo importa. La única referencia es la constante string `AURORA_CORE_BACK` en `src/generator/domain/config.ts`, usada como literal para inyectarla en las plantillas `.eta`. Todas las demás coincidencias en el repo están dentro de `src/templates/**` (código consumer, no CLI).

**Alternativa descartada 1:** Añadir `@aurorajs.dev/core-back` como `dependencies` del CLI.

- El CLI no consume la librería (ni tipos ni runtime). Añadirla sólo introduce peso al install sin beneficio.

**Alternativa descartada 2:** Añadir `@aurorajs.dev/core-back` como `peerDependencies` del CLI.

- Los consumers son proyectos Aurora NestJS que ya dependen de core-back como framework base; nunca tendrán la versión mala silenciosa. Un peer dep estricto obligaría a sincronizar versiones entre CLI y consumer sin aportar valor real (el CLI produce strings, no consume el runtime de core-back).

**Rationale:** El contrato entre el CLI y `core-back` es indirecto — el CLI emite código que usa `FieldSchema`, pero el acoplamiento ocurre en el consumer. Documentar la versión mínima en CHANGELOG es suficiente; es cómo funcionan todos los code generators similares (prisma, typeorm-generator, etc.).

### Decisión 8: Mapping YAML→entries vive en helper TS, no inline en la plantilla

**Elegido:** La discriminación shape-1/shape-2, el fallback `Id`, la detección de colisiones y los errores por YAML inválido se encapsulan en una función pura:

```typescript
// src/generator/domain/property-mappers.ts

export type FieldSchemaEntry =
  | { kind: 'scalar'; name: string; type: string; nullable?: boolean;
      maxLength?: number; enumOptions?: string[];
      decimals?: [number, number]; rules?: { minLength: number } }
  | { kind: 'relation'; name: string; cardinality: 'one' | 'many';
      targetAggregate: string; targetModulePath: string };

export function buildFieldSchemaEntries(properties: Property[]): FieldSchemaEntry[];
export function buildFieldSchemaImports(entries: FieldSchemaEntry[]): ImportStatement[];
```

La plantilla `.eta` itera sobre el resultado de `buildFieldSchemaEntries(...)` y se limita a serializar cada entry (branch `kind === 'scalar'` vs `'relation'`). Los imports se emiten vía `it.gen.importManager({ imports: buildFieldSchemaImports(entries) })`.

**Alternativa descartada:** Lógica inline en `.eta` (estado actual del generator hoy para las scalars).

- No testeable sin renderizar plantillas completas; pierde la discriminación tipada en TypeScript; entierra reglas no triviales (shape detection, colisiones, validación del YAML) dentro de `<% if %>`s poco descubribles; inconsistente con los siblings (`getGraphqlType`, `getJavascriptType`, `getDtoType`) que ya siguen el patrón de helper TS por target-language.

**Rationale:** Field-schema es otro target-language más; aplica la misma arquitectura. Además, la auditoría identificó casos edge (shape 1 one-to-one owning side, colisiones potenciales, YAML inválido por cardinalidad) cuya lógica merece tests unitarios puros, no snapshots de plantillas.

## Risks / Trade-offs

- **YAMLs sin `relationship.field` en many-to-one legacy** → auditar todo el repo monorepo antes de emitir. Si hay casos ambiguos, preferir fallar la generación con mensaje claro antes que emitir entries inválidas.
- **Ciclos de import transitivos (A→B→C→A)** → el thunk resuelve el ciclo en runtime; los imports top-level son circulares pero Node/bundlers lo toleran. Verificar con un smoke test ejecutando un proyecto consumidor tras regenerar (import succeed + handler ejecuta sin errores).
- **Módulos cross-bounded-context** (IamAccount apunta a OAuthClient): el alias `@app/...` debe estar configurado en `tsconfig.json` del proyecto consumidor. Si algún consumer no lo tiene, falla de compilación inmediata — mitigación: es convención estable de catalyst; cualquier proyecto válido lo tiene.
- **Ficheros `*.field-schema.ts` editados a mano en proyectos consumidores** → el flujo estándar del CLI crea `.origin` y avisa. Los usuarios revisan el merge. No hay forma de preservar cambios custom dentro de este fichero (no tiene preservation regions, ni debería tenerlas — es 100% generado).
- **Nombres de aggregate duplicados cross-module** → el import importa por nombre exacto; si dos módulos exportan `FieldSchema` con el mismo nombre (muy improbable con el convenio `<AggregateName>FieldSchema`), el compilador TS falla.
- **Timing de landing**: este change depende de que `@aurorajs.dev/core-back` con `schema-pipeline` esté publicado. Si se merge antes de la publicación upstream, los proyectos regenerados quedan inconsistentes (entries `relation` emitidas pero no entendidas por el runtime). Mitigación: el task de bump de dep en `package.json` se hace al final, tras verificar que la versión target está publicada.

## Migration Plan

1. Upstream `@aurorajs.dev/core-back@X.Y.0` publicado con la capability `schema-pipeline`.
2. Merge de este change en aurora-catalyst-cli. Bump del CLI a la siguiente minor.
3. Release notes del CLI documentan el fix de seguridad (P0) y la recomendación de regenerar.
4. Proyectos consumidores actualizan el CLI, corren `catalyst generate`, revisan diffs en `*.field-schema.ts` (todos en ficheros regenerables, no deberían aparecer `.origin` salvo en casos de edición manual previa), deploy.
5. A partir del deploy, `include` de relaciones con campos sensibles retorna datos enmascarados correctamente; creates con sub-payloads anidados validan y sanitizan todos los niveles.

**Rollback:** Revertir el bump del CLI. Proyectos que ya regeneraron y desplegaron mantienen el fix (porque el runtime upstream sigue disponible). Sólo pierden el fix si alguien regenera con el CLI rollback — en cuyo caso las entries `relation` desaparecen del output.

## Open Questions

Ninguna pendiente. Los items que estaban abiertos se cerraron durante la investigación 1.x (ver `investigation-notes.md`):

- Ruta de la plantilla: `src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta`.
- Localización del mapping: helper TS en `src/generator/domain/property-mappers.ts` (Decisión 8).
- Shape hybrida one-to-one con FK escalar: encaja en shape 1 generalizada (Decisión 1).
