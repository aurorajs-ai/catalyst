## Why

Aurora legacy tiene un agregado `migration` (BC `tools`) que gobierna las migraciones de base de datos —scripts imperativos de un solo uso (DDL/DML) que evolucionan el esquema o los datos— con un ciclo de vida install (up) / uninstall (down) / deploy del pendiente (run-scripts). aurora-catalyst aún no lo tiene generado: el esquema existe en `blueprint/tools/migration.aurora.yaml`, pero el módulo no está creado y no hay forma de registrar, aplicar ni auditar migraciones desde la plataforma.

Migrarlo no es un copy-paste: el legacy arrastra los MISMOS bugs de seguridad y consistencia que ya corregimos en `procedure` (build-it-right). En concreto: ejecuta el DDL en un **bucle sin transacción** (un fallo a mitad de batch deja la BD a medio aplicar y, en el siguiente run, re-ejecuta lo ya aplicado); ejecuta el DDL con `QueryTypes.SELECT` hardcodeado (modo incorrecto para DDL); arrastra un **gate de versión frágil** (`run-scripts` desplegaba solo las migraciones con `version <= versión del package.json de la app`, con un bug de `SUBSTRING(version FROM 2)` que asume que toda `version` empieza por un prefijo descartable); filtra por un objeto crudo `{id:[...]}` en el `WHERE` en vez del enum `Operator` canónico; y los errores de ejecución solo se loguean, nunca llegan a la UI.

Es una migración Complex (volumen de código custom + flujos fuera de la forma estándar list+detail): se hace **build-it-right**, corrigiendo cada defecto en el destino, y se reutiliza el patrón ya asentado de `procedure` (mismo BC `tools`) adaptándolo a la naturaleza distinta de una migración.

## What Changes

- **`migration` ≠ `procedure` — SIN drift.** Una migración es un script IMPERATIVO de un solo uso, NO un objeto vivo del catálogo de Postgres (no hay `pg_get_*def` que introspeccionar). Por tanto **no hay detección de drift**: NO se migra el `check-script`, NO existen los campos `hash` / `isUpdated` / `checkedAt`, NO se introspecciona la definición viva. El estado de una migración es binario y se modela con `isExecuted` + `executedAt`. Quedan **3 `additionalApis`** (`up-script`, `down-script`, `run-scripts`), tal como ya están declarados en el YAML.
- **Orden PURAMENTE correlativo (sin gate de versión de app).** `run-scripts` aplica `WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC` en **UNA sola transacción**. Se ELIMINA el gate legacy "version <= versión del package.json" y su bug asociado `SUBSTRING(version FROM 2)`. El orden de aplicación lo determina `executionOrder`, nada más.
- **Se ELIMINA el campo `version` del esquema.** Edición a `blueprint/tools/migration.aurora.yaml`: se borra la propiedad `version` (`varchar(16)`) y su índice. Modelo final: `name`, `executionOrder`, `isActive`, `isExecuted`, `upScript`, `downScript`, `executedAt` + auditoría (`id`, `rowId`, `createdAt`, `updatedAt`, `deletedAt`). Esta edición YAML dispara regeneración del módulo (tarea explícita en `tasks.md`).
- **Fuente de verdad = ficheros `.sql` versionados en git.** Layout **PLANO**: `backend/src/database/migrations/<NNN>_<slug>.sql` (sin subcarpetas por nombre como `procedure` — cada migración es un evento único, no revisiones de un mismo objeto), con secciones separadas por delimitador convencional `-- @up` / `-- @down`. Un **servicio seeder de arranque** (`OnApplicationBootstrap`, análogo del `ToolsLoadProceduresService`) parsea el árbol y hace upsert de filas `ToolsMigration`: `executionOrder` se deriva del prefijo `<NNN>`, `name` del `<slug>`.
- **Clave de conflicto del upsert = clave NATURAL (`name`).** Se abandona el conflicto por UUID hardcodeado del legacy. El seeder hace upsert idempotente por `name`.
- **`isActive` controlado por el usuario** (igual que `procedure`): el seeder registra `isActive:false`; `up-script` NO toca `isActive` (solo `isExecuted:true` + `executedAt`); `down-script` pone `isExecuted:false` + `executedAt:null` y NO toca `isActive`.
- **Deploy transaccional + modo de ejecución correcto.** El DDL se ejecuta con `QueryTypes.RAW` (no el `QueryTypes.SELECT` legacy), dentro de **una transacción por deploy** (up/down) y de **una sola transacción todo-o-nada** para el batch de `run-scripts`. Filtros con el enum `Operator` canónico, nunca un `{id:[...]}` crudo.
- **Errores propagados a la UI.** Los fallos de ejecución del DDL se normalizan y se propagan por el pipeline de error de Aurora (`HttpException` con `translation` + `params` → ErrorLink Apollo → toast), no solo logueados.
- **Frontend**: list + detail (`detailMode: view`); scripts up/down en visor read-only (vienen de fichero, no se editan en UI); las 3 acciones como botones (install/uninstall con diálogos de confirmación, run-scripts global con confirmación); `isExecuted` / `isActive` como badges; todo i18n.

