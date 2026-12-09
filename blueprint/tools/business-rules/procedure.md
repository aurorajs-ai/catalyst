---
bounded_contexts:
  - tools
aggregates:
  - tools/procedure
last_updated: 2026-11-01
keywords:
  - procedure
  - procedimiento almacenado
  - stored procedure
  - función de Postgres
  - Postgres function
  - trigger
  - desplegar procedures
  - deploy procedures
  - run-scripts
  - todo o nada
  - all-or-nothing
  - versión más alta
  - highest version
  - deriva
  - drift
  - isUpdated
  - hash de definición
  - definition hash
paths:
  - blueprint/tools/procedure.module.yaml
  - backend/src/@app/tools/procedure/**
  - backend/src/@api/tools/procedure/**
  - backend/src/database/procedures/**
  - frontend/src/app/domains/admin/apps/tools/procedure/**
---

# Reglas de Procedure

> **Glosario**:
>
> - **Procedure (`tools/procedure`)**: FUNCTION, PROCEDURE o TRIGGER de Postgres versionado en git (`backend/src/database/procedures/<name>/<N>.sql`). El cargador de arranque registra una fila del catálogo por cada par (`name`, `version`).
> - **Activo (`isActive`)**: marca de inclusión que controla el usuario: solo los procedures activos entran en el despliegue conjunto.
> - **Ejecutado (`isExecuted`)**: indica que esa versión está desplegada; `hash` guarda la huella SHA-256 de la definición normalizada que Postgres devolvió al desplegarla.
> - **Cambiado (`isUpdated`)**: deriva detectada por la comprobación (`check-script`): la definición viva en Postgres ya no coincide con el `hash` guardado.

---

## BR-TOOLS-PROCEDURE-001 — Solo se despliegan los procedures activos nuevos o cambiados, y de cada nombre solo la versión más alta, en una única operación de todo o nada

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md`                    |
| Trigger en | tools/procedure — `toolsRunScriptsProcedure`, `toolsCheckScriptProcedure`                   |

Severidad `blocking`: un despliegue a medias dejaría funciones y triggers de distintas versiones conviviendo en la base, y desplegar dos versiones del mismo nombre haría que la última en ejecutarse pisara a la que se quería.

### Enunciado

El despliegue conjunto (`run-scripts`) selecciona los procedures con `isActive = true` y además `isExecuted = false` (nuevos) o `isUpdated = true` (cambiados por deriva), se queda con la versión más alta de cada `name` entre esas filas y ejecuta sus `upScript` dentro de una sola transacción de Postgres: si uno falla, se revierten todos. Cada despliegue guarda el `hash` de la definición viva y deja `isExecuted = true`, `isUpdated = false` y `executedAt`.

### Casos exhaustivos

| #  | Situación                                                                                  | Resultado                                                                                              |
| -- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 1  | activo y no ejecutado                                                                      | Se despliega                                                                                           |
| 2  | activo, ejecutado y con `isUpdated = true`                                                 | Se vuelve a desplegar y queda `isUpdated = false`                                                     |
| 3  | activo, ejecutado y sin deriva                                                             | No se despliega                                                                                        |
| 4  | inactivo                                                                                   | No se despliega, aunque sea nuevo o tenga deriva                                                      |
| 5  | varias versiones pendientes del mismo `name`                                               | Solo se despliega la de `version` más alta; las demás no se tocan                                     |
| 6  | la versión más alta ya está ejecutada sin deriva y una inferior está activa y pendiente    | Se despliega la inferior: la versión más alta se elige entre las filas pendientes, no entre todas     |
| 7  | ninguno pendiente                                                                          | Devuelve `true` sin abrir transacción                                                                  |
| 8  | el elegido no tiene `upScript`                                                             | Se salta sin error; el resto del lote sigue                                                            |
| 9  | falla el DDL de uno de ellos                                                               | 422 `tools.error.ddlExecutionFailed` (el error de Postgres solo va al log del servidor); se revierte todo el lote, también lo ya desplegado y sus marcas |
| 10 | despliegue correcto                                                                        | `hash` = SHA-256 de `pg_get_functiondef` (FUNCTION/PROCEDURE) o `pg_get_triggerdef` (TRIGGER); `isExecuted = true`, `isActive = true`, `isUpdated = false`, `executedAt` = ahora |
| 11 | `check-script` con la definición viva distinta del `hash` guardado (o el objeto ya no existe) | `isUpdated = true` y `checkedAt` = ahora; entra en el siguiente despliegue si está activo           |
| 12 | `check-script` con la definición viva igual al `hash` guardado                             | `isUpdated = false` y `checkedAt` = ahora                                                             |
| 13 | se edita el contenido de un `<N>.sql` ya registrado                                        | El arranque solo refresca `upScript` y `downScript`; no marca `isUpdated`, así que no se redespliega hasta que haya deriva o una versión nueva |
| 14 | aparece un `<N>.sql` nuevo                                                                 | El arranque lo registra con `isActive = false`, `isExecuted = false`, `isUpdated = false`             |

### Implementa

- `backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.ts:50-67` — consulta `isActive = true AND (isExecuted = false OR isUpdated = true)` ordenada por `name` y `version` descendente; salida temprana sin pendientes (casos 1 a 4, 7).
- `backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.ts:70-77` — se queda con la primera fila de cada `name`, la de versión más alta entre las pendientes (casos 5, 6).
- `backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.ts:82-102` — una sola transacción; salto sin `upScript`; marcas del despliegue (casos 8, 10).
- `backend/src/@app/tools/procedure/shared/services/tools-execute-procedure.service.ts:88-130` — DDL, cálculo del `hash` y marcas en la misma transacción; traducción del fallo a 422 (casos 9, 10).
- `backend/src/@app/tools/procedure/application/check-script/tools-check-script-procedure.handler.ts:51-65` — compara la huella viva con la guardada y escribe `isUpdated` y `checkedAt` (casos 11, 12).
- `backend/src/@app/tools/procedure/shared/services/tools-load-procedures.service.ts:66-71` y `:104-114` — upsert por (`name`, `version`) que solo refresca los scripts; filas nuevas inactivas (casos 13, 14).

### Tests

- `backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.spec.ts:'ToolsRunScriptsProcedureHandler > queries only active pending procedures — where must include isActive:true AND the OR predicate (canonical Aurora Query DSL)'`
- `backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.spec.ts:'ToolsRunScriptsProcedureHandler > deploys the highest version per procedure name in one transaction and returns true'`
- `backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.spec.ts:'ToolsRunScriptsProcedureHandler > returns true with no deployments when there are no pending procedures'`
- `backend/src/@app/tools/procedure/application/run-scripts/tools-run-scripts-procedure.handler.spec.ts:'ToolsRunScriptsProcedureHandler > propagates errors from executeDdl as HttpException (all-or-nothing rollback)'`
- `backend/src/@app/tools/procedure/shared/services/tools-execute-procedure.service.spec.ts:'ToolsExecuteProcedureService > executeDdl > captures the live normalized definition hash after a successful DDL'`
- `backend/src/@app/tools/procedure/shared/services/tools-execute-procedure.service.spec.ts:'ToolsExecuteProcedureService > executeDdl > rolls back and rethrows (wrapped) when the DDL fails — flag update never runs'`
- `backend/src/@app/tools/procedure/shared/services/tools-execute-procedure.service.spec.ts:'ToolsExecuteProcedureService > executeDdl > reuses an external transaction handle when provided — does NOT open a new one'`
- `backend/src/@app/tools/procedure/shared/services/tools-execute-procedure.service.spec.ts:'ToolsExecuteProcedureService > executeDdl > does NOT include the raw Postgres error in the HttpException response body'`
- `backend/src/@app/tools/procedure/application/check-script/tools-check-script-procedure.handler.spec.ts:'ToolsCheckScriptProcedureHandler > sets isUpdated=true when live hash differs from stored hash (drift detected)'`
- `backend/src/@app/tools/procedure/application/check-script/tools-check-script-procedure.handler.spec.ts:'ToolsCheckScriptProcedureHandler > sets isUpdated=false when live hash matches stored hash (no drift)'`
- `backend/src/@app/tools/procedure/shared/services/tools-load-procedures.service.spec.ts:'ToolsLoadProceduresService > onApplicationBootstrap > upserts one row per procedure+version from the SQL files'`

Los casos 6, 8 y 13 no tienen test propio.

### Reglas relacionadas

- **BR-TOOLS-MIGRATION-001** — la instalación de migraciones sigue el mismo patrón de todo o nada.
