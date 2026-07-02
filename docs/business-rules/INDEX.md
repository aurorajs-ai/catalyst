# Business Rules — Index

> Generado automáticamente. **No editar a mano**. Regenera con `pnpm br:generate`.

- Generado: `2026-07-02T17:43:23.380Z`
- Reglas totales: **41**
  - Activas: 32
  - Derogadas: 9
  - Propuestas: 0
- Archivos: 12

## Catálogo

| ID | Título | BCs | Agregados | Estado | Severidad | Last updated | Archivo |
| -- | ------ | --- | --------- | ------ | --------- | ------------ | ------- |
| `BR-DASHBOARD-LAYOUT-001` | Un `DashboardLayout` pertenece a una account XOR a un role: propietario único, nunca ambos ni ninguno | dashboard | layout | `active` | `blocking` | 2026-06-22 | [link](../../cliter/dashboard/business-rules/layout.md) |
| `BR-HUB-APP-001` | Provisión OAuth atómica al registrar un HubApp | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `derogated` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-002` | El create-app del HUB es el único dueño de la provisión OAuth de satélites | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `derogated` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-003` | El secret de OAuthApplication se genera en backend y se expone una sola vez | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-004` | El launchpad y los endpoints de preferencias requieren `hub.launchpad.access` | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-005` | El input de `reorder-apps` está acotado: máx 200 entradas, sin duplicados, UUIDs válidos | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `derogated` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-006` | Dueño único bidireccional de la identidad OAuth de satélites | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-007` | Deprovisión OAuth atómica al borrar un HubApp | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `derogated` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-008` | Asimetría deliberada del borrado: historial HubApp vs credenciales OAuth hard-deleted | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `informational` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-009` | Provisión atómica de siete escrituras al registrar un HubApp (con guard de colisión) | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `derogated` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-010` | Deprovisión atómica ampliada al borrar un HubApp (con eliminación IAM) | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `derogated` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-011` | Filtro de visibilidad server-side del launchpad por `<code>.access` | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `derogated` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-012` | El `code` es el namespace: charset estricto y unicidad forzada en registro | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `derogated` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-013` | `code` y `applicationId` son inmutables en el update de HubApp: el handler los elimina del payload (strip silencioso) antes de calcular el delta, y la UI deshabilita `code` en modo edición. | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-014` | Provisión atómica de siete escrituras al registrar un HubApp (permiso `hub.app.<code>.access`) | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-015` | Deprovisión atómica ampliada al borrar un HubApp (permiso `hub.app.<code>.access`) | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-016` | Filtro de visibilidad server-side del launchpad por `hub.app.<code>.access` | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-017` | El `code` es el namespace: charset estricto y unicidad forzada en registro (`hub.app.<code>.access`) | hub, o-auth, iam | app, application, client, application-client, bounded-context, permission | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app.md) |
| `BR-HUB-APP-ACCOUNT-001` | La preferencia pertenece exclusivamente a la cuenta autenticada | hub, iam | app-account, app, account | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app-account.md) |
| `BR-HUB-APP-ACCOUNT-002` | La fila de preferencia se crea de forma perezosa y nunca se duplica | hub, iam | app-account, app, account | `active` | `blocking` | 2026-06-25 | [link](../../cliter/hub/business-rules/app-account.md) |
| `BR-HUB-APP-ACCOUNT-003` | Alternar el favorito resetea el `sort` personal al cambiar de grupo | hub, iam | app-account, app, account | `derogated` | `informational` | 2026-06-25 | [link](../../cliter/hub/business-rules/app-account.md) |
| `BR-IAM-ACCOUNT-001` | `dPermissions` se recalcula en cada emisión de token | iam, o-auth | account, application | `active` | `blocking` | 2026-06-11 | [link](../../cliter/iam/business-rules/account.md) |
| `BR-NORTHWIND-SHIPMENT-001` | La sincronización agrupa los registros de SAP por centro+material y suma las cantidades | northwind | shipment | `active` | `informational` | 2026-06-17 | [link](../../cliter/northwind/business-rules/shipment.md) |
| `BR-NORTHWIND-SHIPMENT-002` | Los registros con centro (WERKS) vacío se descartan y no se envían a Northwind | northwind | shipment | `active` | `informational` | 2026-06-17 | [link](../../cliter/northwind/business-rules/shipment.md) |
| `BR-NORTHWIND-SHIPMENT-003` | Un envío fallido se reintenta hasta 3 veces con 15 minutos de espera | northwind | shipment | `active` | `informational` | 2026-06-17 | [link](../../cliter/northwind/business-rules/shipment.md) |
| `BR-OAUTH-APPLICATION-001` | El secret de OAuthApplication se persiste bcrypt-hasheado, se enmascara en lectura y solo se compara, nunca se devuelve legible | o-auth, hub | application, app | `active` | `blocking` | 2026-06-11 | [link](../../cliter/o-auth/business-rules/application.md) |
| `BR-OAUTH-AUTHCODE-001` | Código de autorización de un solo uso (consumo atómico) | o-auth | authorization-code | `active` | `blocking` | 2026-06-08 | [link](../../cliter/o-auth/business-rules/authorization-code.md) |
| `BR-OAUTH-AUTHCODE-002` | Expiración del código en ventana corta | o-auth | authorization-code | `active` | `blocking` | 2026-06-08 | [link](../../cliter/o-auth/business-rules/authorization-code.md) |
| `BR-OAUTH-AUTHCODE-003` | Binding exacto de clientId y redirect_uri en el canje | o-auth | authorization-code | `active` | `blocking` | 2026-06-08 | [link](../../cliter/o-auth/business-rules/authorization-code.md) |
| `BR-OAUTH-AUTHCODE-004` | Verificación PKCE S256 obligatoria en el canje | o-auth | authorization-code | `active` | `blocking` | 2026-06-08 | [link](../../cliter/o-auth/business-rules/authorization-code.md) |
| `BR-OAUTH-AUTHCODE-005` | `/authorize`: validación de petición y redirect_uri sin open-redirect | o-auth | authorization-code | `active` | `blocking` | 2026-06-08 | [link](../../cliter/o-auth/business-rules/authorization-code.md) |
| `BR-OAUTH-HUBSESSION-001` | El logout RP-initiated termina la sesión del hub | o-auth | hub-session | `active` | `blocking` | 2026-06-09 | [link](../../cliter/o-auth/business-rules/hub-session.md) |
| `BR-OAUTH-HUBSESSION-002` | Validación same-origin de `post_logout_redirect_uri` (anti open-redirect) | o-auth | hub-session | `active` | `blocking` | 2026-06-09 | [link](../../cliter/o-auth/business-rules/hub-session.md) |
| `BR-REPORT-001` | El motor SIEMPRE scopea por tenant en cada tabla del cubo | reporting | report | `active` | `blocking` | 2026-07-02 | [link](../../cliter/reporting/business-rules/report.md) |
| `BR-REPORT-002` | La selección solo es válida contra la whitelist del cubo | reporting | report | `active` | `blocking` | 2026-07-02 | [link](../../cliter/reporting/business-rules/report.md) |
| `BR-REPORT-003` | El resultado de un reporte en modo cliente tiene un cap duro de filas | reporting | report | `active` | `blocking` | 2026-07-02 | [link](../../cliter/reporting/business-rules/report.md) |
| `BR-REPORT-004` | Todo cubo registrado DEBE declarar al menos un `systemReport` | reporting | report | `active` | `blocking` | 2026-07-02 | [link](../../cliter/reporting/business-rules/report.md) |
| `BR-REPORT-CATEGORY-001` | El color de una categoría debe ser un hex RGB válido (#rrggbb) | reporting | report-category | `active` | `blocking` | 2026-07-02 | [link](../../cliter/reporting/business-rules/report-category.md) |
| `BR-REPORT-CATEGORY-002` | El nombre de una categoría debe ser único | reporting | report-category | `active` | `blocking` | 2026-07-02 | [link](../../cliter/reporting/business-rules/report-category.md) |
| `BR-REPORT-FAVORITE-001` | El favorito de un reporte pertenece exclusivamente a la cuenta del JWT | reporting | report-favorite | `active` | `blocking` | 2026-07-02 | [link](../../cliter/reporting/business-rules/report-favorite.md) |
| `BR-SAP-EVENT-LOG-001` | El registro durable de un evento refleja el número real de intentos de procesamiento y el instante del último intento terminal; el campo `status` es el único discriminador del resultado (procesado vs dead-letter). | sap-integration | sap-event-log | `active` | `informational` | 2026-06-24 | [link](../../cliter/sap-integration/business-rules/sap-event-log.md) |
