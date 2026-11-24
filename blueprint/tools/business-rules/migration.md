---
bounded_contexts:
  - tools
aggregates:
  - tools/migration
last_updated: 2026-11-01
keywords:
  - migración
  - migration
  - instalar migraciones
  - run migrations
  - run-scripts
  - todo o nada
  - all-or-nothing
  - orden de ejecución
  - executionOrder
  - activa
  - isActive
  - ejecutada
  - isExecuted
  - up-script
  - down-script
paths:
  - blueprint/tools/migration.module.yaml
  - backend/src/@app/tools/migration/**
  - backend/src/@api/tools/migration/**
  - backend/src/database/migrations/**
  - frontend/src/app/domains/admin/apps/tools/migration/**
---

# Reglas de Migration

> **Glosario**:
>
> - **Migración (`tools/migration`)**: fichero `.sql` versionado en git (`backend/src/database/migrations/<NNN>_<slug>.sql`) con una sección de subida (`upScript`) y otra de bajada (`downScript`). El cargador de arranque lo registra como una fila del catálogo, una por `name`.
> - **Activa (`isActive`)**: marca de inclusión que controla el usuario: solo las migraciones activas entran en la instalación conjunta. La plataforma nunca la cambia al instalar o desinstalar.
> - **Ejecutada (`isExecuted`)**: indica que el `upScript` está aplicado en la base; `executedAt` guarda cuándo.
> - **Orden (`executionOrder`)**: prefijo numérico del fichero (`0001_` → 1); fija el orden de la instalación conjunta.

---

## BR-TOOLS-MIGRATION-001 — Solo se instalan las migraciones activas y no instaladas, por `executionOrder`, en una única operación de todo o nada; instalar o desinstalar nunca cambia `Activo`

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md`                    |
| Trigger en | tools/migration — `toolsRunScriptsMigration`, `toolsUpScriptMigration`, `toolsDownScriptMigration` |

Severidad `blocking`: una instalación a medias dejaría el esquema de la base en un estado que ningún fichero describe, y un `isActive` cambiado por la plataforma metería o sacaría migraciones de la siguiente instalación sin que el usuario lo decidiera.

### Enunciado

La instalación conjunta (`run-scripts`) selecciona las migraciones con `isActive = true` e `isExecuted = false`, las ordena por `executionOrder` ascendente y ejecuta sus `upScript` dentro de una sola transacción de Postgres: si una falla, se revierten todas, DDL y marcas incluidas. Instalar (conjunta o individual) pone `isExecuted = true` y `executedAt`; desinstalar pone `isExecuted = false` y `executedAt = null`; ninguna de las tres operaciones escribe `isActive`.

### Casos exhaustivos

| #  | Operación          | Situación                                                         | Resultado                                                                                                   |
| -- | ------------------ | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1  | run-scripts        | migración activa y no ejecutada                                   | Se ejecuta su `upScript`; queda `isExecuted = true` y `executedAt` = ahora; `isActive` no cambia            |
| 2  | run-scripts        | migración inactiva                                                | No se ejecuta, aunque no esté ejecutada                                                                     |
| 3  | run-scripts        | migración ya ejecutada                                            | No se ejecuta de nuevo                                                                                      |
| 4  | run-scripts        | varias pendientes                                                 | Se ejecutan por `executionOrder` ascendente, sin filtro de versión                                         |
| 5  | run-scripts        | ninguna pendiente                                                 | Devuelve `true` sin abrir transacción                                                                       |
| 6  | run-scripts        | una pendiente sin `upScript`                                      | 422 `tools.error.migrationUpScriptMissing`; se revierte todo el lote                                       |
| 7  | run-scripts        | falla el DDL de una de ellas                                      | 422 `tools.error.migrationExecutionFailed` (el error de Postgres solo va al log del servidor); se revierte todo el lote, también lo ya ejecutado y sus marcas |
| 8  | up-script          | migración existente con `upScript`                                | Se ejecuta en su propia transacción; `isExecuted = true`, `executedAt` = ahora; `isActive` no cambia; no comprueba `isActive` ni `isExecuted` |
| 9  | down-script        | migración existente con `downScript`                              | Se ejecuta en su propia transacción; `isExecuted = false`, `executedAt = null`; `isActive` no cambia; vuelve a ser pendiente si está activa |
| 10 | up-script / down-script | falta el script correspondiente                              | 422 `tools.error.migrationUpScriptMissing` / `tools.error.migrationDownScriptMissing`; nada cambia         |
| 11 | up-script / down-script | el id no existe                                              | 404                                                                                                         |
| 12 | carga en el arranque | fichero `.sql` nuevo                                            | Se registra con `isActive = false` e `isExecuted = false`                                                   |
| 13 | carga en el arranque | fichero ya registrado                                           | Solo se refrescan `upScript`, `downScript` y `executionOrder`; `isActive` e `isExecuted` se conservan       |

### Implementa

- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.ts:49-64` — consulta `isActive = true AND isExecuted = false ORDER BY executionOrder ASC` y salida temprana sin pendientes (casos 1 a 5).
- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.ts:69-95` — una sola transacción para todo el lote; rechazo por `upScript` ausente; marcas sin `isActive` (casos 1, 6, 7).
- `backend/src/@app/tools/migration/shared/services/tools-execute-migration.service.ts:75-105` — DDL y marcas en la misma transacción (propia o la del lote) y traducción del fallo a 422 sin filtrar el error de Postgres (caso 7).
- `backend/src/@app/tools/migration/application/up-script/tools-up-script-migration.handler.ts:40-70` — instalación individual (casos 8, 10, 11).
- `backend/src/@app/tools/migration/application/down-script/tools-down-script-migration.handler.ts:40-70` — desinstalación individual (casos 9, 10, 11).
- `backend/src/@app/tools/migration/shared/services/tools-load-migrations.service.ts:69-74` y `:126-135` — upsert por `name` que solo refresca scripts y orden; filas nuevas inactivas y no ejecutadas (casos 12, 13).

### Tests

- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.spec.ts:'ToolsRunScriptsMigrationHandler > queries WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC using the canonical Aurora Query DSL'`
- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.spec.ts:'ToolsRunScriptsMigrationHandler > deploys all active pending migrations in ONE transaction and returns true'`
- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.spec.ts:'ToolsRunScriptsMigrationHandler > passes order:[{field:"executionOrder",dir:"asc"}] to getMigrationsService — removing the clause breaks this test'`
- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.spec.ts:'ToolsRunScriptsMigrationHandler > sets isExecuted=true and executedAt per migration — does NOT touch isActive (D5)'`
- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.spec.ts:'ToolsRunScriptsMigrationHandler > returns true with no deployments when there are no pending migrations'`
- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.spec.ts:'ToolsRunScriptsMigrationHandler > throws HttpException with migrationUpScriptMissing when an active+pending migration has null upScript'`
- `backend/src/@app/tools/migration/application/run-scripts/tools-run-scripts-migration.handler.spec.ts:'ToolsRunScriptsMigrationHandler > propagates errors from executeDdl as HttpException (all-or-nothing rollback, D4)'`
- `backend/src/@app/tools/migration/shared/services/tools-execute-migration.service.spec.ts:'ToolsExecuteMigrationService > executeDdl > rolls back and rethrows (wrapped) when the DDL fails — flag update never runs'`
- `backend/src/@app/tools/migration/shared/services/tools-execute-migration.service.spec.ts:'ToolsExecuteMigrationService > executeDdl > reuses an external transaction handle when provided — does NOT open a new one'`
- `backend/src/@app/tools/migration/shared/services/tools-execute-migration.service.spec.ts:'ToolsExecuteMigrationService > executeDdl > does NOT include the raw Postgres error in the HttpException response body'`
- `backend/src/@app/tools/migration/application/up-script/tools-up-script-migration.handler.spec.ts:'ToolsUpScriptMigrationHandler > deploys the up-script, sets isExecuted=true and executedAt, does NOT touch isActive'`
- `backend/src/@app/tools/migration/application/down-script/tools-down-script-migration.handler.spec.ts:'ToolsDownScriptMigrationHandler > reverts the down-script, sets isExecuted=false and executedAt=null, does NOT touch isActive'`
- `backend/src/@app/tools/migration/application/up-script/tools-up-script-migration.handler.spec.ts:'ToolsUpScriptMigrationHandler > throws HttpException when the upScript is missing or empty'`
- `backend/src/@app/tools/migration/application/down-script/tools-down-script-migration.handler.spec.ts:'ToolsDownScriptMigrationHandler > throws HttpException when the downScript is missing or empty'`

- `backend/src/@app/tools/migration/shared/services/tools-load-migrations.service.spec.ts:'ToolsLoadMigrationsService > onApplicationBootstrap > registers rows with isActive:false and isExecuted:false (D6)'`
- `backend/src/@app/tools/migration/shared/services/tools-load-migrations.service.spec.ts:'ToolsLoadMigrationsService > onApplicationBootstrap > upserts by natural key "name" — NOT by UUID'`

### Reglas relacionadas

- **BR-TOOLS-PROCEDURE-001** — el despliegue de procedures sigue el mismo patrón de todo o nada.
