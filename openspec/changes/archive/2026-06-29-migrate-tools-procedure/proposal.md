## Why

Aurora legacy tiene un agregado `procedure` (BC `tools`) que gobierna los objetos procedurales de la base de datos —stored procedures, functions y triggers— con un ciclo de vida de deploy/versión/drift/run. aurora-catalyst aún no lo tiene: el esquema existe en `cliter/tools/procedure.aurora.yaml` pero el módulo **no está generado** y no hay forma de instalar, versionar ni auditar objetos de BD desde la plataforma.

Migrarlo no es un copy-paste: el legacy arrastra bugs de seguridad y consistencia que NO queremos heredar. En concreto: ejecuta DDL **sin transacción** (un fallo a mitad de batch deja la BD a medio aplicar y, en el siguiente run, doble-ejecuta lo ya aplicado); ejecuta el DDL con `QueryTypes.SELECT` hardcodeado (modo incorrecto para DDL); interpola `procedure.name` directamente en consultas a `information_schema`/`pg_catalog` (smell de SQL injection); detecta drift solo por **existencia** del objeto, no por su definición real; usa una **fuente de verdad equivocada** —un array TS monolítico en `src/assets/tools/procedures.ts`— en vez de ficheros versionados en git; el `check-script` escribe flags pero pide un permiso de **lectura** (mismatch); y los errores de ejecución solo se loguean, nunca llegan a la UI.

Es una migración Complex (volumen de código custom + flujos fuera de la forma estándar de módulo): se hace **build-it-right**, corrigiendo cada uno de esos defectos en el destino.

## What Changes

- **Fuente de verdad = ficheros `.sql` versionados en git**, NO la UI ni un array TS monolítico (se abandona el `procedures.ts` del legacy). Layout: `backend/src/assets/tools/procedures/<name>/<N>.sql`, donde `N` es un **entero correlativo por procedure** (1, 2, 3…), no semver. Cada fichero contiene las secciones up Y down separadas por un delimitador convencional (`-- @up` / `-- @down`). Un **servicio seeder de arranque** (análogo del `ToolsLoadProceduresService.onApplicationBootstrap` legacy) parsea los ficheros y hace upsert de filas `ToolsProcedure`. Cada cambio de procedure pasa por git: historial, blame, PR, diffs SQL limpios.
- **Cambio de semántica del campo `version`**: de `varchar(16)` semver a un **entero correlativo por procedure**. Es un cambio al esquema `cliter/tools/procedure.aurora.yaml`. Consecuencia: el gating legacy de `run-scripts` ("version <= versión del package.json de la app") **ya no aplica**; el nuevo modelo es "el estado deseado de cada procedure es el fichero de versión MÁS ALTA", y `run-scripts` despliega la última versión de cada procedure (los ficheros anteriores son historial git).
- **Deploy transaccional (el fix de seguridad clave)**: PostgreSQL tiene DDL transaccional. Se envuelve la ejecución del DDL + las actualizaciones de flags (`isExecuted`/`isActive`/`executedAt`/`hash`) en **una transacción por deploy**; `run-scripts` corre el batch completo en **una sola transacción** (todo-o-nada). El DDL se ejecuta con el modo correcto (`QueryTypes.RAW`, no el `QueryTypes.SELECT` hardcodeado del legacy).
- **Drift = comparación de la definición VIVA**, no solo existencia (legacy) ni hash del fichero. En cada deploy se captura y almacena el hash (SHA-256) de la definición desplegada **normalizada por Postgres** (`pg_get_functiondef(oid)` para FUNCTION/PROCEDURE; `pg_get_triggerdef`/`information_schema.triggers` para TRIGGER). `check-script` recomputa el hash desde el objeto VIVO en BD y lo compara con el almacenado → detecta cambios fuera de banda. Trampa documentada: Postgres reformatea las definiciones, así que NUNCA se compara el SQL del fichero contra la definición viva por string; se comparan hashes de la definición viva normalizada (capturada en deploy vs ahora). Branch por `type`.
- **4 endpoints vía `additionalApis`** (ya declarados en el YAML: `up-script`, `down-script`, `check-script`, `run-scripts` — mutations POST). El CLI hace scaffold de los stubs handler/controller/resolver; se rellena la lógica por `catalyst-handler-composer`. Solo gobernanza/ciclo de vida — **sin puerto de invocación** del procedure. Build-it-right: lookups a `information_schema`/`pg_catalog` **parametrizados**; `check-script` escribe (`isExecuted`/`checkedAt`) → necesita permiso de **escritura**; los errores de ejecución se **propagan a la UI**.
- **Frontend**: list + detail (`detailMode: view`); scripts mostrados **read-only** (visor de código; los scripts vienen de fichero, no se editan en UI); las 4 acciones como botones (install/uninstall con diálogos de confirmación, check por fila, run-scripts global con confirmación). Estado de drift/ejecución (`isUpdated`/`isExecuted`/`isActive`) como badges. Todo i18n.

