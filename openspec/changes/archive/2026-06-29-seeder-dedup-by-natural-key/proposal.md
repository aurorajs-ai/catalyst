## Why

Los seeders de bounded context generados por `aurora-catalyst-cli` deduplican filas por `id` (`conflictAttributes: ['id']`). Esto es seguro solo si el `id` es estable entre regeneraciones. No lo es para dos filas:

- El `id` del propio bounded context, emitido en la plantilla `__bounded_context_name__.seed.ts.eta` con `it.uuid()` **sin argumentos** → UUID v4 **aleatorio**.
- El permiso `<bc>.access` de cada bounded context, emitido en la misma plantilla también con `it.uuid()` sin argumentos → v4 aleatorio.

Los permisos de módulo (`<bc>.<mod>.<action>`) sí usan v5 determinista (vía `code-writer.addSeedPermissions`, que llama `uuid(permName)`), por lo que son estables. Pero cada regeneración del seed reescribe el `id` aleatorio del bounded context y del permiso `.access`. Como el seeder deduplica por `id` y el `id` cambió, el `ON CONFLICT (id)` no encuentra la fila previa (que conserva su `id` viejo en base de datos) e **inserta una fila duplicada** con el mismo `name`/`root` pero distinto `id`. Resultado observado en producción: permisos duplicados (p. ej. `tools.access`) y, potencialmente, bounded contexts duplicados.

La clave de unicidad real del dominio no es el `id` técnico sino la **clave natural**: el `name` para permisos y el `root` para bounded contexts. Deduplicar por la columna que el dominio considera única elimina la fuente de duplicados de raíz, sea cual sea el `id`.

## What Changes

- **Dedup por clave natural en los seeders generados** (`__bounded_context_name__.seeder.ts.eta`):
  - permisos: `conflictAttributes: ['name']`, `updateOnDuplicate: ['boundedContextId']`.
  - bounded contexts: `conflictAttributes: ['root']`, `updateOnDuplicate: ['name', 'sort', 'isActive']`.
- **Índices UNIQUE de respaldo** (requisito de Postgres para que `ON CONFLICT (col)` funcione): añadir `index: unique` a `name` en `blueprint/iam/permission.aurora.yaml` y a `root` en `blueprint/iam/bounded-context.aurora.yaml`; regenerar los dos modelos Sequelize para que emitan `{ fields: ['name'], unique: true }` y `{ fields: ['root'], unique: true }`.
- **Ids deterministas (estabiliza el `id`, elimina el churn raíz)** en `__bounded_context_name__.seed.ts.eta`: el `id` del bounded context pasa a `it.uuid('<bc>')` y el `id` del permiso `<bc>.access` a `it.uuid('<bc>.access')`, en lugar de `it.uuid()` sin argumentos. Esto elimina la rotación del `id` entre regeneraciones — la causa raíz del duplicado. Los ids de permisos de módulo ya son v5 vía `addSeedPermissions` — no se tocan.
- **Sin migración destructiva**: NO existe un script SQL de dedup. Decisión del usuario: no hay datos en producción, así que la dedup destructiva de una sola vez es innecesaria. Cualquier entorno no productivo que ya tenga duplicados por el comportamiento viejo (`conflictAttributes: ['id']`) se **reconstruye limpio** desde una base de datos nueva; no se migra.
- **Regeneración global**: los 9 seeders de bounded context (`iam`, `o-auth`, `tools`, `hub`, `northwind`, `partner`, `dashboard`, `sap-integration`, `queue-manager`) son `@aurora-catalyst-generated`; se regeneran desde la plantilla actualizada para que los seeders desplegados usen los nuevos `conflictAttributes`.
- **Test de salida de plantilla (TDD)** en `aurora-catalyst-cli`: una prueba que afirma que el seeder generado usa los `conflictAttributes` de clave natural y que el seed usa ids v5 deterministas para el bounded context y el permiso `.access`.

## Capabilities

### New Capabilities

- `backend-bc-seeder-generator`: contrato de generación de los seeders y seeds de bounded context que emite `aurora-catalyst-cli` — dedup por clave natural (`name` / `root`), `updateOnDuplicate` correspondiente, e ids deterministas v5 para el bounded context y el permiso `<bc>.access`.
- `seeder-dedup-migration`: contrato del respaldo de base de datos del fix — los índices UNIQUE de respaldo sobre las claves naturales (`name` / `root`), la regeneración global de los 9 seeders, y la política de reconstrucción limpia para entornos no productivos que ya tengan datos sucios (sin migración destructiva, porque no hay datos en producción).

### Modified Capabilities

<!-- Aurora Catalyst aún no tiene un spec publicado que cubra la generación de seeders de bounded context, por lo que esta propuesta solo crea capabilities nuevas. -->

## Business rules affected

None. La unicidad de `permission.name` y `bounded-context.root` son invariantes técnicas del schema, no reglas de negocio del catálogo `blueprint/<bc>/business-rules/`.

## Impact

- **`aurora-catalyst-cli` (generador)**:
  - `src/templates/codegen/backend/@api/__bounded_context_name__.seeder.ts.eta` — `conflictAttributes` y `updateOnDuplicate` de clave natural.
  - `src/templates/codegen/backend/@app/__bounded_context_name__.seed.ts.eta` — ids deterministas v5 para el bounded context y el permiso `.access`.
  - `test/**` — nueva prueba de salida de plantilla (harness Mocha + Chai del CLI; ver design.md, riesgo del harness).
- **`aurora-catalyst` (consumidor / schemas)**:
  - `blueprint/iam/permission.aurora.yaml` — `index: unique` en `name`.
  - `blueprint/iam/bounded-context.aurora.yaml` — `index: unique` en `root`.
  - Modelos Sequelize regenerados de `iam/permission` e `iam/bounded-context` (índices UNIQUE).
  - Los 9 `*.seeder.ts` de bounded context regenerados (`@aurora-catalyst-generated`).
- **Base de datos (operacional)**: ninguna migración destructiva. No hay datos en producción, así que no se entrega ni ejecuta SQL de dedup. Una base de datos nueva arranca limpia con los índices UNIQUE y los seeders v5; cualquier entorno no productivo con duplicados preexistentes se reconstruye limpio.
- **Sistemas externos**: ninguno.

## Cross-repo coordination

Es un cambio cross-repo. El generador (`aurora-catalyst-cli`) y el consumidor (`aurora-catalyst`) avanzan acoplados: la plantilla con `conflictAttributes: ['name'/'root']` necesita que existan los índices UNIQUE en la base de datos de destino (de lo contrario `ON CONFLICT` lanzaría error). Como no hay datos en producción, esto se garantiza arrancando contra bases de datos nuevas (los índices se crean al sincronizar el modelo); no hace falta una secuencia de migración sobre datos existentes.