## Capabilities

### New Capabilities

- `tools-migration-governance`: el agregado `ToolsMigration` (CRUD generado por CLI), la fuente de verdad en ficheros `.sql` PLANOS versionados (`<NNN>_<slug>.sql`) con delimitador up/down y el seeder de arranque (upsert por clave natural `name`, `executionOrder` derivado del prefijo), el modelo de estado binario `isExecuted`/`executedAt` SIN drift, los 3 endpoints de ciclo de vida (up-script/down-script/run-scripts) con deploy transaccional y orden puramente correlativo, modo de ejecución `QueryTypes.RAW`, filtros con `Operator` canónico, propagación de errores a la UI, y la UI list+detail read-only con acciones y badges.

### Modified Capabilities

<!-- El BC tools ya existe (lo generó key-value) pero no tiene spec archivado para migration. La gobernanza de migration se captura como capability NUEVA. -->

None

## Business rules affected

None

<!-- El índice blueprint/business-rules-index.json no registra ninguna regla para el BC tools (byBoundedContext y byAggregate vacíos). No hay contradicción ni extensión. No se declaran reglas nuevas: el ciclo de vida de migration es procedimental (orden correlativo, transaccionalidad) y se gobierna por HR + spec, no por invariantes de dominio. -->

## Harness rules applicable

- **HR-CODEGEN-001 — COMPLY**: los ficheros generados por el CLI (`@aurora-catalyst-generated`) son editables; el motor `.origin` reconcilia en regeneración. El código custom (handlers de los 3 `additionalApis`, servicio de ejecución, seeder) se edita en su sitio, sin módulos paralelos.
- **HR-MODULES-001 — COMPLY**: el registro de providers (seeder de arranque, servicio de ejecución raw-SQL) se hace por **barrel-and-spread** en el `@api/tools/tools.module.ts` generado; sin shadow module.
- **HR-FLOWS-001 — COMPLY**: los 3 `additionalApis` son scaffold del CLI alrededor del agregado `ToolsMigration` (verbos sobre filas del agregado, no flujos protocolarios multi-transport con dispatch por discriminador); no hay dispatch duplicado entre transports. Si alguno creciera a flujo a mano, su forma se gobernaría por HR-FLOWS-001 (subdirs + composite handler).
- **HR-BARRELS-001 / HR-BARRELS-002 — COMPLY**: los consumidores importan por barrel público del módulo / sub-barrel (`@app/tools/migration`, `@app/tools/migration/shared`), nunca por deep-path; el `shared/` nuevo lleva sus dos barrels (`shared/functions/index.ts`, `shared/services/index.ts`, `shared/index.ts`).
- **HR-MODES-001 — COMPLY**: sesión en framework/solution según el modo activo; el código custom es targeted al ciclo de vida de migration, sin loops defensivos genéricos.
- **HR-ACL-001 — COMPLY**: los tipos del agregado se importan canónicos de `@api/graphql`; sin `as unknown as` double cast.

## Impact

- **Esquema**: `blueprint/tools/migration.aurora.yaml` — se ELIMINA la propiedad `version` (`varchar(16)`) y su `index`. Modelo final: `id`, `rowId`, `name`, `executionOrder`, `isActive`, `isExecuted`, `upScript`, `downScript`, `executedAt`, `createdAt`, `updatedAt`, `deletedAt`. Confirmar `front.detailMode: view`. Dispara regeneración.
- **Backend (generado por CLI)**: módulo `tools/migration` completo en `@api/tools/migration` (controllers/resolvers/dto/graphql) + `@app/tools/migration` (application/`<op>` handlers+services, domain field-schema, infrastructure/sequelize); composición por barrel-and-spread en `@api/tools/tools.module.ts`. Los 3 handlers de `additionalApis` (up/down/run) se scaffolean junto al agregado.
- **Backend (custom)**: servicio de ejecución raw-SQL transaccional (`QueryTypes.RAW`, sin introspección de catálogo) + función pura de parseo del delimitador `-- @up` / `-- @down` + seeder de arranque (upsert por `name`, `executionOrder` del prefijo `<NNN>`) bajo `@app/tools/migration/shared/`; lógica de los 3 handlers (transacciones, orden correlativo, `Operator` canónico, propagación de errores).
- **Assets**: nuevo layout PLANO `backend/src/database/migrations/<NNN>_<slug>.sql` con delimitador `-- @up` / `-- @down`; copiado a `dist/` por la config de assets de nest-cli.
- **Frontend**: `frontend/src/app/domains/admin/apps/tools/migration` (data-access + features) — list + detail read-only, 3 botones de acción, badges `isExecuted`/`isActive`, i18n; registro de nav/rutas/i18n (el BC `tools` ya existe por key-value).
- **Sin migración de datos** (módulo nuevo). **Sin nuevas dependencias** (Sequelize ya disponible).
- **Tier**: Complex. Gates: TDD activo para todo el código hand-written; ficheros `@aurora-catalyst-generated` exentos; `/security-review` (fresh, OBLIGATORIO — ejecuta SQL/DDL, alta superficie de seguridad); `judgment-day` (fresh, doble review por Complex).
