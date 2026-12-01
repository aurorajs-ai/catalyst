---
bounded_contexts:
  - reporting
aggregates:
  - reporting/report-favorite
last_updated: 2026-12-01
keywords:
  - favorito de reporte
  - report favorite
  - propiedad del favorito
  - favorite ownership
  - accountId del JWT
  - currentAccount
  - lazy upsert
  - idempotente
  - idempotent
  - IDOR
  - account scoping
  - ReportFavorite
paths:
  - backend/src/@app/reporting/report-favorite/**
  - backend/src/@api/reporting/report-favorite/**
  - backend/src/@app/reporting/report/application/toggle-report-favorite/**
  - blueprint/reporting/report-favorite.module.yaml
---

# Reglas de ReportFavorite

---

## BR-REPORT-FAVORITE-001 — El favorito de un reporte pertenece exclusivamente a la cuenta del JWT

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-02-add-reporting-subsystem/proposal.md`                |

### Enunciado

Un `ReportFavorite` pertenece exclusivamente a `currentAccount.id`, resuelto desde el JWT vía `handlerMeta.currentAccount` (decorador `@CurrentAccount()`); el cliente **nunca** provee `accountId`. Todos los handlers de lectura/escritura de favoritos resuelven `accountId` desde el principal del JWT y fallan cerrado (`UnauthorizedException`) si está ausente. Los handlers basados en `where` (get, paginate, delete-bulk, find-generic) combinan el `where` del cliente con `accountId` mediante `Operator.and`, de modo que el filtro del cliente solo puede **acotar**, nunca ampliar más allá de su propia cuenta. La vía canónica de escritura es un upsert perezoso e idempotente (`toggle`): si no existe fila para `(reportId, accountId)` la crea con `isFavorite: true`; si existe, la borra (quita el favorito). Regla análoga a **BR-HUB-APP-ACCOUNT-001**.

### Casos exhaustivos

| # | Quién envía `accountId`                                              | Comportamiento del handler                                                        | Resultado                                                        |
| - | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1 | Nadie — el payload solo lleva `reportId` / `items[]` / `queryStatement` | El handler lee `handlerMeta.currentAccount.id`                                        | Escritura/lectura resuelta para la cuenta correcta                  |
| 2 | Un cliente malintencionado envía `accountId` en el payload de create/update | El handler ignora el campo del payload y usa `currentAccount.id`                | `accountId` del payload descartado; se usa el del JWT                |
| 3 | Un cliente envía un `where`/`queryStatement` propio a un handler get/paginate/delete-bulk/find-generic | El handler combina `where` del cliente con `{ accountId }` vía `Operator.and` | El filtro solo acota; nunca puede leer/borrar favoritos de otra cuenta |
| 4 | Ningún `where` en get/paginate/delete-bulk/find-generic                 | El handler usa `{ accountId }` como único filtro                                      | Devuelve/afecta solo las filas de esa cuenta                        |
| 5 | `currentAccount` ausente en cualquier handler                           | Guard `if (!accountId) throw new UnauthorizedException(...)`                          | `UnauthorizedException` antes de tocar el servicio de dominio       |
| 6 | `toggle` sin fila previa para `(reportId, accountId)`                    | Crea la fila con `isFavorite: true`                                                    | Primera llamada = marcar como favorito                              |
| 7 | `toggle` con fila previa para `(reportId, accountId)`                    | Borra la fila (`deleteFavoriteService`)                                                | Segunda llamada = desmarcar como favorito                            |
| 8 | Dos cuentas distintas llaman a `toggle` con el mismo `reportId`          | Cada handler usa su propio `currentAccount.id`                                         | Filas independientes: cada cuenta tiene su propio favorito           |

### Implementa

- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.ts:46` — `const accountId: string = handlerMeta?.currentAccount?.id;` — vía canónica: upsert perezoso e idempotente (find → si existe delete, si no create).
- `backend/src/@app/reporting/report-favorite/application/get/reporting-get-reports-favorites.handler.ts:30-44` — `get`: guard `UnauthorizedException` si no hay `accountId`; `where` del cliente combinado con `{ accountId }` vía `Operator.and`.
- `backend/src/@app/reporting/report-favorite/application/delete/reporting-delete-reports-favorites.handler.ts:38-52` — `delete-bulk`: mismo guard + mismo merge `Operator.and` antes de leer (`getService`) y borrar (`deleteService`).
- `backend/src/@app/reporting/report-favorite/application/create/reporting-create-report-favorite.handler.ts:33-42` — `create`: guard + `accountId` inyectado en el payload saneado, ignorando cualquier `accountId` del cliente.
- `backend/src/@app/reporting/report-favorite/application/find/reporting-find-report-favorite-by-id.handler.ts:27-38` — `find-by-id`: mismo guard; lookup por `(reportId, accountId)` del JWT.
- `backend/src/@app/reporting/report-favorite/application/find/reporting-find-report-favorite.handler.ts:30-43` — `find-generic`: mismo guard + merge `Operator.and`.

### Tests

- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.spec.ts:'ignores accountId from the payload and uses currentAccount.id (BR-REPORT-FAVORITE)'`
- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.spec.ts:'creates a favorite row when no existing row is found (first call)'`
- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.spec.ts:'deletes the favorite row when an existing row is found (second call)'`
- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.spec.ts:'delete WHERE clause includes both reportId AND accountId (not reportId alone)'`
- `backend/src/@app/reporting/report-favorite/application/get/reporting-get-reports-favorites.handler.spec.ts:'scopes the query to currentAccount.id when the client sends no where clause'`
- `backend/src/@app/reporting/report-favorite/application/get/reporting-get-reports-favorites.handler.spec.ts:'merges (does not replace) a client-supplied where with currentAccount.id scoping via Operator.and'`
- `backend/src/@app/reporting/report-favorite/application/get/reporting-get-reports-favorites.handler.spec.ts:'throws UnauthorizedException when currentAccount is absent (fail closed)'`
- `backend/src/@app/reporting/report-favorite/application/delete/reporting-delete-reports-favorites.handler.spec.ts:'merges (does not replace) a client-supplied where with currentAccount.id scoping'`
- `backend/src/@app/reporting/report-favorite/application/delete/reporting-delete-reports-favorites.handler.spec.ts:'throws UnauthorizedException when currentAccount is absent (fail closed)'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-001** ([`blueprint/hub/business-rules/app-account.md`](../../hub/business-rules/app-account.md)) — regla análoga en `hub`: la preferencia de launchpad pertenece exclusivamente a la cuenta del JWT, con el mismo patrón (ignorar `accountId` del payload, usar `currentAccount.id`).

### Derogación

Derogada el 2026-12-01 por **BR-REPORT-FAVORITE-002** (tarea T-457).
Razón: el enunciado y los casos 2-5 describían handlers genéricos (get, paginate, delete-bulk, find-generic, create, update) expuestos por REST y GraphQL. Esas APIs se retiraron porque permitían a un cliente tocar favoritos de otra cuenta, y el pivot ya no expone ningún transporte genérico. La intención se mantiene en la regla sucesora.

---

## BR-REPORT-FAVORITE-002 — El favorito de un reporte pertenece exclusivamente a la cuenta del JWT y solo se escribe con `toggleReportFavorite`

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | T-457 (cierre de las APIs genéricas del pivot `report-favorite`; sucede a BR-REPORT-FAVORITE-001) |

### Enunciado

Un `ReportFavorite` pertenece exclusivamente a `currentAccount.id`, resuelto desde el JWT vía `handlerMeta.currentAccount` (decorador `@CurrentAccount()`); el cliente **nunca** provee `accountId`. El pivot `report-favorite` NO expone ningún transporte genérico (ni REST ni GraphQL). El único camino de escritura es `toggleReportFavorite`, protegido por `reporting.catalog.access`: un upsert perezoso e idempotente que, si no existe fila para `(reportId, accountId)`, la crea con `isFavorite: true` y, si existe, la borra. El único camino de lectura es el catálogo (`getReportingCatalog`, también bajo `reporting.catalog.access`), que consulta solo los favoritos de la cuenta del JWT y los devuelve en el campo `favorites` de cada reporte. Ambos fallan cerrado (`UnauthorizedException`) si la cuenta está ausente. Regla análoga a **BR-HUB-APP-ACCOUNT-001**.

### Casos exhaustivos

| # | Situación                                                                  | Comportamiento                                                                       | Resultado                                                              |
| - | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| 1 | El payload de `toggleReportFavorite` solo lleva `reportId`                  | El handler lee `handlerMeta.currentAccount.id`                                       | Escritura resuelta para la cuenta correcta                             |
| 2 | Un cliente malintencionado envía `accountId` en el payload de `toggle`      | El handler ignora el campo y usa `currentAccount.id`                                 | `accountId` del payload descartado; se usa el del JWT                  |
| 3 | `currentAccount` ausente en `toggle`                                       | Guard `if (!accountId) throw new UnauthorizedException(...)`                         | `UnauthorizedException` antes de tocar el servicio de dominio          |
| 4 | `toggle` sin fila previa para `(reportId, accountId)`                       | Crea la fila con `isFavorite: true`                                                  | Primera llamada = marcar como favorito                                 |
| 5 | `toggle` con fila previa para `(reportId, accountId)`                       | Borra la fila filtrando por `reportId` Y `accountId`                                 | Segunda llamada = desmarcar como favorito                              |
| 6 | Dos cuentas distintas llaman a `toggle` con el mismo `reportId`             | Cada handler usa su propio `currentAccount.id`                                       | Filas independientes: cada cuenta tiene su propio favorito             |
| 7 | Se lee el catálogo                                                         | La consulta de favoritos filtra por `accountId` del JWT e `isFavorite: true`         | Cada reporte lleva `favorites` solo con la cuenta llamante, nunca con otras |
| 8 | Cualquier llamante intenta una operación genérica sobre `report-favorite` (create, find, get, paginate, update, delete) | No existe: el pivot no registra controlador ni resolver                          | No hay ruta; ninguna cuenta puede leer o escribir favoritos ajenos    |

### Implementa

- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.ts:47` — `const accountId: string | undefined = handlerMeta?.currentAccount?.id;` — vía canónica: upsert perezoso e idempotente (find, y si existe delete, si no create).
- `backend/src/@api/reporting/report/resolvers/reporting-toggle-report-favorite-report.resolver.ts:28` — `@Auth('reporting.catalog.access')`; el controlador REST del mismo nombre aplica el mismo permiso.
- `backend/src/@app/reporting/report/application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler.ts:125` — la lectura de favoritos filtra `accountId: { eq: account?.id }` e `isFavorite: { eq: true }`.
- `blueprint/reporting/report.module.yaml` — el pivot `report-favorite` excluye sus operaciones genéricas, y de ahí no se genera transporte.

### Tests

- `backend/src/@api/reporting/reporting-account-isolation.spec.ts:'has no report-favorite controller'`
- `backend/src/@api/reporting/reporting-account-isolation.spec.ts:'has no report-favorite resolver'`
- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.spec.ts:'ignores accountId from the payload and uses currentAccount.id (BR-REPORT-FAVORITE)'`
- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.spec.ts:'creates a favorite row when no existing row is found (first call)'`
- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.spec.ts:'deletes the favorite row when an existing row is found (second call)'`
- `backend/src/@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.spec.ts:'delete WHERE clause includes both reportId AND accountId (not reportId alone)'`

### Reglas relacionadas

- **BR-REPORT-FAVORITE-001** — regla derogada por esta; describía además los handlers genéricos retirados.
- **BR-HUB-APP-ACCOUNT-001** ([`blueprint/hub/business-rules/app-account.md`](../../hub/business-rules/app-account.md)) — regla análoga en `hub`: la preferencia de launchpad pertenece exclusivamente a la cuenta del JWT, con el mismo patrón.
