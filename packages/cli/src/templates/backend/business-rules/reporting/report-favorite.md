---
bounded_contexts:
  - reporting
aggregates:
  - reporting/report-favorite
last_updated: 2026-07-02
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
| Estado    | `active`                                                               |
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
- `backend/src/@app/reporting/report-favorite/application/paginate/reporting-paginate-reports-favorites.handler.spec.ts:'merges (does not replace) a client-supplied where with currentAccount.id scoping via Operator.and'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-001** ([`blueprint/hub/business-rules/app-account.md`](../../hub/business-rules/app-account.md)) — regla análoga en `hub`: la preferencia de launchpad pertenece exclusivamente a la cuenta del JWT, con el mismo patrón (ignorar `accountId` del payload, usar `currentAccount.id`).