## Capabilities

### New Capabilities

- `tools-procedure-governance`: el agregado `ToolsProcedure` (CRUD generado por CLI), la fuente de verdad en ficheros `.sql` versionados con su delimitador up/down y el seeder de arranque, el modelo de versión como entero correlativo, los 4 endpoints de ciclo de vida (up-script/down-script/check-script/run-scripts) con deploy transaccional, drift por hash de definición viva normalizada, lookups parametrizados y permisos correctos, y la UI list+detail read-only con acciones y badges.

### Modified Capabilities

<!-- El BC tools ya existe (lo generó key-value) pero no tiene spec archivado para procedure. La gobernanza de procedure se captura como capability NUEVA. -->

None

## Business rules affected

None

## Harness rules applicable

- **HR-CODEGEN-001 — COMPLY**: los ficheros generados por el CLI (`@aurora-catalyst-generated`) son editables; el motor `.origin` reconcilia en regeneración. No se crean módulos paralelos para esquivar el generado.
- **HR-MODULES-001 — COMPLY**: cualquier registro de provider (seeder de arranque, servicio de ejecución raw-SQL, handlers de los `additionalApis`) se hace por **barrel-and-spread** en el `@api/tools/tools.module.ts` generado; sin shadow module.
- **HR-FLOWS-001 — COMPLY**: los `additionalApis` son scaffold del CLI alrededor del agregado (no son flujos protocolarios hand-written); si algún endpoint creciera a un flujo a mano, su forma se gobierna por HR-FLOWS-001 (subdirs + composite handler, dispatch no duplicado entre transports).

## Impact

- **Esquema**: `cliter/tools/procedure.aurora.yaml` — `version` pasa de `varchar(16)`/semver a entero correlativo (tipo + descripción); confirmar `front.detailMode: view`.
- **Backend (generado por CLI)**: módulo `tools/procedure` completo en `@api/tools/procedure` (controllers/resolvers/dto/graphql) + `@app/tools/procedure` (application/`<op>` handlers+services, domain field-schema, infrastructure/sequelize); composición por barrel-and-spread en `@api/tools/tools.module.ts`. Los 4 handlers de `additionalApis` (up/down/check/run) se scaffolean junto al agregado.
- **Backend (custom)**: servicio de ejecución raw-SQL transaccional + seeder de arranque bajo `@app/tools/procedure/shared/services/`; lógica de los 4 handlers (transacciones, lookups parametrizados, drift SHA-256 sobre definición viva, permisos correctos).
- **Assets**: nuevo layout `backend/src/assets/tools/procedures/<name>/<N>.sql` con delimitador `-- @up` / `-- @down`.
- **Frontend**: `frontend/src/app/domains/admin/bounded-contexts/tools/procedure` (data-access + features) — list + detail read-only, 4 botones de acción, badges de estado, i18n; registro de nav/rutas/i18n (el BC `tools` ya existe).
- **Sin migración de datos** (módulo nuevo). **Sin nuevas dependencias** (Sequelize ya disponible).
- **Tier**: Complex. Gates: TDD activo para todo el código hand-written; `@aurora-catalyst-generated` exento; `/security-review` (fresh, OBLIGATORIO — ejecuta SQL/DDL, alta superficie de seguridad); `judgment-day` (fresh, doble review por Complex).
