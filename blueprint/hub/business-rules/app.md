---
bounded_contexts:
  - hub
  - o-auth
  - iam
aggregates:
  - hub/app
  - o-auth/application
  - o-auth/client
  - o-auth/application-client
  - iam/bounded-context
  - iam/permission
last_updated: 2026-12-01
keywords:
  - app satélite
  - satellite app
  - provisión OAuth
  - OAuth provisioning
  - deprovisión OAuth
  - OAuth deprovisioning
  - transacción atómica
  - atomic transaction
  - dueño único
  - single owner
  - dueño bidireccional
  - two-directional owner
  - secret de un solo envío
  - one-time secret
  - credential bundle
  - applicationId
  - HubApp
  - OAuthApplication
  - OAuthClient
  - autorización
  - authorization code
  - refresh token revocation
  - revocación refresh token
  - asimetría de borrado
  - delete asymmetry
  - code liberado
  - freed code
  - dangling applicationId
  - dashboard
  - hub.dashboard.access
  - acceso al dashboard
  - dashboard access
  - launchpad
  - hub.launchpad.access
  - acceso al launchpad
  - launchpad access
  - save my launchpad layout
  - saveMyLaunchpadLayout
  - input bounds launchpad layout
  - bounded context por app
  - per-app bounded context
  - permiso dinámico
  - dynamic permission
  - IamBoundedContext
  - IamPermission
  - namespace collision
  - colisión de namespace
  - charset guard
  - filtro de visibilidad
  - visibility filter
  - dPermissions
  - migración idempotente
  - idempotent migration
  - seeder de boot
  - boot seeder
paths:
  - backend/src/@app/hub/app/application/create/**
  - backend/src/@app/hub/app/application/delete/**
  - backend/src/@app/hub/app/application/get/**
  - backend/src/@app/hub/app/application/find/**
  - backend/src/@app/hub/app/application/paginate/**
  - backend/src/@app/hub/app/application/toggle-favorite/**
  - backend/src/@app/hub/app/application/save-my-launchpad-layout/**
  - backend/src/@app/hub/app/application/my-preferences/**
  - backend/src/@app/hub/app/shared/**
  - backend/src/@app/hub/app/domain/**
  - backend/src/@app/o-auth/application/domain/**
  - backend/src/@app/o-auth/shared/functions/**
  - backend/src/@bridges/o-auth/application/adapters/**
  - backend/src/@bridges/o-auth/application/ports/**
  - backend/src/@bridges/iam/permission/adapters/**
  - backend/src/@bridges/iam/permission/ports/**
  - backend/src/@bridges/iam/bounded-context/adapters/**
  - backend/src/@bridges/iam/bounded-context/ports/**
  - backend/src/@api/hub/app/resolvers/**
  - backend/src/@api/hub/hub-per-app-permission.seeder.ts
  - backend/src/@app/hub/hub.seed.ts
  - backend/test/acceptance/hub/hub-app-provisioning.e2e-spec.ts
  - backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts
  - backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts
  - frontend/src/app/domains/admin/apps/hub/app/**
---

# Reglas de HubApp

> **Glosario**:
>
> - **HubApp**: entidad del bounded context `hub` que representa una aplicación satélite registrada en el sistema SSO.
> - **OAuthApplication**: entidad del bounded context `o-auth` que representa la identidad OAuth de una aplicación (portadora del `client_id` público y el `secret`).
> - **OAuthClient**: configuración técnica de un tipo de concesión (`grantType`) para una `OAuthApplication`. La provisión crea siempre uno de tipo `AUTHORIZATION_CODE`.
> - **pivot**: fila en `o_auth_application_client` que liga `OAuthApplication` ↔ `OAuthClient` en una relación M2M.
> - **credential bundle**: objeto `{ hubServerUrl, code, secret, redirectUri }` devuelto UNA sola vez en la respuesta de creación del `HubApp`. El `secret` no se persiste en ninguna ruta de lectura del HUB.
> - **puerto cross-BC**: `IOAuthApplicationProvisioner`; la interfaz que el handler del HUB inyecta para escribir en `o-auth` sin importar directamente ningún repositorio de ese BC.
> - **deprovisión**: proceso inverso a la provisión; borra físicamente la identidad OAuth (`OAuthApplication`, `OAuthClient`, pivot) de un satélite y revoca sus refresh tokens, todo en una transacción Sequelize todo-o-nada.
> - **refresh token**: token de larga duración que permite renovar el access token. La deprovisión los borra (vector de renovación eliminado).
> - **access token**: token de corta duración. La deprovisión NO los borra; expiran solos y los purga `TokenRetentionService`.
> - **cliente compartido**: `OAuthClient` referenciado por más de una `OAuthApplication` vía la tabla pivot. La deprovisión NO lo borra — solo elimina el enlace (fila pivot) y deja el cliente y sus tokens intactos.
> - **avoidConstraint**: bandera Aurora que suprime la FK física entre `HubApp.applicationId` y `OAuthApplication.id`; permite que un `HubApp` archivado conserve su `applicationId` apuntando a un registro ya borrado sin error de base de datos.
> - **IamBoundedContext por-app**: fila en `iam_bounded_context` cuyo `name` es igual al `code` del `HubApp`; convierte la app satélite en un bounded context de primera clase en el namespace de permisos de la plataforma.
> - **permiso dinámico**: permiso IAM con nombre `hub.app.<code>.access` (p. ej. `code = facturacion` → `hub.app.facturacion.access`) creado al registrar un `HubApp` y borrado al deprovisionar. El prefijo `hub.app.` fue introducido en la revisión 2026-06-12 para aislar el namespace de apps satélite del namespace de BCs estáticos de la plataforma (el formato anterior `<code>.access` era un error de especificación).
> - **guard de colisión de namespace**: verificación de existencia explícita (dos lecturas COMMITTED dentro de la TX) que impide registrar un `HubApp` cuyo `code` ya esté tomado como nombre de BC o permiso.
> - **filtro de visibilidad**: filtro server-side post-autorización en `hubGetApps` que reduce el resultado a las apps cuyo `hub.app.<code>.access` ∈ `dPermissions.all` del llamante.
> - **dPermissions**: snapshot de permisos del token JWT de la cuenta autenticada; se regenera en cada emisión de token (login / refresh). La frescura la garantiza BR-IAM-ACCOUNT-001.
> - **seeder de reconciliación**: `HubPerAppPermissionSeeder`; pase de boot idempotente que crea el BC y el permiso `hub.app.<code>.access` faltantes para `HubApp` registrados antes del despliegue de H2.5. Dos caminos: (1) permiso canónico ya existe → skip; (2) no existe → resolver/crear BC + crear permiso + attach al rol Administrator.

---

## BR-HUB-APP-001 — Provisión OAuth atómica al registrar un HubApp

| Campo     | Valor                                                                               |
| --------- | ----------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                         |
| Severidad | `blocking`                                                                          |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-oauth-provisioning/proposal.md          |

### Enunciado

Registrar un `HubApp` ejecuta **cuatro escrituras en una única transacción Sequelize todo-o-nada**: el propio `HubApp`, más — a través del puerto cross-BC `IOAuthApplicationProvisioner` — un `OAuthApplication`, un `OAuthClient` (`AUTHORIZATION_CODE`) y el pivot `OAuthApplicationClient`. Cualquier fallo en alguna de las cuatro escrituras revierte la operación completa: no existen estados intermedios tipo "HubApp registrado sin identidad OAuth". El campo `applicationId` de `HubApp` es `NOT NULL`, lo que hace imposible persistir un `HubApp` sin su `OAuthApplication` vinculada.

Las validaciones previas (`redirectUri` absoluta y `APP_URL` presente) se ejecutan **antes de abrir la transacción**; si fallan, no se escribe ninguna fila.

### Diagrama de cascada

```
HubCreateAppHandler.main()
  │
  ▼ validateRedirectUri()  →  BadRequestException (sin abrir la TX)
  │ !APP_URL               →  InternalServerErrorException (sin abrir la TX)
  │
  ▼ sequelize.transaction(async (t) => {
      1. HubCreateAppService.main(payload, { tx: t })       → INSERT hub_app
      2. provisioner.provision(input, { tx: t })
           2a. OAuthCreateApplicationHandler   → INSERT o_auth_application
           2b. OAuthCreateClientHandler        → INSERT o_auth_client
           2c. OAuthCreateApplicationClientService → INSERT o_auth_application_client
    })
  │
  ▼ cualquier throw → rollback completo (0 filas comprometidas)
  │
  ▼ HubFindAppByIdService.main()   → SELECT post-commit con include application
```

### Casos exhaustivos

| # | `redirectUri` | `APP_URL` | Escrituras en DB | Resultado                                       |
| - | ------------- | --------- | ---------------- | ----------------------------------------------- |
| 1 | válida (http/https absoluta, sin `#`) | presente | las 4 en una TX | HubApp + OAuthApplication + OAuthClient + pivot creados; devuelve credential bundle |
| 2 | relativa o con fragmento | cualquiera | ninguna | `BadRequestException` antes de abrir la TX |
| 3 | válida | ausente | ninguna | `InternalServerErrorException` antes de abrir la TX |
| 4 | válida | presente | error en INSERT de `o_auth_application` (ej. código duplicado) | rollback; 0 filas de HubApp comprometidas |
| 5 | válida | presente | error en INSERT de `o_auth_client` o pivot | rollback; ni HubApp ni OAuthApplication comprometidos |

### Implementa

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:49` — `validateRedirectUri(payload.redirectUri)` antes de abrir la transacción.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:58-62` — guard de `APP_URL` antes de abrir la transacción; lanza `InternalServerErrorException` si ausente.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:75-99` — `this.sequelize.transaction(async (t) => { ... })` que une las cuatro escrituras; cualquier throw hace rollback automático.
- `backend/src/@app/hub/app/shared/functions/hub-validate-redirect-uri.function.ts:18-49` — validación de `redirectUri`: requerida, parseable como URL, esquema `http`/`https`, sin fragmento `#`.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:47-102` — orquesta las tres escrituras de `o-auth` (application → client → pivot) recibiendo la transacción vía `repositoryOptions.transaction`.

### Tests

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(a) persists HubApp and calls provisioner inside the same transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(b) rolls back when provisioner throws — HubApp NOT persisted after rollback'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(c) rejects a non-absolute redirectUri before opening the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(c) rejects a redirectUri with a fragment before opening the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(c) throws InternalServerErrorException when APP_URL is missing before opening the transaction'`
- `backend/src/@app/hub/app/shared/functions/hub-validate-redirect-uri.function.spec.ts:'accepts https://example.com/callback'` (y test.each de validCases)
- `backend/src/@app/hub/app/shared/functions/hub-validate-redirect-uri.function.spec.ts:'rejects /relative/path'` (y test.each de invalidCases)
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 / 7.2 — happy path: register a HubApp end-to-end > 7.1 — HubApp row exists in the DB'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 — rollback: mid-sequence failure leaves NO rows > NO HubApp row with ROLLBACK_APP_ID was committed (real rollback)'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 — rollback: mid-sequence failure leaves NO rows > NO OAuthApplication row with ROLLBACK_APPLICATION_ID was committed (real rollback)'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-005** — la `redirect_uri` que H1 persiste en `OAuthClient.redirect` es la misma que esta regla valida en `/authorize` (coincidencia exacta, anti open-redirect). H1 escribe el valor; BR-OAUTH-AUTHCODE-005 lo valida en runtime.
- **BR-OAUTH-HUBSESSION-002** — el mismo `redirect` persiste como base del `post_logout_redirect_uri` same-origin check en logout. H1 escribe el valor; BR-OAUTH-HUBSESSION-002 lo consume en runtime.
- **BR-HUB-APP-006** — complementaria: define que el create-app del HUB es la única ruta de provisión Y el delete-app la única de deprovisión (dueño bidireccional). Reemplaza a BR-HUB-APP-002.
- **BR-HUB-APP-003** — complementaria: define que el `secret` generado en esta transacción se expone una sola vez.
- **BR-HUB-APP-009** — regla sustituta; amplía la transacción de provisión a siete escrituras con guard de colisión de namespace e integración IAM.

### Derogación

Derogada el 2026-06-11 a partir del cambio archivado
`openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/`. Reemplazada por **BR-HUB-APP-009**.
Razón: el cambio `add-hub-per-app-access-permission` extiende la transacción de provisión de cuatro a siete escrituras (añadiendo `IamBoundedContext`, permiso dinámico y attach al rol Administrator) más un guard de colisión de namespace previo a las escrituras IAM. La semántica de atomicidad cambia, lo que constituye un cambio semántico que exige derogar + crear nueva per convención #7 del catálogo.

---

## BR-HUB-APP-002 — El create-app del HUB es el único dueño de la provisión OAuth de satélites

| Campo     | Valor                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                                |
| Severidad | `blocking`                                                                                                 |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-oauth-provisioning/proposal.md (derogada por BR-HUB-APP-006)  |

### Enunciado

El caso de uso `create-app` del bounded context `hub` — implementado por `HubCreateAppHandler` — es la **única ruta** que provisiona la identidad OAuth (`OAuthApplication` + `OAuthClient` `AUTHORIZATION_CODE` + pivot) de una aplicación satélite. Ningún otro handler, servicio, endpoint o script de la codebase crea `OAuthApplication` / `OAuthClient` destinados a satélites. El puerto cross-BC `IOAuthApplicationProvisioner` es zero-leak: se registra en `OAuthModule` y se exporta como token; `@app/hub` inyecta únicamente el token, sin importar ningún repositorio ni handler de `@app/o-auth` directamente.

Esta regla garantiza que no existe drift entre el registro visible en el HUB y la identidad OAuth real: si un `HubApp` existe, su `OAuthApplication` existe (por BR-HUB-APP-001), y viceversa, ningún `OAuthApplication/Client` satélite nace sin su `HubApp` correspondiente.

### Casos exhaustivos

| # | Acción                                                          | Resultado                                                     |
| - | --------------------------------------------------------------- | ------------------------------------------------------------- |
| 1 | Registro de un `HubApp` vía `HubCreateAppHandler.main()`        | Provisión completa: HubApp + OAuthApplication + OAuthClient + pivot |
| 2 | Llamada directa a `OAuthCreateApplicationHandler` desde `@app/hub` | No permitido: `@app/hub` NO importa handlers de `@app/o-auth`; la arquitectura hexagonal lo impide |
| 3 | Script externo inserta en `o_auth_application` para un satélite | No existe ruta oficial; cualquier inserción manual queda fuera del HUB y no tendrá `HubApp` vinculado |
| 4 | Update de un `HubApp` existente                                 | No reprovisiona OAuth; `applicationId` y `OAuthApplication` permanecen intactos |

### Implementa

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:38-41` — inyección exclusiva del port token `OAUTH_APPLICATION_PROVISIONER`; `@app/hub` no importa nada de `@app/o-auth` directamente.
- `backend/src/@bridges/o-auth/application/ports/o-auth-application-provisioner.token.ts` — token `OAUTH_APPLICATION_PROVISIONER`; la única interfaz que `@app/hub` puede ver de la provisión OAuth.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:33` — `OAuthApplicationProvisionerAdapter` registrado y exportado en `OAuthModule` (zero-leak); nunca en un módulo del HUB.

### Tests

- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'should call the three handlers in order (application → client → pivot)'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 / 7.2 — happy path: register a HubApp end-to-end > 7.1 — OAuthApplication row exists with the same code as the HubApp'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 / 7.2 — happy path: register a HubApp end-to-end > 7.1 — OAuthClient with AUTHORIZATION_CODE grant is linked via the pivot'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 / 7.2 — happy path: register a HubApp end-to-end > 7.1 — pivot row links OAuthApplication ↔ OAuthClient'`

### Reglas relacionadas

- **BR-HUB-APP-001** — define la atomicidad de la operación de provisión que esta regla reserva a un único punto de entrada.
- **BR-HUB-APP-003** — complementaria: el secret que se genera en esta única ruta se expone una sola vez.
- **BR-HUB-APP-006** — regla sustituta; amplía el alcance a las dos direcciones (provisión Y deprovisión).

### Derogación

Derogada el 2026-06-11 a partir del cambio archivado
`openspec/changes/archive/2026-06-11-add-hub-app-deprovisioning/`. Reemplazada por **BR-HUB-APP-006**.
Razón: el enunciado original solo cubría la provisión (create-app). El cambio `add-hub-app-deprovisioning`
extiende el invariante de dueño único a las dos direcciones (provisión Y deprovisión), lo que constituye
un cambio semántico que exige derogar + crear nueva per convención #7 del catálogo.

---

## BR-HUB-APP-003 — El secret de OAuthApplication se genera en backend y se expone una sola vez

| Campo     | Valor                                                                               |
| --------- | ----------------------------------------------------------------------------------- |
| Estado    | `active`                                                                            |
| Severidad | `blocking`                                                                          |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-oauth-provisioning/proposal.md          |

### Enunciado

`OAuthApplication.secret` se autogenera en el backend durante la provisión (`generateApplicationSecret()`: 32 bytes aleatorios codificados como 64 caracteres hex) y se incluye **una sola vez** en el `credential bundle` de la respuesta de creación del `HubApp` (`{ hubServerUrl, code, secret, redirectUri }`). El frontend lo muestra en un diálogo de muestra-única con un bloque `.env` listo para copiar. Ningún camino de lectura del HUB (`hubFindAppById`, `hubFindApp`, `hubGetApps`, `hubPaginateApps`) selecciona ni devuelve el `secret` de `OAuthApplication`; la mutación GraphQL de creación es la única que incluye el sub-campo `credentials { secret }`.

El invariante se sostiene sobre **tres capas independientes**, no sobre una sola:

1. **Saneado del eager-load** — los cuatro handlers de lectura pasan `queryStatement` y `constraint` por `hubSanitizeEagerLoads()`, que elimina `relations` (Aurora Query DSL) e `include` (forma legacy Sequelize). Un cliente no puede forzar la carga de `OAuthApplication` desde ninguna lectura del HUB.
2. **Enmascarado por tipo** — el campo es `type: 'password'` en `OAuthApplicationFieldSchema`, y `@Format(HubAppFieldSchema)` recorre la relación `application`; aunque la fila llegase cargada, el `secret` sale como `undefined`. Esta capa es la que hace que un fallo de la capa 1 no sea una fuga.
3. **Selección del documento** — el fragmento GraphQL compartido del frontend (`HubAppFields`, del que dependen las cuatro lecturas) no selecciona `secret`.

**Corolario operativo:** como el `secret` se persiste bcrypt-hasheado (BR-OAUTH-APPLICATION-001), perder el bundle de creación es irreversible. Si la mutación de creación deja de seleccionar `credentials`, la app satélite queda registrada y sin posibilidad de autenticarse nunca, y sin ningún error visible.

### Casos exhaustivos

| # | Operación                                                        | `secret` devuelto                                         |
| - | ---------------------------------------------------------------- | --------------------------------------------------------- |
| 1 | `mutation HubCreateApp` (primera y única vez)                     | Presente en `credentials.secret` del response             |
| 2 | `query HubFindAppById` / `HubFindApp` / `HubGetApps` / `HubPaginateApps` | `secret` no seleccionado; `credentials` es `null`   |
| 3 | `mutation HubUpdateAppById` / `HubUpdateApps`                    | `secret` no devuelto; `credentials` no en el campo `fields` |
| 4 | Segunda llamada a `HubCreateApp` con el mismo código             | Falla por BR-HUB-APP-009 (unicidad de código en OAuthApplication; sucesora de BR-HUB-APP-001, derogada) antes de generar un segundo secret |
| 5 | Lectura con `relations: { application: true }` en `query` o `constraint` | `hubSanitizeEagerLoads()` elimina la clave; la relación no se carga (capa 1) |
| 6 | Lectura con `include` legacy en `query` o `constraint`           | Misma eliminación; defensa en profundidad frente a callers antiguos (capa 1) |
| 7 | La relación `application` llega cargada por cualquier otra vía   | `@Format` la recorre y enmascara `secret` a `undefined` por `type: 'password'` (capa 2) |

### Implementa

Generación y entrega única:

- `backend/src/@app/o-auth/shared/functions/o-auth-generate-application-secret.function.ts:18-20` — `generateApplicationSecret()`: `randomBytes(32).toString('hex')` — 64 caracteres hex, criptográficamente seguros.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:84` — invocación de `generateApplicationSecret()` dentro del adapter; el secret forma parte del bundle devuelto al handler.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:223-232` — construcción del `credentials` en el objeto plano de respuesta; `credentialBundle` tiene el secret solo en el camino create.
- `frontend/src/app/domains/admin/apps/hub/app/data-access/app.graphql.ts:113-118` — `createMutation` incluye `credentials { hubServerUrl code secret redirectUri }`; ninguna otra query o mutación del archivo lo hace. La selección va envuelta en `# #region customizations` con nota de no-eliminar: una regeneración la borró entre el 2026-07-25 y el 2026-07-31, dejando el secret irrecuperable en toda alta de ese periodo.
- `frontend/src/app/domains/admin/apps/hub/app/features/app-list.component.ts:279-289` — `lastCredentials` signal + `envBlock()` que construye el bloque `.env`; solo se establece tras el create (líneas 380-381).

Capa 1 — saneado del eager-load en las cuatro lecturas:

- `backend/src/@app/hub/app/shared/functions/hub-sanitize-eager-loads.function.ts:16-27` — `hubSanitizeEagerLoads()`: copia el statement y elimina `include` y `relations`; preserva `where` / `order` / `limit` / `offset`.
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:63-64` — aplicado a `queryStatement` y `constraint`.
- `backend/src/@app/hub/app/application/find/hub-find-app.handler.ts:28-29` — ídem.
- `backend/src/@app/hub/app/application/find/hub-find-app-by-id.handler.ts:24` — aplicado a `constraint` (esta lectura no recibe `queryStatement`).
- `backend/src/@app/hub/app/application/paginate/hub-paginate-apps.handler.ts:29-30` — ídem.

Capa 2 — enmascarado por tipo:

- `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts:34-38` — `{ name: 'secret', type: 'password' }`: bcrypt al escribir, `undefined` al leer.
- `backend/src/@app/hub/app/domain/hub-app.field-schema.ts:70-73` — la relación `application` apunta a `OAuthApplicationFieldSchema`, que es lo que hace que `@Format` recorra y enmascare el campo aunque la fila llegue cargada.

Capa 3 — selección del documento:

- `frontend/src/app/domains/admin/apps/hub/app/data-access/app.graphql.ts:36-42` — el fragmento `HubAppFields` selecciona `application { id rowId code name isMaster }`, sin `secret`. Lo llevó hasta el 2026-07-26 (`de26923e`).

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-generate-application-secret.function.spec.ts:'should return exactly 64 characters (32 bytes hex-encoded)'`
- `backend/src/@app/o-auth/shared/functions/o-auth-generate-application-secret.function.spec.ts:'should return only hex characters (0-9, a-f)'`
- `backend/src/@app/o-auth/shared/functions/o-auth-generate-application-secret.function.spec.ts:'should return different secrets on successive calls (non-deterministic without seed)'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'should call OAuthCreateApplicationHandler with the generated secret and correct payload'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'should return the bundle with applicationId, code, secret, and redirectUri'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(d) returns the HubApp with one-time credentials bundle'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(d) credentials bundle survives JSON serialization (guard against @Format stripping)'`
- `backend/test/acceptance/hub/hub-app-provisioning.e2e-spec.ts:'7.1 — response carries a one-time credential bundle that survives @Format serialization'`

Capa 1 (saneado del eager-load):

- `backend/src/@app/hub/app/shared/functions/hub-sanitize-eager-loads.function.spec.ts:'strips BOTH \`include\` and \`relations\` simultaneously'`
- `backend/src/@app/hub/app/shared/functions/hub-sanitize-eager-loads.function.spec.ts:'preserves \`where\` / \`limit\` / \`offset\` untouched'`
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'(sec-4) strips DSL \`relations\` from constraint before calling the service'`
- `backend/src/@app/hub/app/application/find/hub-find-app.handler.spec.ts:'(sec-3) strips DSL \`relations\` from constraint before calling the service'`
- `backend/src/@app/hub/app/application/find/hub-find-app-by-id.handler.spec.ts:'(sec-2) strips DSL \`relations\` from constraint before calling the service'`
- `backend/src/@app/hub/app/application/paginate/hub-paginate-apps.handler.spec.ts:'(sec-3) strips DSL \`relations\` from constraint before calling the service'`

### Asunciones a verificar

- **[ASUNCIÓN]** Ningún test cubre la capa 3: no existe guarda automática de que `createMutation` siga seleccionando `credentials`, ni de que el fragmento `HubAppFields` siga sin seleccionar `secret`. Ambas son afirmaciones sobre un documento GraphQL del frontend, y las dos han fallado ya una vez (`50e71d81` quitó `credentials`; el fragmento llevó `secret` hasta `de26923e`). Mientras no haya test, la capa 3 depende de la revisión humana en cada regeneración; la capa 2 es la que impide que ese fallo sea una fuga.

### Reglas relacionadas

- **BR-HUB-APP-009** — la generación del secret ocurre dentro de la transacción atómica de provisión (sucesora de BR-HUB-APP-001, derogada).
- **BR-HUB-APP-006** — el secret solo se genera porque esta regla asegura que hay una única ruta de provisión (y deprovisión). Reemplaza a BR-HUB-APP-002.
- **BR-OAUTH-APPLICATION-001** — complementaria y la que da el carácter irreversible a esta regla: el `secret` se persiste bcrypt-hasheado, así que lo que no se entregue en el bundle de creación no se puede recuperar después.
- **BR-HUB-APP-016** — el mismo `hubSanitizeEagerLoads()` de la capa 1 se aplica en `hubGetApps`, el endpoint que esa regla filtra por permiso.
- **BR-OAUTH-ACCESSTOKEN-002** — el `masked-property-query-guard` (2026-09-03) añade una TERCERA
  capa runtime, independiente de las capas 1 y 2 ya descritas arriba: rechaza con 403 cualquier
  referencia a `OAuthApplication.secret` desde `where`, `order` o `aggregation`, en cualquier
  operación del repositorio, no solo en los cuatro handlers de `hub/app`. No sustituye a
  `hubSanitizeEagerLoads()` (capa 1): esa capa elimina el CONSTRUCTO completo (`relations`/
  `include`) antes de que la fila se cargue; el guard rechaza una REFERENCIA a la propiedad
  enmascarada, sin importar si la relación llegó cargada por otra vía. `OAuthApplication` se
  mantiene (`mantiene`, no derogada): ningún caso de esta tabla cambia de resultado, porque la
  afirmación "solo se compara, nunca se devuelve legible" pasa de ser cierta-por-las-capas-1-y-2 a
  ser además exigible por el guard.

---

## BR-HUB-APP-004 — El launchpad y los endpoints de preferencias requieren `hub.launchpad.access`

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                        |
| Severidad | `blocking`                                                                                         |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-app-favorites/proposal.md                             |

### Enunciado

Los endpoints de lectura del launchpad (`hubGetApps`) y los endpoints de preferencias de usuario (`toggle-favorite`, `save-my-launchpad-layout`, `my-preferences`) están protegidos por el permiso `hub.launchpad.access`. Cualquier cuenta autenticada a la que se le asigne este permiso puede usar el launchpad; no se requieren permisos administrativos `hub.app.*`. Las operaciones administrativas de `hub/app` (create, update, delete) y el CRUD generado del pivot `hub/app-account` mantienen sus permisos `hub.app.*` / `hub.app-account.*` sin cambios.

### Diagrama de cascada

```
Request → @Auth('hub.launchpad.access')
  │
  ├─ hubGetApps                → hub-get-apps.resolver.ts / hub-get-apps.controller.ts
  ├─ toggle-favorite           → hub-toggle-favorite-app.resolver.ts / .controller.ts
  ├─ save-my-launchpad-layout  → hub-save-my-launchpad-layout-app.resolver.ts / .controller.ts
  └─ my-preferences            → hub-my-preferences-app.resolver.ts / .controller.ts

Request → @Auth('hub.app.create/update/delete')
  └─ CRUD admin hub/app → inalterado

Request → @Auth('hub.app-account.*')
  └─ CRUD pivot hub/app-account → inalterado
```

### Casos exhaustivos

| # | Rol / permisos del llamante | Endpoint                  | Resultado                                            |
| - | --------------------------- | ------------------------- | ---------------------------------------------------- |
| 1 | Cuenta con `hub.launchpad.access` | `hubGetApps` / `toggle-favorite` / `save-my-launchpad-layout` / `my-preferences` | Autorizado; retorna datos |
| 2 | Cuenta sin `hub.launchpad.access` ni `hub.app.*` | `hubGetApps` | 403 — no tiene el permiso de launchpad |
| 3 | Cuenta con `hub.launchpad.access` pero sin `hub.app.create` | `HubCreateApp` mutation | 403 — el CRUD admin sigue protegido |
| 4 | Cuenta con `hub.app.create` pero sin `hub.launchpad.access` | `hubGetApps` | 403 — el permiso admin no cubre el launchpad |
| 5 | Administrador con todos los permisos | Cualquier endpoint        | Autorizado en todos los casos                        |

### Implementa

- `backend/src/@api/hub/app/resolvers/hub-get-apps.resolver.ts:15` — `@Auth('hub.launchpad.access')` — protege la lectura del launchpad.
- `backend/src/@api/hub/app/resolvers/hub-toggle-favorite-app.resolver.ts:19` — `@Auth('hub.launchpad.access')`.
- `backend/src/@api/hub/app/resolvers/hub-save-my-launchpad-layout-app.resolver.ts:18` — `@Auth('hub.launchpad.access')`.
- `backend/src/@api/hub/app/resolvers/hub-my-preferences-app.resolver.ts:19` — `@Auth('hub.launchpad.access')`.
- `backend/src/@app/hub/hub.seed.ts:109-113` — seed del permiso `hub.launchpad.access` (id `c3a8f2d1-4e7b-4a0c-9b6e-8d5f2e1a3c7b`).
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:22-28` — `sanitizeIncludes()` — strips `include` del QueryStatement para impedir eager-load de `OAuthApplication.secret` (mitigación de seguridad asociada al mismo endpoint).

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-001** — los endpoints de preferencias son seguros precisamente porque combinan `hub.launchpad.access` con `@CurrentAccount()` (sin posibilidad de acceder a otra cuenta).
- **BR-HUB-APP-009**, **BR-HUB-APP-006**, **BR-HUB-APP-003** — complementarias: definen la operación de registro/provisión OAuth que sigue protegida por sus propios permisos admin. (BR-HUB-APP-009 es la sucesora de BR-HUB-APP-001, derogada).
- **BR-HUB-APP-011** — define el filtro de visibilidad server-side que se aplica DESPUÉS de que esta regla autorice el acceso al endpoint.

### Derogación

Derogada el 2026-12-01 por **BR-HUB-APP-019** (tarea T-457).
Razón: el enunciado afirmaba que el CRUD generado del pivot `hub/app-account` seguía protegido por `hub.app-account.*`. Ese CRUD se retiró: no filtraba por cuenta y permitía leer o escribir las preferencias de otra cuenta. El pivot ya no expone ningún transporte genérico y la regla sucesora lo declara.

---

## BR-HUB-APP-005 — El input de `reorder-apps` está acotado: máx 200 entradas, sin duplicados, UUIDs válidos

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                        |
| Severidad | `blocking`                                                                                         |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-app-favorites/proposal.md                             |

### Enunciado

El array `appIds` recibido por `reorder-apps` debe cumplir tres invariantes antes de que se ejecute cualquier escritura en base de datos: (1) longitud máxima de 200 entradas (el `sort` se persiste como `smallint` y el número de apps registradas en el HUB tiene un techo práctico que no justifica arrays mayores), (2) no puede contener `appId`s duplicados (dos entradas para la misma app producirían dos escrituras sobre la misma fila con resultados no deterministas), y (3) todas las entradas deben ser UUIDs válidos (el campo `appId` es `uuid` en PostgreSQL; un valor malformado causaría un error de base de datos o corrompería el `sort`). Si cualquiera de las tres condiciones no se cumple, el handler lanza `BadRequestException` antes de abrir ninguna conexión a la base de datos.

### Casos exhaustivos

| # | `appIds` recibido                              | Condición violada | Resultado                                      |
| - | ---------------------------------------------- | ----------------- | ---------------------------------------------- |
| 1 | `[]` (lista vacía)                             | Ninguna           | Éxito; no se ejecuta ningún upsert             |
| 2 | Lista de 1–200 UUIDs únicos válidos            | Ninguna           | Éxito; upsert para cada par (`appId`, `accountId`) |
| 3 | Lista de 201 o más UUIDs                       | Longitud > 200    | `BadRequestException` antes de cualquier escritura |
| 4 | Lista con dos o más `appId`s iguales           | Duplicados        | `BadRequestException` antes de cualquier escritura |
| 5 | Lista con una entrada que no es UUID           | Formato UUID      | `BadRequestException` antes de cualquier escritura |
| 6 | Lista de exactamente 200 UUIDs únicos válidos  | Ninguna (en el límite) | Éxito                                     |

### Implementa

- (histórico, archivo eliminado) `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.ts:102-133` — guards equivalentes del handler sucesor: cap de 256 ítems (`MAX_LAUNCHPAD_ENTRIES`), guard de UUID, guard de duplicados, guard de rango SMALLINT.

### Tests

- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.spec.ts:'DoS guard: rejects when item count exceeds the cap'`
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.spec.ts:'rejects an item with a non-UUID appId'`
- `backend/src/@app/hub/app/application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.spec.ts:'rejects duplicate appIds in a single request'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-002** — los guards se ejecutaban antes del loop de upsert que esta regla describe; son una precondición de su idempotencia segura.
- **BR-HUB-APP-ACCOUNT-001** — los guards protegen la integridad sin depender del `accountId` del cliente (el `accountId` sigue siendo `currentAccount.id`).

### Derogación

Derogada el 2026-06-25 a partir del cambio archivado
`openspec/changes/archive/2026-06-25-add-hub-launchpad-personalization/`.
Razón: la mutación `reorder-apps` fue eliminada y reemplazada por `save-my-launchpad-layout`. El handler, el resolver y el controller de `reorder-apps` fueron borrados del repositorio. Los invariantes de esta regla (cap de ítems, sin duplicados, UUIDs válidos) se mantienen en el handler sucesor con un cap de 256 ítems (`MAX_LAUNCHPAD_ENTRIES`) y guards equivalentes para UUID y duplicados.

---

## BR-HUB-APP-006 — Dueño único bidireccional de la identidad OAuth de satélites

| Campo     | Valor                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                    |
| Severidad | `blocking`                                                                                                  |
| Origen    | openspec/changes/archive/2026-06-11-add-hub-app-deprovisioning/proposal.md                                 |

### Enunciado

El caso de uso `create-app` del bounded context `hub` es la **única ruta** que provisiona la identidad OAuth (`OAuthApplication` + `OAuthClient` `AUTHORIZATION_CODE` + pivot) de una aplicación satélite, y el caso de uso `delete-app` es la **única ruta** que la deprovisiona. Ningún otro handler, servicio, endpoint o script crea NI borra físicamente `OAuthApplication`/`OAuthClient` destinados a satélites. El puerto cross-BC `IOAuthApplicationProvisioner` es zero-leak en ambas direcciones: `@app/hub` inyecta únicamente el token del puerto, sin importar ningún repositorio ni handler de `@app/o-auth` directamente. Esta garantía bidireccional asegura que no exista drift entre el catálogo visible del HUB y las identidades OAuth reales: toda `OAuthApplication` satélite nace de un registro HUB y muere de un borrado HUB.

### Casos exhaustivos

| # | Acción                                                              | Resultado                                                                                |
| - | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1 | Registro de un `HubApp` vía `HubCreateAppHandler.main()`            | Provisión completa: `HubApp` + `OAuthApplication` + `OAuthClient` + pivot                |
| 2 | Borrado de un `HubApp` vía `HubDeleteAppByIdHandler.main()`         | Deprovisión completa: `OAuthApplication` + `OAuthClient` + pivot hard-deleted; refresh tokens revocados |
| 3 | Llamada directa a `OAuthCreateApplicationHandler` desde `@app/hub`  | No permitido: `@app/hub` NO importa handlers de `@app/o-auth`; la arquitectura hexagonal lo impide |
| 4 | Script externo borra en `o_auth_application` para un satélite       | No existe ruta oficial; cualquier borrado manual queda fuera del HUB y deja el `HubApp` huérfano |
| 5 | Update de un `HubApp` existente                                     | No reprovisiona ni deprovisiona OAuth; `applicationId` y `OAuthApplication` permanecen intactos |
| 6 | Borrado físico de `OAuthApplication` por otra vía dentro del sistema | No existe ruta: el adapter es el único propietario de la orquestación de borrado de satélites |

### Implementa

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:38-41` — inyección exclusiva del port token `OAUTH_APPLICATION_PROVISIONER` para provisión; `@app/hub` no importa nada de `@app/o-auth` directamente.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:47-49` — inyección exclusiva del port token `OAUTH_APPLICATION_PROVISIONER` para deprovisión; mismo patrón zero-leak.
- `backend/src/@bridges/o-auth/application/ports/o-auth-application-provisioner.token.ts` — token `OAUTH_APPLICATION_PROVISIONER`; la única interfaz que `@app/hub` puede ver de la provisión/deprovisión OAuth.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:47` — `OAuthApplicationProvisionerAdapter` registrado y exportado en `OAuthModule` (zero-leak); expone tanto `provision()` como `deprovision()`.

### Tests

- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'should call the three handlers in order (application → client → pivot)'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > (d3) hard-deletes application with force:true and threaded transaction'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 / 7.2 — happy path: register a HubApp end-to-end > 7.1 — OAuthApplication row exists with the same code as the HubApp'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (b) OAuthApplication is physically gone'`

### Reglas relacionadas

- **BR-HUB-APP-002** — derogada por esta regla; cubría solo la provisión.
- **BR-HUB-APP-009** — define la atomicidad de la transacción de provisión (7 escrituras) reservada por esta regla; sucesora de BR-HUB-APP-001 (derogada).
- **BR-HUB-APP-010** — define la atomicidad de la transacción de deprovisión ampliada reservada por esta regla; sucesora de BR-HUB-APP-007 (derogada).

---

## BR-HUB-APP-007 — Deprovisión OAuth atómica al borrar un HubApp

| Campo      | Valor                                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                                 |
| Severidad  | `blocking`                                                                                                  |
| Origen     | openspec/changes/archive/2026-06-11-add-hub-app-deprovisioning/proposal.md                                 |
| Trigger en | hub/app                                                                                                     |
| Efecto en  | o-auth/application, o-auth/client, o-auth/application-client, o-auth/refresh-token                        |

### Enunciado

El borrado de un `HubApp` ejecuta en una **única transacción Sequelize todo-o-nada**: el borrado del `HubApp`, más — a través del puerto cross-BC `IOAuthApplicationProvisioner.deprovision()` — el HARD delete de su `OAuthApplication`, sus `OAuthClient`(s), las filas pivot `OAuthApplicationClient`, y la revocación (hard delete) de todos los refresh tokens cuyos access tokens pertenezcan a esos clients. Cualquier fallo en cualquier escritura revierte la operación completa: no existen estados intermedios tipo "HubApp borrado con identidad OAuth huérfana". Los access tokens **no** se borran: son de corta duración y los purga `TokenRetentionService` en su cron diario. Los clients **compartidos** (referenciados por otras `OAuthApplication` vía pivot) no se borran; solo se elimina el enlace pivot; sus tokens tampoco se tocan.

### Diagrama de cascada

```
HubDeleteAppByIdHandler.main(id)
  │
  ▼ findByIdService.main(id)  →  NotFoundException si no existe (sin abrir TX)
  │
  ▼ sequelize.transaction(async (t) => {
      1. provisioner.deprovision(app.applicationId, { transaction: t })
           1a. pivotRepo.get({ where: { applicationId } })          → resolve clientIds
           1b. filterOwnedClients(allClientIds, applicationId)      → exclude shared clients
           1c. accessTokenRepo.get({ where: { clientId: IN ownedClientIds } }) → resolve accessTokenIds
           1d. refreshTokenRepo.destroy({ where: { accessTokenId: IN accessTokenIds }, force:true, tx })
           1e. pivotRepo.destroy({ where: { applicationId }, force:true, tx })
           1f. clientRepo.destroy({ where: { id: IN ownedClientIds }, force:true, tx })
           1g. applicationRepo.destroy({ where: { id: applicationId }, force:true, tx })
      2. deleteByIdService.main(id, constraint, { transaction: t }) → DELETE/soft hub_app
    })
  │
  ▼ cualquier throw → rollback completo (0 filas modificadas)
  │
  ▼ retorna el app pre-fetched (ya no existe en DB)
```

### Casos exhaustivos

| # | Situación                                                               | Resultado                                                                                            |
| - | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1 | `HubApp` con un `OAuthClient` y refresh tokens propios                  | TX confirma: `HubApp` borrado, `OAuthApplication` + `OAuthClient` + pivot + refresh tokens eliminados físicamente; access tokens intactos |
| 2 | `HubApp` con un `OAuthClient` sin tokens emitidos                       | TX confirma: `HubApp` + `OAuthApplication` + `OAuthClient` + pivot borrados; pasos de tokens son no-op sin error |
| 3 | `HubApp` cuyo `OAuthApplication` no tiene `OAuthClient`                 | TX confirma: `HubApp` + `OAuthApplication` borrados; pasos de client/pivot/token son no-op sin error |
| 4 | `HubApp` con un `OAuthClient` compartido con otra `OAuthApplication`    | TX confirma: `HubApp` + `OAuthApplication` borrados; pivot eliminado; client compartido y sus tokens NO borrados (blast-radius guard) |
| 5 | Cualquier write dentro de la TX lanza excepción                         | Rollback completo: `HubApp`, `OAuthApplication`, `OAuthClient`, pivot y refresh tokens permanecen intactos |
| 6 | `HubApp` no encontrado (id inexistente)                                 | `NotFoundException` antes de abrir la TX; 0 filas afectadas                                         |
| 7 | Access tokens del cliente aún vigentes al momento del borrado           | Access tokens preservados; expiran solos; `TokenRetentionService` los purga en su cron               |

### Implementa

- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:56-60` — lectura previa del app antes de abrir la TX; lanza `NotFoundException` si no existe.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:69-87` — `this.sequelize.transaction(async (t) => { ... })` que une deprovisión + borrado del `HubApp`; cualquier throw hace rollback automático.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:80-83` — llamada a `this.provisioner.deprovision(app.applicationId, txMeta.repositoryOptions)` — primera escritura dentro de la TX.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:86` — `this.deleteByIdService.main(id, constraint, txMeta)` — segunda escritura dentro de la TX.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:150-209` — `deprovision()`: resolución de IDs pre-delete, blast-radius guard (`filterOwnedClients`), hard-delete en orden refresh tokens → pivot → client(s) → application, todo en la TX del caller.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:221-238` — `filterOwnedClients()`: excluye de borrado los clients referenciados por otras `OAuthApplication`.

### Tests

- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'(a) reads the app, calls deprovision then deleteByIdService inside ONE transaction'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'(b) rejects when deprovision throws, and deleteByIdService is NOT called'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'(c) throws NotFoundException BEFORE opening the transaction when the app is missing'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > (c) hard-deletes refresh tokens with force:true and the SAME transaction from options'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > (d1) hard-deletes pivot with force:true and threaded transaction'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > (d2) hard-deletes client(s) with force:true and threaded transaction'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > (d3) hard-deletes application with force:true and threaded transaction'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > (e) does NOT call access-token destroy at any point'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > (f1) no-ops cleanly when there are no clients (empty pivot)'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > (f2) no-ops refresh-token delete when clients exist but no access tokens'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > shared-client blast radius guard > shared client is NOT destroyed; exclusively-owned client IS destroyed'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > shared-client blast radius guard > shared client tokens are NOT collected (accessToken.get excludes shared clientId)'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'deprovision() > shared-client blast radius guard > pivot rows for this application are still deleted (the link dies; shared client survives)'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (a) HubApp is gone after delete'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (b) OAuthApplication is physically gone'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (c) refresh tokens are revoked (physically gone)'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (d) ACCESS tokens still present (not deleted)'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1b — rollback: mid-cascade failure leaves ALL rows intact > 5.1b hub_app row still exists (transaction rolled back)'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1b — rollback: mid-cascade failure leaves ALL rows intact > 5.1b refresh token still exists (transaction rolled back)'`

### Reglas relacionadas

- **BR-HUB-APP-006** — reserva este handler como único dueño de la deprovisión; esta regla describe cómo se implementa esa deprovisión.
- **BR-HUB-APP-001** — regla espejo para la provisión (también derogada por BR-HUB-APP-009); comparten el patrón transaccional y el puerto cross-BC.
- **BR-HUB-APP-008** — describe la asimetría de borrado (HubApp historial vs OAuth hard-delete) y el `applicationId` colgante consecuencia de esta deprovisión.
- **BR-OAUTH-AUTHCODE-005** — el `redirect_uri` validado por esta regla en runtime desaparece al borrar el `OAuthClient` en la deprovisión.
- **BR-OAUTH-HUBSESSION-002** — ídem; el `redirect` base del same-origin check en logout desaparece con el borrado del `OAuthClient`.
- **BR-HUB-APP-010** — regla sustituta; amplía la transacción de deprovisión con la eliminación del permiso dinámico y del `IamBoundedContext` por-app.

### Derogación

Derogada el 2026-06-11 a partir del cambio archivado
`openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/`. Reemplazada por **BR-HUB-APP-010**.
Razón: el cambio `add-hub-per-app-access-permission` extiende la transacción de deprovisión añadiendo la eliminación del permiso dinámico `<code>.access` y sus filas `permission_role` (pivot primero) y la eliminación de la fila `IamBoundedContext` por-app. La semántica de atomicidad cambia, lo que exige derogar + crear nueva per convención #7 del catálogo.

---

## BR-HUB-APP-008 — Asimetría deliberada del borrado: historial HubApp vs credenciales OAuth hard-deleted

| Campo     | Valor                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                    |
| Severidad | `informational`                                                                                             |
| Origen    | openspec/changes/archive/2026-06-11-add-hub-app-deprovisioning/proposal.md                                 |

### Enunciado

Cuando se borra un `HubApp`, sus credenciales OAuth desaparecen de forma física e irreversible (HARD delete, `force: true`), liberando el `code` único para re-registro. El `HubApp` sigue el camino de borrado propio del módulo generado (columna `deletedAt`; historial del catálogo). Como resultado, un `HubApp` archivado conserva su `applicationId` apuntando a un `OAuthApplication` físicamente borrado. Dado que el enlace es `avoidConstraint: true` (sin FK física), este estado no provoca ningún error de base de datos; las lecturas que incluyan la asociación `application` devuelven `null` para filas históricas. Esta asimetría es **deliberada**: las credenciales de seguridad desaparecen completamente para eliminar el vector de renovación y liberar el namespace `code`, mientras que el registro del catálogo queda como memoria operacional. Nota de realidad: los modelos generados por catalyst no son Sequelize-`paranoid` en runtime, por lo que el borrado del `HubApp` es hoy físicamente un hard delete también; la asimetría documentada es entre la semántica del catálogo (el `HubApp` es historial) y las credenciales OAuth (se borran sin traza), no una afirmación de que la fila `hub_app` persiste como soft-delete.

### Casos exhaustivos

| # | Situación                                                              | Resultado                                                                                              |
| - | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1 | Borrado de un `HubApp` activo                                          | `OAuthApplication` + `OAuthClient` + pivot hard-deleted (`force: true`); `HubApp` borrado por su ruta generada |
| 2 | Nuevo `HubApp` registrado con el mismo `code` tras el borrado          | Registro exitoso: el hard-delete liberó el `code` del unique index de `o_auth_application`             |
| 3 | Lectura de un `HubApp` borrado con `include: application`              | El `HubApp` se devuelve con `application: null`; sin error de FK porque `avoidConstraint: true`        |
| 4 | Borrado de `OAuthApplication` vía soft delete (hipotético)             | No aplica: la deprovisión usa `force: true` deliberadamente; el `code` quedaría ocupado indefinidamente si fuera soft delete |
| 5 | Intento de re-registro del mismo `code` sin borrar antes el `HubApp`   | Falla por unicidad del `code` en `o_auth_application` (per BR-HUB-APP-009 caso 7 / BR-HUB-APP-001 derogada)                     |

### Implementa

- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:204-209` — `applicationRepo.repository.destroy({ where: { id: applicationId }, force: true, transaction })` — hard delete explícito de la `OAuthApplication`.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:196-202` — `clientRepo.repository.destroy({ where: { id: IN ownedClientIds }, force: true, transaction })` — hard delete de client(s).
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (e) freed code can be re-registered (same code, new IDs)'` — verifica que el `code` queda libre para re-registro.

### Tests

- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (e) freed code can be re-registered (same code, new IDs)'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (b) OAuthApplication is physically gone'`
- `backend/test/acceptance/hub/hub-app-deprovisioning.e2e-spec.ts:'5.1a — happy path: provision → seed tokens → delete → verify deprovision > (b) OAuthClient(s) are physically gone'`

### Reglas relacionadas

- **BR-HUB-APP-010** — describe la transacción atómica que produce esta asimetría (sucesora de BR-HUB-APP-007, derogada).
- **BR-HUB-APP-006** — el hard-delete de `OAuthApplication` solo puede ocurrir vía el delete-app del HUB (dueño único bidireccional).

---

## BR-HUB-APP-009 — Provisión atómica de siete escrituras al registrar un HubApp (con guard de colisión)

| Campo     | Valor                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                                         |
| Severidad | `blocking`                                                                                                          |
| Origen    | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/proposal.md                                  |

### Enunciado

Registrar un `HubApp` ejecuta **siete escrituras en una única transacción Sequelize todo-o-nada**: el propio `HubApp`, más — a través del puerto cross-BC `IOAuthApplicationProvisioner` — un `OAuthApplication`, un `OAuthClient` (`AUTHORIZATION_CODE`) y el pivot `OAuthApplicationClient`; y, a través de los puertos cross-BC IAM, la creación de un `IamBoundedContext` por-app (`name = code`), la creación del permiso dinámico `<code>.access` ligado a ese BC, y el attach de ese permiso al rol Administrator (`BOOTSTRAP_ADMIN_ROLE_ID`). Antes de las escrituras IAM, la transacción ejecuta un **guard de colisión de namespace**: dos lecturas COMMITTED (vía `findIdByName`) que abortan la TX con `ConflictException` si el `code` o `<code>.access` ya existen como nombre de BC o permiso en IAM. El attach al Administrator es best-effort-idempotente: si el rol no existe, no lanza error. Las validaciones previas (`redirectUri` absoluta y `APP_URL` presente, charset `^[a-z0-9-]+$`) se ejecutan **antes de abrir la transacción**. Cualquier fallo en alguna de las siete escrituras o en el guard revierte la operación completa.

### Diagrama de cascada

```
HubCreateAppHandler.main()
  │
  ▼ charset guard: /^[a-z0-9-]+$/.test(code)     → BadRequestException (sin TX)
  │ validateRedirectUri(payload.redirectUri)        → BadRequestException (sin TX)
  │ !APP_URL                                        → InternalServerErrorException (sin TX)
  │
  ▼ sequelize.transaction(async (t) => {
      1. HubCreateAppService.main(payload, { tx: t })        → INSERT hub_app
      2. provisioner.provision(input, { tx: t })
           2a. OAuthCreateApplicationHandler                 → INSERT o_auth_application
           2b. OAuthCreateClientHandler                      → INSERT o_auth_client
           2c. OAuthCreateApplicationClientService           → INSERT o_auth_application_client
      Guard-BC:  boundedContextWriter.findIdByName(code)     → ConflictException si existe
      Guard-Perm: permissionWriter.findIdByName(code.access) → ConflictException si existe
      5. boundedContextWriter.createForApp({ name=code })    → INSERT iam_bounded_context
      6. permissionWriter.createForBoundedContext(...)       → INSERT iam_permission
      7. permissionWriter.attachToRole(permId, adminRoleId)  → INSERT iam_permission_role (no-op si rol ausente)
    })
  │
  ▼ cualquier throw → rollback completo (0 filas comprometidas)
  │
  ▼ HubFindAppByIdService.main()   → SELECT post-commit con include application
```

### Casos exhaustivos

| # | `code` charset | `redirectUri` | `APP_URL` | Guard BC | Guard Perm | Resultado |
| - | -------------- | ------------- | --------- | -------- | ---------- | --------- |
| 1 | válido (`^[a-z0-9-]+$`) | válida | presente | libre | libre | TX confirma: 7 escrituras; devuelve credential bundle |
| 2 | inválido (mayúsculas, espacio, etc.) | cualquiera | cualquiera | — | — | `BadRequestException` antes de abrir TX; 0 filas |
| 3 | válido | relativa o con fragmento | cualquiera | — | — | `BadRequestException` antes de abrir TX; 0 filas |
| 4 | válido | válida | ausente | — | — | `InternalServerErrorException` antes de abrir TX; 0 filas |
| 5 | válido | válida | presente | tomado (ej. `hub`) | — | `ConflictException` dentro de TX; rollback completo: 0 filas HubApp ni OAuth ni IAM |
| 6 | válido | válida | presente | libre | tomado (ej. `hub.access`) | `ConflictException` dentro de TX; rollback completo: 0 filas |
| 7 | válido | válida | presente | libre | libre | error en alguna de las 7 escrituras | rollback completo: 0 filas comprometidas |
| 8 | válido | válida | presente | libre | libre | rol Administrator ausente | TX confirma: 6 escrituras; attach es no-op sin error |

### Implementa

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:64-68` — charset guard `^[a-z0-9-]+$`; lanza `BadRequestException` antes de abrir TX.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:74` — `validateRedirectUri(payload.redirectUri)` antes de abrir TX.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:84-89` — guard de `APP_URL`; lanza `InternalServerErrorException` antes de abrir TX.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:102-189` — `this.sequelize.transaction(async (t) => { ... })` que une las siete escrituras; cualquier throw hace rollback automático.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:153-158` — guard de colisión de nombre BC: `boundedContextWriter.findIdByName(code)` → `ConflictException` si existe.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:162-167` — guard de colisión de permiso: `permissionWriter.findIdByName(code + '.access')` → `ConflictException` si existe.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:170-173` — Write 5: `boundedContextWriter.createForApp({ id: bcId, name: code, root: code })`.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:177-181` — Write 6: `permissionWriter.createForBoundedContext({ id: permId, name: code+'.access', boundedContextId: bcId })`.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:188` — Write 7: `permissionWriter.attachToRole(permId, BOOTSTRAP_ADMIN_ROLE_ID, txRepoOptions)` — best-effort no-op si el rol no existe.
- `backend/src/@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter.ts:31` — `createForApp`: INSERT en `iam_bounded_context` via `IamCreateBoundedContextsService`.
- `backend/src/@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter.ts:44` — `findIdByName`: SELECT por `where: { name }` via `IamFindBoundedContextService`.
- `backend/src/@bridges/iam/permission/adapters/iam-permission-writer.adapter.ts:43` — `createForBoundedContext`: INSERT en `iam_permission` via `IamCreatePermissionsService`.
- `backend/src/@bridges/iam/permission/adapters/iam-permission-writer.adapter.ts:56` — `findIdByName`: SELECT por `where: { name }` via `IamFindPermissionService`.
- `backend/src/@bridges/iam/permission/adapters/iam-permission-writer.adapter.ts:95` — `attachToRole`: INSERT en `iam_permission_role`; no-op si el rol no existe (FIX 4).

### Tests

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'charset guard — code must match ^[a-z0-9-]+$ > (charset) rejects code with ... — throws BadRequestException BEFORE opening TX'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) calls collision guard — findIdByName on BC writer with the app code'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) calls collision guard — findIdByName on permission writer with code.access'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) creates the per-app IamBoundedContext (write 5) with name=root=code inside the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) creates the permission code.access (write 6) tied to the new BC id, inside the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) attaches the permission to the Administrator role (write 7) inside the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) IAM writes happen in the correct order: guard → createBC → createPerm → attachToRole'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'namespace-collision guard (D-collision) > (f) throws ConflictException and does NOT persist HubApp when BC name is taken'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'namespace-collision guard (D-collision) > (f) throws ConflictException and does NOT persist HubApp when permission name is taken'`
- `backend/src/@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter.spec.ts:'IamBoundedContextWriterAdapter > createForApp > calls IamCreateBoundedContextsService.main with a single-item array and the repositoryOptions'`
- `backend/src/@bridges/iam/permission/adapters/iam-permission-writer.adapter.spec.ts:'IamPermissionWriterAdapter > attachToRole > (FIX 4) does NOT insert pivot when the role does not exist — logs + returns without throwing'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — registration creates per-app BC + permission + admin attachment > iam_bounded_context row exists with name = code'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — registration creates per-app BC + permission + admin attachment > iam_permission row exists with name = <code>.access'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — registration creates per-app BC + permission + admin attachment > iam_permission is tied to the per-app iam_bounded_context'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — registration creates per-app BC + permission + admin attachment > permission_role pivot attaches <code>.access to the Administrator role'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — rollback: late-TX failure leaves ALL 7 writes absent > NO hub_app row persisted after rollback'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.2 — collision: pre-existing BC name causes atomic REJECTION > handler.main() rejects with ConflictException'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.2 — collision: pre-existing BC name causes atomic REJECTION > NO hub_app row was written (atomic rollback)'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > FIX-1 — charset guard: invalid code rejected before any row is written > rejects code "..." with BadRequestException — no rows in hub_app'`

### Reglas relacionadas

- **BR-HUB-APP-001** — derogada por esta regla; describía cuatro escrituras sin IAM ni guard de colisión.
- **BR-HUB-APP-006** — dueño único bidireccional: esta regla describe la atomicidad de la provisión reservada por BR-HUB-APP-006.
- **BR-HUB-APP-012** — complementaria: define el charset del `code` y la política de unicidad de namespace que el guard de esta regla implementa en runtime.
- **BR-HUB-APP-010** — regla espejo para la deprovisión; comparten el patrón transaccional y los puertos cross-BC.
- **BR-HUB-APP-003** — el secret generado en esta transacción se expone una sola vez.
- **BR-HUB-APP-014** — regla sustituta; corrige el formato del permiso dinámico a `hub.app.<code>.access`.

### Derogación

Derogada el 2026-06-12 a partir del cambio `hub.app.<code>.access` (corrección de formato). Reemplazada por **BR-HUB-APP-014**.
Razón: el nombre del permiso dinámico cambió de `<code>.access` a `hub.app.<code>.access` para aislar el namespace de apps satélite del namespace de BCs estáticos. El formato anterior era un error de especificación. El cambio es semántico (el valor literal del nombre del permiso cambia) y exige derogar + crear nueva per convención #7 del catálogo.

---

## BR-HUB-APP-010 — Deprovisión atómica ampliada al borrar un HubApp (con eliminación IAM)

| Campo      | Valor                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                                         |
| Severidad  | `blocking`                                                                                                          |
| Origen     | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/proposal.md                                  |
| Trigger en | hub/app                                                                                                             |
| Efecto en  | o-auth/application, o-auth/client, o-auth/application-client, o-auth/refresh-token, iam/permission, iam/bounded-context |

### Enunciado

El borrado de un `HubApp` ejecuta en una **única transacción Sequelize todo-o-nada**: el borrado del `HubApp`; la deprovisión OAuth (HARD delete de `OAuthApplication`, `OAuthClient`(s), pivots `OAuthApplicationClient` y revocación de refresh tokens) vía el puerto `IOAuthApplicationProvisioner.deprovision()`; la eliminación del permiso dinámico `<code>.access` junto con todas sus filas `permission_role` (leaf-first: pivot antes que permiso) vía el puerto `IIamPermissionWriter.deleteByName()`; y la eliminación de la fila `IamBoundedContext` por-app vía el puerto `IIamBoundedContextWriter.deleteByName()`. El orden de eliminación IAM es permiso (tras sus pivots) → bounded context, porque la `boundedContextId` del permiso referencia el BC por-app. El guard de clients compartidos de la deprovisión OAuth se mantiene. Cualquier fallo en cualquier escritura revierte la operación completa.

### Diagrama de cascada

```
HubDeleteAppByIdHandler.main(id)
  │
  ▼ findByIdService.main(id)  →  NotFoundException si no existe (sin abrir TX)
  │
  ▼ sequelize.transaction(async (t) => {
      1. provisioner.deprovision(app.applicationId, { tx: t })
           1a. resolve clientIds vía pivot
           1b. filterOwnedClients (blast-radius guard)
           1c. resolve accessTokenIds
           1d. refreshTokenRepo.destroy(accessTokenIds, force:true, tx)
           1e. pivotRepo.destroy(applicationId, force:true, tx)
           1f. clientRepo.destroy(ownedClientIds, force:true, tx)
           1g. applicationRepo.destroy(applicationId, force:true, tx)
      2. deleteByIdService.main(id, constraint, { tx: t })   → DELETE hub_app
      3. permissionWriter.deleteByName(code + '.access', { tx: t })
           3a. findIdByName(code + '.access')               → resuelve permId
           3b. permissionsRolesRepo.destroy({ where: { permissionId } }, force:true, tx)
           3c. permissionsRepo.destroy({ where: { id: permId } }, force:true, tx)
      4. boundedContextWriter.deleteByName(code, { tx: t })
           4a. findIdByName(code)                           → resuelve bcId
           4b. boundedContextRepo.destroy({ where: { id: bcId } }, force:true, tx)
    })
  │
  ▼ cualquier throw → rollback completo (0 filas modificadas)
  │
  ▼ retorna el app pre-fetched (ya no existe en DB)
```

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | `HubApp` con `OAuthClient` propio, refresh tokens, permiso con `permission_role` y BC por-app | TX confirma: HubApp + OAuthApplication + OAuthClient + pivot + refresh tokens + permission_role + permission + IamBoundedContext eliminados |
| 2 | `HubApp` sin tokens emitidos | TX confirma; pasos de tokens son no-op sin error |
| 3 | `HubApp` cuyo `OAuthApplication` no tiene `OAuthClient` | TX confirma; pasos de client/pivot/token son no-op sin error |
| 4 | `HubApp` con `OAuthClient` compartido con otra `OAuthApplication` | TX confirma: client compartido y sus tokens NO borrados (blast-radius guard); permiso + BC por-app sí borrados |
| 5 | `HubApp` cuyo permiso `<code>.access` no existe (pre-migración) | TX confirma; `deleteByName` es no-op para el permiso ausente |
| 6 | `HubApp` cuyo BC por-app no existe (pre-migración) | TX confirma; `deleteByName` es no-op para el BC ausente |
| 7 | Cualquier write dentro de la TX lanza excepción | Rollback completo: HubApp, OAuth, IAM permission + pivots + BC permanecen intactos |
| 8 | `HubApp` no encontrado (id inexistente) | `NotFoundException` antes de abrir TX; 0 filas afectadas |

### Implementa

- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:67-72` — lectura previa del app; lanza `NotFoundException` si no existe.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:81-118` — `this.sequelize.transaction(async (t) => { ... })` que une deprovisión OAuth + borrado del `HubApp` + eliminación IAM; cualquier throw hace rollback automático.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:92-95` — `this.provisioner.deprovision(app.applicationId, ...)` — primera parte de la TX (deprovisión OAuth).
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:98` — `this.deleteByIdService.main(id, constraint, txMeta)` — borrado del `HubApp` dentro de la TX.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:108-111` — `this.permissionWriter.deleteByName(code + '.access', ...)` — elimina permiso + pivots.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:114-117` — `this.boundedContextWriter.deleteByName(code, ...)` — elimina BC por-app.
- `backend/src/@bridges/iam/permission/adapters/iam-permission-writer.adapter.ts:68` — `deleteByName`: leaf-first delete de `permission_role` luego `permission`.
- `backend/src/@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter.ts:56` — `deleteByName`: resuelve id por nombre, luego elimina el BC.

### Tests

- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) calls permissionWriter.deleteByName with code.access inside the transaction'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) calls boundedContextWriter.deleteByName with the app code inside the transaction'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) deletes permission BEFORE bounded-context (leaf-first order)'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) IAM removals happen AFTER OAuth deprovision and HubApp delete'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) rollback: permissionWriter.deleteByName throwing rolls back the whole TX'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) rollback: boundedContextWriter.deleteByName throwing leaves HubApp + permission + BC intact'`
- `backend/src/@bridges/iam/permission/adapters/iam-permission-writer.adapter.spec.ts:'IamPermissionWriterAdapter > deleteByName > first deletes permission_role pivot rows then the permission — in that order'`
- `backend/src/@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter.spec.ts:'IamBoundedContextWriterAdapter > deleteByName > looks up by name then deletes by id, threading the transaction'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.3 — deletion removes per-app permission + BC (IAM side) > hub_app row is gone after delete'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.3 — deletion removes per-app permission + BC (IAM side) > iam_permission row is gone after delete'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.3 — deletion removes per-app permission + BC (IAM side) > iam_permission_role pivot rows are gone after delete'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.3 — deletion removes per-app permission + BC (IAM side) > iam_bounded_context row is gone after delete'`

### Reglas relacionadas

- **BR-HUB-APP-007** — derogada por esta regla; cubría la deprovisión OAuth sin la eliminación IAM.
- **BR-HUB-APP-006** — reserva este handler como único dueño de la deprovisión; esta regla describe cómo se implementa esa deprovisión.
- **BR-HUB-APP-009** — regla espejo para la provisión; comparten el patrón transaccional y los puertos cross-BC.
- **BR-HUB-APP-008** — describe la asimetría de borrado; el permiso dinámico y el BC por-app siguen el mismo principio de hard-delete que las credenciales OAuth.
- **BR-HUB-APP-015** — regla sustituta; corrige el formato del permiso dinámico a `hub.app.<code>.access`.

### Derogación

Derogada el 2026-06-12 a partir del cambio `hub.app.<code>.access` (corrección de formato). Reemplazada por **BR-HUB-APP-015**.
Razón: el nombre del permiso dinámico cambió de `<code>.access` a `hub.app.<code>.access`. El cambio afecta el enunciado y los casos de la regla (el nombre literal del permiso eliminado cambia) y exige derogar + crear nueva per convención #7 del catálogo.

---

## BR-HUB-APP-011 — Filtro de visibilidad server-side del launchpad por `<code>.access`

| Campo     | Valor                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                                         |
| Severidad | `blocking`                                                                                                          |
| Origen    | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/proposal.md                                  |

### Enunciado

El endpoint `hubGetApps`, una vez autorizado por `hub.launchpad.access` (BR-HUB-APP-004, sin cambios), aplica un segundo nivel de filtrado server-side: devuelve únicamente las apps cuyo permiso dinámico `<code>.access` esté presente en `@CurrentAccount().dPermissions.all`. La condición es `(a.code + '.access') ∈ dPermissions.all`. El filtro es uniforme sin special-casing de administradores: el admin ve todas las apps porque POSEE todos los permisos (attach en registro y en migración de boot), no por un bypass. La frescura de `dPermissions` depende del ciclo de emisión de tokens (BR-IAM-ACCOUNT-001). El filtro es fail-closed: si `currentAccount` está ausente o `dPermissions.all` es falsy, el handler devuelve una lista vacía.

### Casos exhaustivos

| # | Caller | `dPermissions.all` | Apps en catálogo | Resultado devuelto |
| - | ------ | ------------------- | ---------------- | ------------------ |
| 1 | Usuario con `facturacion.access` y `hub.launchpad.access` | `['facturacion.access', ...]` | facturacion, nominas | Solo `facturacion` |
| 2 | Administrador con todos los permisos | `['facturacion.access', 'nominas.access', ...]` | facturacion, nominas | Ambas apps |
| 3 | Usuario con `hub.launchpad.access` pero sin ningún `<code>.access` | `['hub.launchpad.access', ...]` | facturacion, nominas | Lista vacía `[]` |
| 4 | App con `<code>.access` inexistente en IAM (ventana pre-migración) | cualquiera | esa app | App omitida para todos; admin incluido |
| 5 | Caller sin `currentAccount` (ruta no-auth hipotética, FIX 5) | — | cualquiera | Lista vacía `[]` (fail-closed) |
| 6 | Caller con `dPermissions` falsy (FIX 5) | — | cualquiera | Lista vacía `[]` (fail-closed) |
| 7 | Usuario con `hub.app.facturacion.access` | `['hub.app.facturacion.access', ...]` | facturacion con `isActive: false` | App omitida aunque tenga el permiso (BR-HUB-APP-018) |

### Implementa

- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:44-46` — interfaz `LaunchpadCaller` con `dPermissions?: { all?: string[] }`; narrowing localizado sin `Raw*` ni double cast (HR-ACL-001).
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:63` — parámetro `currentAccount?: LaunchpadCaller` en `main()`.
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:74-75` — fail-closed: `if (!allowedPermissions) return []`.
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:77` — filtro: `apps.filter((app) => allowedPermissions.includes(app.code + '.access'))`.

### Tests

- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'HubGetAppsHandler — per-app permission launchpad filter > (filter-1) returns only apps whose <code>.access is present in currentAccount.dPermissions.all'`
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'HubGetAppsHandler — per-app permission launchpad filter > (filter-2) returns an empty array when no apps match the current account permissions'`
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'HubGetAppsHandler — per-app permission launchpad filter > (filter-3) returns [] when currentAccount is not provided (fail-closed — FIX 5)'`
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'HubGetAppsHandler — per-app permission launchpad filter > (filter-4) returns [] when dPermissions is missing (fail-closed — FIX 5)'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.4 — launchpad filter: only permitted apps returned > caller holding only <codeA>.access sees only app A'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.4 — launchpad filter: only permitted apps returned > caller holding both permissions sees both apps'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.4 — launchpad filter: only permitted apps returned > caller with empty dPermissions.all sees no apps (from this test run)'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.4 — launchpad filter: only permitted apps returned > caller with no currentAccount receives empty list (fail-closed — FIX 5)'`

### Reglas relacionadas

- **BR-HUB-APP-004** — precondición: `hub.launchpad.access` autoriza el acceso al endpoint antes de que este filtro se ejecute. Esta regla no modifica BR-HUB-APP-004.
- **BR-IAM-ACCOUNT-001** — goberna la frescura de `dPermissions.all`; un permiso recién concedido llega al usuario en su próximo login o refresh. Esta regla depende de esa mecánica sin duplicarla.
- **BR-HUB-APP-009** — el permiso `<code>.access` (formato antiguo, derogado) que este filtro evaluaba lo creaba BR-HUB-APP-009.
- **BR-HUB-APP-010** — el permiso `<code>.access` (formato antiguo, derogado) desaparecía con el `HubApp`.
- **BR-HUB-APP-012** — complementaria: define el `code` como namespace estable y determinista del que este filtro deriva el nombre del permiso.
- **BR-HUB-APP-016** — regla sustituta; corrige el formato del permiso evaluado a `hub.app.<code>.access`.

### Derogación

Derogada el 2026-06-12 a partir del cambio `hub.app.<code>.access` (corrección de formato). Reemplazada por **BR-HUB-APP-016**.
Razón: el nombre del permiso dinámico cambió de `<code>.access` a `hub.app.<code>.access`. La condición del filtro (`a.code + '.access'`) cambia en su valor literal, y el enunciado y casos de la regla deben reflejarlo. Cambio semántico per convención #7.

---

## BR-HUB-APP-012 — El `code` es el namespace: charset estricto y unicidad forzada en registro

| Campo     | Valor                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                                         |
| Severidad | `blocking`                                                                                                          |
| Origen    | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/proposal.md                                  |

### Enunciado

El `code` de un `HubApp` es el namespace de la app satélite en IAM: de él se derivan determinísticamente el nombre del `IamBoundedContext` (= `code`) y el permiso dinámico (`code + '.access'`). Para que esos identificadores sean seguros, humano-legibles y no generen colisiones silenciosas, el sistema impone dos invariantes: (1) **charset estricto** — el `code` debe cumplir `^[a-z0-9-]+$` (solo minúsculas, dígitos y guiones; sin puntos, sin mayúsculas, sin unicode, sin underscore); el handler rechaza cualquier valor que no pase el regex con `BadRequestException` antes de abrir la transacción; (2) **unicidad de namespace** — antes de escribir las filas IAM, la transacción ejecuta un check de existencia explícito (dos `findIdByName` COMMITTED) sobre el nombre de BC y sobre el nombre del permiso; si alguno existe, lanza `ConflictException` y revierte la TX completa. La unicidad del `code` a nivel de `HubApp` / `OAuthApplication` (índice único en `o_auth_application.code`) sirve de serialización natural: dos registros concurrentes con el mismo `code` solo logran uno; el perdedor recibe error de índice único. No existe índice único de nombre en `iam_bounded_context` ni en `iam_permission` hoy (verificado); el guard explícito es el único mecanismo de unicidad de namespace IAM.

### Casos exhaustivos

| # | `code` recibido | Estado de IAM | Resultado |
| - | --------------- | ------------- | --------- |
| 1 | `facturacion` (válido) | sin BC ni permiso `facturacion` / `facturacion.access` | Guard pasa; TX crea BC + permiso |
| 2 | `Facturacion` (mayúscula) | cualquiera | `BadRequestException` antes de TX |
| 3 | `facturacion_v2` (underscore) | cualquiera | `BadRequestException` antes de TX |
| 4 | `facturacion.module` (punto) | cualquiera | `BadRequestException` antes de TX |
| 5 | `hub` (válido pero BC ya existe) | BC `hub` existe en IAM | `ConflictException` dentro de TX; rollback completo |
| 6 | `mipermiso` (válido pero `mipermiso.access` ya existe) | permiso `mipermiso.access` existe en IAM | `ConflictException` dentro de TX; rollback completo |
| 7 | Dos registros concurrentes con `code = facturacion` (carrera) | sin BC ni permiso previo | Un registro gana (índice único en `o_auth_application.code`); el otro recibe error de DB y rollback |

### Implementa

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:64-68` — charset guard: `/^[a-z0-9-]+$/.test(code)` → `BadRequestException` si falla, antes de abrir TX.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:153-167` — guard de colisión de namespace: `findIdByName(code)` y `findIdByName(code + '.access')` → `ConflictException` si alguno existe.

### Tests

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'charset guard — code must match ^[a-z0-9-]+$ > (charset) rejects code with ... — throws BadRequestException BEFORE opening TX'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'charset guard — code must match ^[a-z0-9-]+$ > (charset) accepts a valid lowercase-hyphen code'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'namespace-collision guard (D-collision) > (f) throws ConflictException and does NOT persist HubApp when BC name is taken'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'namespace-collision guard (D-collision) > (f) throws ConflictException and does NOT persist HubApp when permission name is taken'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > FIX-1 — charset guard: invalid code rejected before any row is written > rejects code "..." with BadRequestException — no rows in hub_app'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.2 — collision: pre-existing BC name causes atomic REJECTION > handler.main() rejects with ConflictException'`
- `backend/test/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.2 — collision: pre-existing BC name causes atomic REJECTION > the pre-created iam_bounded_context is still there (collider row untouched)'`

### Reglas relacionadas

- **BR-HUB-APP-009** — implementa ambas invariantes en runtime durante la provisión (derogada por BR-HUB-APP-014).
- **BR-HUB-APP-010** — al deprovisionarse, el `code` liberado puede reutilizarse; el guard de la siguiente provisión garantiza que no exista colisión residual (derogada por BR-HUB-APP-015).
- **BR-HUB-APP-011** — el filtro de visibilidad deriva `code + '.access'` del mismo `code` que esta regla rige (derogada por BR-HUB-APP-016).
- **BR-HUB-APP-017** — regla sustituta; corrige el enunciado del permiso derivado a `hub.app.<code>.access`.

### Derogación

Derogada el 2026-06-12 a partir del cambio `hub.app.<code>.access` (corrección de formato). Reemplazada por **BR-HUB-APP-017**.
Razón: el nombre del permiso derivado del `code` cambió de `code + '.access'` a `'hub.app.' + code + '.access'`. La descripción del invariante de unicidad de namespace (enunciado y casos) cita el nombre literal del permiso, por lo que el cambio es semántico y exige derogar + crear nueva per convención #7 del catálogo.

---

## BR-HUB-APP-013 — `code` y `applicationId` son inmutables en el update de HubApp: el handler los elimina del payload (strip silencioso) antes de calcular el delta, y la UI deshabilita `code` en modo edición.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-06-12-add-hub-app-edit/proposal.md`                |

### Enunciado

Los campos `code` y `applicationId` de un `HubApp` son inmutables tras el registro. `HubUpdateAppByIdHandler` los elimina del payload (*strip* silencioso) antes de calcular el delta con `Obj.diff`, de modo que nunca se persisten aunque lleguen por API (REST o GraphQL); la petición no se rechaza y el response devuelve siempre los valores persistidos. En el frontend, el formulario de edición deshabilita el control `code` (un control disabled queda fuera de `form.value`). `code` es el `client_id` OAuth público del satélite y `applicationId` el vínculo 1:1 con su `OAuthApplication`: mutarlos desincronizaría el SSO.

### Casos exhaustivos

| #   | Operación                                                                  | Resultado |
| --- | -------------------------------------------------------------------------- | --------- |
| 1   | `hubUpdateAppById` con `code` distinto al persistido (GraphQL o REST)      | El strip lo elimina antes de `Obj.diff`; el response devuelve el `code` persistido |
| 2   | `hubUpdateAppById` con `applicationId` distinto (UUID sintácticamente válido) | Ídem: nunca llega al service de persistencia; el vínculo 1:1 con `OAuthApplication` queda intacto |
| 3   | `hubUpdateAppById` solo con campos mutables (`name`, `url`, `isActive`, …)  | Pasan por `Obj.diff` y se persisten con normalidad |
| 4   | Edición desde la UI (`/hub/app`)                                            | El control `code` está disabled y ni siquiera viaja en el payload; `redirectUri` (campo create-only, no existe en `HubUpdateAppByIdInput`) también disabled |
| 5   | Update bulk `hubUpdateApps`                                                 | Inalcanzable: no existe resolver, controller ni handler (artefactos generados muertos; `excludedOperations: update` excluye el bulk) |

### Implementa

- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.ts:46-47` — `delete` de `code` y `applicationId` del payload, antes del `Obj.diff` de la línea 49; cubre ambos transportes porque controller y resolver convergen en este handler. El strip es lo que sostiene el invariante, no la función de diff concreta: cuando este módulo se regenere pasará a `Obj.diffAtomic` (HR-PERSISTENCE-001) y el resultado será idéntico, porque una clave eliminada del payload no la emite ninguna de las dos.
- `frontend/src/app/domains/admin/apps/hub/app/features/app-form.component.ts:306` — `disable()` del control `code` en modo edición.
- `frontend/src/app/domains/admin/apps/hub/app/features/app-form.component.ts:311` — `disable()` del control `redirectUri` (create-only): un control habilitado viaja en `form.value` aunque no se renderice, y provocaría un GraphQL 400.

### Tests

- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.spec.ts:'strips code from the payload before calling the update service'`
- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.spec.ts:'strips applicationId from the payload before calling the update service'`
- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.spec.ts:'returns the persisted code and applicationId unchanged'`
- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.spec.ts:'lets other mutable fields pass through Obj.diff and reach the update service'`

### Reglas relacionadas

- **BR-HUB-APP-006** — el strip de `applicationId` materializa en el update el dueño único bidireccional de la identidad OAuth que esa regla declara.
- **BR-HUB-APP-014** — su tabla de casos asume "update no reprovisiona OAuth; `applicationId` permanece intacto"; esta regla convierte esa asunción en invariante con código y tests. (Sucesora de BR-HUB-APP-009, derogada).
- **BR-HUB-APP-017** — la inmutabilidad de `code` protege el namespace y la unicidad que esa regla fuerza en el registro. (Sucesora de BR-HUB-APP-012, derogada).

---

## BR-HUB-APP-014 — Provisión atómica de siete escrituras al registrar un HubApp (permiso `hub.app.<code>.access`)

| Campo     | Valor                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                            |
| Severidad | `blocking`                                                                                                          |
| Origen    | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/proposal.md                                  |

### Enunciado

Registrar un `HubApp` ejecuta **siete escrituras en una única transacción Sequelize todo-o-nada**: el propio `HubApp`, más — a través del puerto cross-BC `IOAuthApplicationProvisioner` — un `OAuthApplication`, un `OAuthClient` (`AUTHORIZATION_CODE`) y el pivot `OAuthApplicationClient`; y, a través de los puertos cross-BC IAM, la creación de un `IamBoundedContext` por-app (`name = code`), la creación del permiso dinámico `hub.app.<code>.access` ligado a ese BC, y el attach de ese permiso al rol Administrator (`BOOTSTRAP_ADMIN_ROLE_ID`). Antes de las escrituras IAM, la transacción ejecuta un **guard de colisión de namespace**: dos lecturas COMMITTED (vía `findIdByName`) que abortan la TX con `ConflictException` si el `code` o `hub.app.<code>.access` ya existen como nombre de BC o permiso en IAM. El prefijo `hub.app.` asegura que el permiso dinámico no puede colisionar con permisos de BCs estáticos de la plataforma (p. ej. `hub.launchpad.access`, `iam.account.access`). El attach al Administrator es best-effort-idempotente: si el rol no existe, no lanza error. Las validaciones previas (`redirectUri` absoluta, `APP_URL` presente, charset `^[a-z0-9-]+$`) se ejecutan **antes de abrir la transacción**. Cualquier fallo en alguna de las siete escrituras o en el guard revierte la operación completa.

El `HubPerAppPermissionSeeder` complementa esta regla en entornos con `HubApp` registrados antes de H2.5: en cada arranque crea el `IamBoundedContext` y el permiso `hub.app.<code>.access` faltantes para cada app, y los vincula al rol Administrator. Es idempotente: si el permiso canónico ya existe, el pase lo salta sin tocar nada.

### Diagrama de cascada

```
HubCreateAppHandler.main()
  │
  ▼ charset guard: /^[a-z0-9-]+$/.test(code)          → BadRequestException (sin TX)
  │ validateRedirectUri(payload.redirectUri)             → BadRequestException (sin TX)
  │ !APP_URL                                             → InternalServerErrorException (sin TX)
  │
  ▼ sequelize.transaction(async (t) => {
      1. HubCreateAppService.main(payload, { tx: t })        → INSERT hub_app
      2. provisioner.provision(input, { tx: t })
           2a. OAuthCreateApplicationHandler                 → INSERT o_auth_application
           2b. OAuthCreateClientHandler                      → INSERT o_auth_client
           2c. OAuthCreateApplicationClientService           → INSERT o_auth_application_client
      Guard-BC:  boundedContextWriter.findIdByName(code)     → ConflictException si existe
      Guard-Perm: permissionWriter.findIdByName(hub.app.<code>.access) → ConflictException si existe
      5. boundedContextWriter.createForApp({ name=code })    → INSERT iam_bounded_context
      6. permissionWriter.createForBoundedContext(...)       → INSERT iam_permission (hub.app.<code>.access)
      7. permissionWriter.attachToRole(permId, adminRoleId)  → INSERT iam_permission_role (no-op si rol ausente)
    })
  │
  ▼ cualquier throw → rollback completo (0 filas comprometidas)
  │
  ▼ HubFindAppByIdService.main()   → SELECT post-commit con include application

HubPerAppPermissionSeeder (boot, paralelo):
  Para cada HubApp existente:
    ┌─ hub.app.<code>.access ya existe → skip
    └─ no existe                       → create BC (si falta) + create permission + attachToRole
```

### Casos exhaustivos

| # | `code` charset | `redirectUri` | `APP_URL` | Guard BC | Guard Perm | Resultado |
| - | -------------- | ------------- | --------- | -------- | ---------- | --------- |
| 1 | válido (`^[a-z0-9-]+$`) | válida | presente | libre | libre | TX confirma: 7 escrituras; devuelve credential bundle |
| 2 | inválido (mayúsculas, espacio, etc.) | cualquiera | cualquiera | — | — | `BadRequestException` antes de abrir TX; 0 filas |
| 3 | válido | relativa o con fragmento | cualquiera | — | — | `BadRequestException` antes de abrir TX; 0 filas |
| 4 | válido | válida | ausente | — | — | `InternalServerErrorException` antes de abrir TX; 0 filas |
| 5 | válido | válida | presente | tomado (ej. `hub`) | — | `ConflictException` dentro de TX; rollback completo: 0 filas HubApp ni OAuth ni IAM |
| 6 | válido | válida | presente | libre | tomado (ej. `hub.app.facturacion.access`) | `ConflictException` dentro de TX; rollback completo: 0 filas |
| 7 | válido | válida | presente | libre | libre | error en alguna de las 7 escrituras | rollback completo: 0 filas comprometidas |
| 8 | válido | válida | presente | libre | libre | rol Administrator ausente | TX confirma: 6 escrituras; attach es no-op sin error |
| 9 | (seeder) HubApp sin permiso canónico | — | — | — | no existe | create BC (si falta) + create permission `hub.app.<code>.access` + attachToRole |
| 10 | válido | válida | presente | libre | libre | `isActive: false` en el registro | TX confirma las 7 escrituras; el `OAuthClient` nace con `isActive: false` (BR-HUB-APP-018) |

### Implementa

- `backend/src/@app/hub/app/domain/hub-app-permission.ts:19-21` — `hubAppAccessPermissionName(code)`: helper canónico que devuelve `hub.app.${code}.access`; consumido por todos los handlers y el seeder.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:64-74` — charset guard `^[a-z0-9-]+$`; lanza `BadRequestException` antes de abrir TX.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:109` — `this.sequelize.transaction(async (t) => { ... })` que une las siete escrituras; cualquier throw hace rollback automático.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:158` — `const permissionName = hubAppAccessPermissionName(code)` — construye el nombre del permiso con el nuevo formato.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:162-168` — guard de colisión de nombre BC: `boundedContextWriter.findIdByName(code)` → `ConflictException` si existe.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:170-178` — guard de colisión de permiso: `permissionWriter.findIdByName(hub.app.<code>.access)` → `ConflictException` si existe.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:182-201` — Write 5 (`createForApp`), Write 6 (`createForBoundedContext` con `hub.app.<code>.access`), Write 7 (`attachToRole`).
- `backend/src/@api/hub/hub-per-app-permission.seeder.ts:67-116` — seeder: Path 1 skip si `hub.app.<code>.access` ya existe, Path 2 resolver/crear BC + crear permission + attachToRole.

### Tests

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'charset guard — code must match ^[a-z0-9-]+$ > (charset) rejects code with ... — throws BadRequestException BEFORE opening TX'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) calls collision guard — findIdByName on BC writer with the app code'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) calls collision guard — findIdByName on permission writer with hub.app.code.access'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) creates the per-app IamBoundedContext (write 5) with name=root=code inside the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) creates the permission hub.app.code.access (write 6) tied to the new BC id, inside the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'IAM per-app bounded-context + permission + admin attach (D3) > (e) attaches the permission to the Administrator role (write 7) inside the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'namespace-collision guard (D-collision) > (f) throws ConflictException and does NOT persist HubApp when BC name is taken'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'namespace-collision guard (D-collision) > (f) throws ConflictException and does NOT persist HubApp when permission name is taken'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — registration creates per-app BC + permission + admin attachment > iam_bounded_context row exists with name = code'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — registration creates per-app BC + permission + admin attachment > iam_permission row exists with name = hub.app.<code>.access'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — registration creates per-app BC + permission + admin attachment > permission_role pivot attaches hub.app.<code>.access to the Administrator role'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.1 — rollback: late-TX failure leaves ALL 7 writes absent > NO hub_app row persisted after rollback'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.2 — collision: pre-existing BC name causes atomic REJECTION > handler.main() rejects with ConflictException'`

### Reglas relacionadas

- **BR-HUB-APP-009** — derogada por esta regla; describía la misma provisión pero con permiso `<code>.access` (formato antiguo).
- **BR-HUB-APP-006** — dueño único bidireccional: esta regla describe la atomicidad de la provisión reservada por BR-HUB-APP-006.
- **BR-HUB-APP-017** — complementaria: define el charset del `code` y la política de unicidad de namespace que el guard de esta regla implementa en runtime.
- **BR-HUB-APP-015** — regla espejo para la deprovisión; comparten el patrón transaccional y los puertos cross-BC.
- **BR-HUB-APP-013** — la inmutabilidad de `applicationId` que esa regla fuerza en el update asume que esta provisión es la única vía de vinculación; son complementarias.
- **BR-HUB-APP-003** — el secret generado en esta transacción se expone una sola vez.
- **BR-HUB-APP-018** — el `isActive` de la app registrada se propaga al `OAuthClient` creado en esta transacción.

---

## BR-HUB-APP-015 — Deprovisión atómica ampliada al borrar un HubApp (permiso `hub.app.<code>.access`)

| Campo      | Valor                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                            |
| Severidad  | `blocking`                                                                                                          |
| Origen     | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/proposal.md                                  |
| Trigger en | hub/app                                                                                                             |
| Efecto en  | o-auth/application, o-auth/client, o-auth/application-client, o-auth/refresh-token, iam/permission, iam/bounded-context |

### Enunciado

El borrado de un `HubApp` ejecuta en una **única transacción Sequelize todo-o-nada**: el borrado del `HubApp`; la deprovisión OAuth (HARD delete de `OAuthApplication`, `OAuthClient`(s), pivots `OAuthApplicationClient` y revocación de refresh tokens) vía el puerto `IOAuthApplicationProvisioner.deprovision()`; la eliminación del permiso dinámico `hub.app.<code>.access` junto con todas sus filas `permission_role` (leaf-first: pivot antes que permiso) vía el puerto `IIamPermissionWriter.deleteByName()`; y la eliminación de la fila `IamBoundedContext` por-app vía el puerto `IIamBoundedContextWriter.deleteByName()`. El orden de eliminación IAM es permiso (tras sus pivots) → bounded context, porque la `boundedContextId` del permiso referencia el BC por-app. El guard de clients compartidos de la deprovisión OAuth se mantiene. Cualquier fallo en cualquier escritura revierte la operación completa.

### Diagrama de cascada

```
HubDeleteAppByIdHandler.main(id)
  │
  ▼ findByIdService.main(id)  →  NotFoundException si no existe (sin abrir TX)
  │
  ▼ sequelize.transaction(async (t) => {
      1. provisioner.deprovision(app.applicationId, { tx: t })
           1a. resolve clientIds vía pivot
           1b. filterOwnedClients (blast-radius guard)
           1c. resolve accessTokenIds
           1d. refreshTokenRepo.destroy(accessTokenIds, force:true, tx)
           1e. pivotRepo.destroy(applicationId, force:true, tx)
           1f. clientRepo.destroy(ownedClientIds, force:true, tx)
           1g. applicationRepo.destroy(applicationId, force:true, tx)
      2. deleteByIdService.main(id, constraint, { tx: t })   → DELETE hub_app
      3. permissionWriter.deleteByName(hub.app.<code>.access, { tx: t })
           3a. findIdByName(hub.app.<code>.access)           → resuelve permId
           3b. permissionsRolesRepo.destroy({ where: { permissionId } }, force:true, tx)
           3c. permissionsRepo.destroy({ where: { id: permId } }, force:true, tx)
      4. boundedContextWriter.deleteByName(code, { tx: t })
           4a. findIdByName(code)                           → resuelve bcId
           4b. boundedContextRepo.destroy({ where: { id: bcId } }, force:true, tx)
    })
  │
  ▼ cualquier throw → rollback completo (0 filas modificadas)
  │
  ▼ retorna el app pre-fetched (ya no existe en DB)
```

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | `HubApp` con `OAuthClient` propio, refresh tokens, permiso `hub.app.<code>.access` con `permission_role` y BC por-app | TX confirma: HubApp + OAuthApplication + OAuthClient + pivot + refresh tokens + permission_role + permission + IamBoundedContext eliminados |
| 2 | `HubApp` sin tokens emitidos | TX confirma; pasos de tokens son no-op sin error |
| 3 | `HubApp` cuyo `OAuthApplication` no tiene `OAuthClient` | TX confirma; pasos de client/pivot/token son no-op sin error |
| 4 | `HubApp` con `OAuthClient` compartido con otra `OAuthApplication` | TX confirma: client compartido y sus tokens NO borrados (blast-radius guard); permiso `hub.app.<code>.access` + BC por-app sí borrados |
| 5 | `HubApp` cuyo permiso `hub.app.<code>.access` no existe (pre-migración o migración en curso) | TX confirma; `deleteByName` es no-op para el permiso ausente |
| 6 | `HubApp` cuyo BC por-app no existe (pre-migración o migración en curso) | TX confirma; `deleteByName` es no-op para el BC ausente |
| 7 | Cualquier write dentro de la TX lanza excepción | Rollback completo: HubApp, OAuth, IAM permission + pivots + BC permanecen intactos |
| 8 | `HubApp` no encontrado (id inexistente) | `NotFoundException` antes de abrir TX; 0 filas afectadas |

### Implementa

- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:71` — lectura previa del app; lanza `NotFoundException` si no existe.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:81` — `this.sequelize.transaction(async (t) => { ... })` que une deprovisión OAuth + borrado del `HubApp` + eliminación IAM; cualquier throw hace rollback automático.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:95` — `this.provisioner.deprovision(app.applicationId, ...)` — primera parte de la TX (deprovisión OAuth).
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:105-110` — `this.permissionWriter.deleteByName(hubAppAccessPermissionName(app.code), ...)` — elimina permiso `hub.app.<code>.access` + pivots.
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts:111` — `this.boundedContextWriter.deleteByName(code, ...)` — elimina BC por-app.
- `backend/src/@bridges/iam/permission/adapters/iam-permission-writer.adapter.ts:68` — `deleteByName`: leaf-first delete de `permission_role` luego `permission`.
- `backend/src/@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter.ts:56` — `deleteByName`: resuelve id por nombre, luego elimina el BC.

### Tests

- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) calls permissionWriter.deleteByName with hub.app.code.access inside the transaction'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) calls boundedContextWriter.deleteByName with the app code inside the transaction'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) deletes permission BEFORE bounded-context (leaf-first order)'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) IAM removals happen AFTER OAuth deprovision and HubApp delete'`
- `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts:'IAM permission + bounded-context removal inside deprovisioning TX (D4) > (d) rollback: permissionWriter.deleteByName throwing rolls back the whole TX'`
- `backend/src/@bridges/iam/permission/adapters/iam-permission-writer.adapter.spec.ts:'IamPermissionWriterAdapter > deleteByName > first deletes permission_role pivot rows then the permission — in that order'`
- `backend/src/@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter.spec.ts:'IamBoundedContextWriterAdapter > deleteByName > looks up by name then deletes by id, threading the transaction'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.3 — deletion removes per-app permission + BC (IAM side) > hub_app row is gone after delete'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.3 — deletion removes per-app permission + BC (IAM side) > iam_permission row is gone after delete'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.3 — deletion removes per-app permission + BC (IAM side) > iam_permission_role pivot rows are gone after delete'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.3 — deletion removes per-app permission + BC (IAM side) > iam_bounded_context row is gone after delete'`

### Reglas relacionadas

- **BR-HUB-APP-010** — derogada por esta regla; cubría la deprovisión con permiso `<code>.access` (formato antiguo).
- **BR-HUB-APP-006** — reserva este handler como único dueño de la deprovisión; esta regla describe cómo se implementa esa deprovisión.
- **BR-HUB-APP-014** — regla espejo para la provisión; comparten el patrón transaccional y los puertos cross-BC.
- **BR-HUB-APP-008** — describe la asimetría de borrado; el permiso dinámico y el BC por-app siguen el mismo principio de hard-delete que las credenciales OAuth.

---

## BR-HUB-APP-016 — Filtro de visibilidad server-side del launchpad por `hub.app.<code>.access`

| Campo     | Valor                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                            |
| Severidad | `blocking`                                                                                                          |
| Origen    | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/proposal.md                                  |

### Enunciado

El endpoint `hubGetApps`, una vez autorizado por `hub.launchpad.access` (BR-HUB-APP-004, sin cambios), aplica un segundo nivel de filtrado server-side: devuelve únicamente las apps cuyo permiso dinámico `hub.app.<code>.access` esté presente en `@CurrentAccount().dPermissions.all`. La condición es `hubAppAccessPermissionName(a.code) ∈ dPermissions.all`. El filtro es uniforme sin special-casing de administradores: el admin ve todas las apps porque POSEE todos los permisos (attach en registro y en migración de boot), no por un bypass. La frescura de `dPermissions` depende del ciclo de emisión de tokens (BR-IAM-ACCOUNT-001). El filtro es fail-closed: si `currentAccount` está ausente o `dPermissions.all` es falsy, el handler devuelve una lista vacía.

### Casos exhaustivos

| # | Caller | `dPermissions.all` | Apps en catálogo | Resultado devuelto |
| - | ------ | ------------------- | ---------------- | ------------------ |
| 1 | Usuario con `hub.app.facturacion.access` y `hub.launchpad.access` | `['hub.app.facturacion.access', ...]` | facturacion, nominas | Solo `facturacion` |
| 2 | Administrador con todos los permisos | `['hub.app.facturacion.access', 'hub.app.nominas.access', ...]` | facturacion, nominas | Ambas apps |
| 3 | Usuario con `hub.launchpad.access` pero sin ningún `hub.app.<code>.access` | `['hub.launchpad.access', ...]` | facturacion, nominas | Lista vacía `[]` |
| 4 | App con permiso `hub.app.<code>.access` inexistente en IAM (ventana pre-migración) | cualquiera | esa app | App omitida para todos; admin incluido |
| 5 | Caller sin `currentAccount` (ruta no-auth hipotética, FIX 5) | — | cualquiera | Lista vacía `[]` (fail-closed) |
| 6 | Caller con `dPermissions` falsy (FIX 5) | — | cualquiera | Lista vacía `[]` (fail-closed) |

### Implementa

- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:42-44` — interfaz `LaunchpadCaller` con `dPermissions?: { all?: string[] }`; narrowing localizado sin `Raw*` ni double cast (HR-ACL-001).
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:61` — parámetro `currentAccount?: LaunchpadCaller` en `main()`.
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:72-73` — fail-closed: `if (!allowedPermissions) return []`.
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:75-76` — filtro: `apps.filter((app) => allowedPermissions.includes(hubAppAccessPermissionName(app.code)))`.

### Tests

- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'HubGetAppsHandler — per-app permission launchpad filter > (filter-1) returns only apps whose hub.app.<code>.access is present in currentAccount.dPermissions.all'`
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'HubGetAppsHandler — per-app permission launchpad filter > (filter-2) returns an empty array when no apps match the current account permissions'`
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'HubGetAppsHandler — per-app permission launchpad filter > (filter-3) returns [] when currentAccount is not provided (fail-closed — FIX 5)'`
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'HubGetAppsHandler — per-app permission launchpad filter > (filter-4) returns [] when dPermissions is missing (fail-closed — FIX 5)'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.4 — launchpad filter: only permitted apps returned > caller holding only hub.app.<codeA>.access sees only app A'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.4 — launchpad filter: only permitted apps returned > caller holding both hub.app.<code>.access permissions sees both apps'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.4 — launchpad filter: only permitted apps returned > caller with empty dPermissions.all sees no apps (from this test run)'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.4 — launchpad filter: only permitted apps returned > caller with no currentAccount receives empty list (fail-closed — FIX 5)'`

### Reglas relacionadas

- **BR-HUB-APP-011** — derogada por esta regla; evaluaba el permiso `<code>.access` (formato antiguo).
- **BR-HUB-APP-004** — precondición: `hub.launchpad.access` autoriza el acceso al endpoint antes de que este filtro se ejecute. Esta regla no modifica BR-HUB-APP-004.
- **BR-IAM-ACCOUNT-001** — gobierna la frescura de `dPermissions.all`; un permiso recién concedido llega al usuario en su próximo login o refresh. Esta regla depende de esa mecánica sin duplicarla.
- **BR-HUB-APP-014** — el permiso `hub.app.<code>.access` que este filtro evalúa lo crea BR-HUB-APP-014 en el registro.
- **BR-HUB-APP-015** — el permiso `hub.app.<code>.access` desaparece con el `HubApp` vía BR-HUB-APP-015.
- **BR-HUB-APP-017** — complementaria: define el `code` como namespace estable y determinista del que este filtro deriva el nombre del permiso.
- **BR-HUB-APP-018** — añade la condición `isActive !== false` al filtro de esta regla; el filtro por permiso no cambia.

---

## BR-HUB-APP-017 — El `code` es el namespace: charset estricto y unicidad forzada en registro (`hub.app.<code>.access`)

| Campo     | Valor                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                            |
| Severidad | `blocking`                                                                                                          |
| Origen    | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/proposal.md                                  |

### Enunciado

El `code` de un `HubApp` es el namespace de la app satélite en IAM: de él se derivan determinísticamente el nombre del `IamBoundedContext` (= `code`) y el permiso dinámico (`hub.app.<code>.access`). Para que esos identificadores sean seguros, humano-legibles y no generen colisiones silenciosas, el sistema impone dos invariantes: (1) **charset estricto** — el `code` debe cumplir `^[a-z0-9-]+$` (solo minúsculas, dígitos y guiones; sin puntos, sin mayúsculas, sin unicode, sin underscore); el handler rechaza cualquier valor que no pase el regex con `BadRequestException` antes de abrir la transacción; (2) **unicidad de namespace** — antes de escribir las filas IAM, la transacción ejecuta un check de existencia explícito (dos `findIdByName` COMMITTED) sobre el nombre de BC y sobre el nombre del permiso `hub.app.<code>.access`; si alguno existe, lanza `ConflictException` y revierte la TX completa. El prefijo `hub.app.` en el nombre del permiso elimina cualquier posibilidad de colisión con permisos de BCs estáticos de la plataforma (p. ej. `hub.launchpad.access`, `iam.account.access`), a diferencia del formato anterior `<code>.access` que podía solaparse con nombres de BCs estáticos. La unicidad del `code` a nivel de `HubApp` / `OAuthApplication` (índice único en `o_auth_application.code`) sirve de serialización natural. No existe índice único de nombre en `iam_bounded_context` ni en `iam_permission` hoy (verificado); el guard explícito es el único mecanismo de unicidad de namespace IAM.

### Casos exhaustivos

| # | `code` recibido | Estado de IAM | Resultado |
| - | --------------- | ------------- | --------- |
| 1 | `facturacion` (válido) | sin BC ni permiso `facturacion` / `hub.app.facturacion.access` | Guard pasa; TX crea BC + permiso `hub.app.facturacion.access` |
| 2 | `Facturacion` (mayúscula) | cualquiera | `BadRequestException` antes de TX |
| 3 | `facturacion_v2` (underscore) | cualquiera | `BadRequestException` antes de TX |
| 4 | `facturacion.module` (punto) | cualquiera | `BadRequestException` antes de TX |
| 5 | `hub` (válido pero BC ya existe) | BC `hub` existe en IAM | `ConflictException` dentro de TX; rollback completo |
| 6 | `mipermiso` (válido pero `hub.app.mipermiso.access` ya existe) | permiso `hub.app.mipermiso.access` existe en IAM | `ConflictException` dentro de TX; rollback completo |
| 7 | `launchpad` (válido; `hub.app.launchpad.access` no existe aunque `hub.launchpad.access` sí) | `hub.launchpad.access` existe pero `hub.app.launchpad.access` no | Guard pasa (el prefijo `hub.app.` aisla el namespace); TX crea BC `launchpad` + permiso `hub.app.launchpad.access` |
| 8 | Dos registros concurrentes con `code = facturacion` (carrera) | sin BC ni permiso previo | Un registro gana (índice único en `o_auth_application.code`); el otro recibe error de DB y rollback |

### Implementa

- `backend/src/@app/hub/app/domain/hub-app-permission.ts:19-21` — `hubAppAccessPermissionName(code)`: devuelve `hub.app.${code}.access`; el prefijo garantiza aislamiento de namespace frente a BCs estáticos.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:64-74` — charset guard: `/^[a-z0-9-]+$/.test(code)` → `BadRequestException` si falla, antes de abrir TX.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:158-176` — guard de colisión de namespace: `findIdByName(code)` y `findIdByName(hubAppAccessPermissionName(code))` → `ConflictException` si alguno existe.

### Tests

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'charset guard — code must match ^[a-z0-9-]+$ > (charset) rejects code with ... — throws BadRequestException BEFORE opening TX'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'charset guard — code must match ^[a-z0-9-]+$ > (charset) accepts a valid lowercase-hyphen code'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'namespace-collision guard (D-collision) > (f) throws ConflictException and does NOT persist HubApp when BC name is taken'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'namespace-collision guard (D-collision) > (f) throws ConflictException and does NOT persist HubApp when permission name is taken'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > FIX-1 — charset guard: invalid code rejected before any row is written > rejects code "..." with BadRequestException — no rows in hub_app'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.2 — collision: pre-existing BC name causes atomic REJECTION > handler.main() rejects with ConflictException'`
- `backend/test/acceptance/hub/hub-per-app-access.e2e-spec.ts:'HUB — per-app IAM access permission (e2e) > 7.2 — collision: pre-existing BC name causes atomic REJECTION > the pre-created iam_bounded_context is still there (collider row untouched)'`

### Reglas relacionadas

- **BR-HUB-APP-012** — derogada por esta regla; describía el mismo invariante pero con permiso `<code>.access` (sin prefijo `hub.app.`).
- **BR-HUB-APP-014** — implementa ambas invariantes en runtime durante la provisión.
- **BR-HUB-APP-015** — al deprovisionar, el `code` liberado puede reutilizarse; el guard de la siguiente provisión garantiza que no exista colisión residual.
- **BR-HUB-APP-016** — el filtro de visibilidad usa `hubAppAccessPermissionName(a.code)` para derivar el nombre del permiso del mismo `code` que esta regla rige.
- **BR-HUB-APP-013** — la inmutabilidad de `code` que esa regla fuerza en el update preserva el invariante de namespace que esta regla establece en el registro.

---

## BR-HUB-APP-018 — Una HubApp desactivada no da acceso: sus clientes OAuth propios quedan inactivos y no aparece en el launchpad

| Campo     | Valor                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                            |
| Severidad | `blocking`                                                                                                          |
| Origen    | retro-documentada                                                                                                   |
| Trigger en | hub/app                                                                                                            |
| Efecto en | o-auth/client (`isActive`)                                                                                          |

### Enunciado

Una `HubApp` desactivada (`isActive = false`) no da acceso: sus clientes OAuth propios quedan inactivos (el inicio de sesión y la emisión de tokens fallan por BR-OAUTH-CLIENT-001) y la app no aparece en el launchpad; reactivarla devuelve ambas cosas. Una `HubApp` creada inactiva nace con sus clientes inactivos. Son «clientes propios» los `OAuthClient` vinculados por el pivot únicamente a la `OAuthApplication` de esa app; un cliente compartido con otra aplicación no se toca. El cambio de `HubApp.isActive` y el de sus clientes se confirman en una única transacción todo-o-nada. Los access tokens ya emitidos siguen siendo válidos hasta que caducan.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Se desactiva una app activa (`isActive` pasa de `true` a `false`) | HubApp y clientes propios quedan inactivos en una sola transacción; login y emisión de token fallan (`unauthorized_client`); la app desaparece del launchpad |
| 2 | Se reactiva una app inactiva (`false` → `true`) | HubApp y clientes propios vuelven a activos; login y emisión funcionan; la app reaparece en el launchpad para quien tenga `hub.app.<code>.access` |
| 3 | Se registra una app con `isActive: false` | El `OAuthClient` nace con `isActive: false`; la app no aparece en el launchpad |
| 4 | El cliente de la app está compartido con otra aplicación | El cliente compartido no se modifica; solo se cambian los clientes exclusivos de esta app |
| 5 | Se actualiza la app sin cambiar `isActive` (otro campo, o el mismo valor) | No se abre transacción ni se toca o-auth; solo se actualiza la HubApp |
| 6 | Falla la escritura de los clientes al desactivar | Rollback completo: la HubApp conserva su `isActive` anterior |
| 7 | Un access token se emitió antes de la desactivación | Sigue siendo válido hasta que caduca; no se revoca |
| 8 | Un refresh token de la app desactivada | La renovación falla por BR-OAUTH-CLIENT-001 (cliente emisor inactivo) |
| 9 | Una app inactiva y un usuario con su permiso `hub.app.<code>.access` | La app se omite del launchpad aunque tenga el permiso |

### Implementa

- `backend/src/@bridges/o-auth/application/ports/o-auth-application-provisioner.port.ts` — `OAuthProvisionInput.isActive` y el método `setActive` del puerto `IOAuthApplicationProvisioner`.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:122` — `provision` crea el `OAuthClient` con `isActive: input.isActive`.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:246` — `setActive`: exige transacción, filtra clientes propios con `filterOwnedClients` y actualiza `isActive` solo en ellos.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:123` — pasa `payload.isActive` a `provision`.
- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.ts:111` — si el delta de `Obj.diffAtomic` trae `isActive`, ejecuta la actualización de la HubApp y `setActive` en una única transacción Drizzle.
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:87` — omite las apps con `isActive === false`.

### Tests

- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'creates the OAuthClient with isActive taken from the input (inactive app => inactive client)'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'setActive() > deactivates the exclusively-owned clients inside the caller transaction'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'setActive() > reactivates with the requested value (isActive: true is propagated, not hardcoded)'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'setActive() > never touches a client shared with another application'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'setActive() > (guard) throws InternalServerErrorException when options.transaction is absent'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'provisioner receives isActive=%s from the payload'`
- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.spec.ts:'isActive propagation to the OAuth clients (BR-HUB-APP-018) > deactivating: updates the HubApp and flips the clients in ONE transaction'`
- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.spec.ts:'isActive propagation to the OAuth clients (BR-HUB-APP-018) > does NOT call setActive nor open a transaction when isActive is unchanged'`
- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.spec.ts:'isActive propagation to the OAuth clients (BR-HUB-APP-018) > rolls back: a setActive failure propagates out of the transaction callback'`
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.spec.ts:'(filter-5) omits an inactive app even when the caller holds its permission'`

### Reglas relacionadas

- **BR-OAUTH-CLIENT-001** — un cliente inactivo se trata como inexistente en todos los flujos; es el mecanismo que convierte `isActive = false` en corte de acceso.
- **BR-HUB-APP-014** — el registro provisiona el `OAuthClient`; esta regla fija con qué `isActive` nace.
- **BR-HUB-APP-015** — comparte con esta regla el guard de clientes compartidos (`filterOwnedClients`).
- **BR-HUB-APP-016** — el filtro del launchpad por permiso; esta regla le añade la condición `isActive !== false`.

---

## BR-HUB-APP-019 — El launchpad y los endpoints de preferencias requieren `hub.launchpad.access`, y el pivot `hub/app-account` no expone ningún transporte genérico

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `blocking`                                                                                         |
| Origen    | T-457 (cierre de las APIs genéricas del pivot `hub/app-account`; sucede a BR-HUB-APP-004)          |

### Enunciado

Los endpoints de lectura del launchpad (`hubGetApps`) y los endpoints de preferencias de usuario (`toggle-favorite`, `save-my-launchpad-layout`, `my-preferences`) están protegidos por el permiso `hub.launchpad.access`. Cualquier cuenta autenticada a la que se le asigne este permiso puede usar el launchpad; no se requieren permisos administrativos `hub.app.*`. Las operaciones administrativas de `hub/app` (create, update, delete) mantienen sus permisos `hub.app.*`. El pivot `hub/app-account` NO expone ningún transporte genérico (ni REST ni GraphQL): los únicos caminos hacia `HubAppAccount` son `toggle-favorite`, `save-my-launchpad-layout` y `my-preferences`, los tres bajo `hub.launchpad.access` y resolviendo la cuenta desde el JWT (BR-HUB-APP-ACCOUNT-001).

### Diagrama de cascada

```
Request → @Auth('hub.launchpad.access')
  │
  ├─ hubGetApps                → hub-get-apps.resolver.ts / hub-get-apps.controller.ts
  ├─ toggle-favorite           → hub-toggle-favorite-app.resolver.ts / .controller.ts
  ├─ save-my-launchpad-layout  → hub-save-my-launchpad-layout-app.resolver.ts / .controller.ts
  └─ my-preferences            → hub-my-preferences-app.resolver.ts / .controller.ts
        └─ únicos caminos hacia HubAppAccount (cuenta siempre desde el JWT)

Request → @Auth('hub.app.create/update/delete')
  └─ CRUD admin hub/app → inalterado

Pivot hub/app-account
  └─ sin controlador ni resolver genérico (excluido en app.module.yaml)
```

### Casos exhaustivos

| # | Rol / permisos del llamante | Endpoint                  | Resultado                                            |
| - | --------------------------- | ------------------------- | ---------------------------------------------------- |
| 1 | Cuenta con `hub.launchpad.access` | `hubGetApps` / `toggle-favorite` / `save-my-launchpad-layout` / `my-preferences` | Autorizado; retorna datos |
| 2 | Cuenta sin `hub.launchpad.access` ni `hub.app.*` | `hubGetApps` | 403 — no tiene el permiso de launchpad |
| 3 | Cuenta con `hub.launchpad.access` pero sin `hub.app.create` | `HubCreateApp` mutation | 403 — el CRUD admin sigue protegido |
| 4 | Cuenta con `hub.app.create` pero sin `hub.launchpad.access` | `hubGetApps` | 403 — el permiso admin no cubre el launchpad |
| 5 | Administrador con todos los permisos | Cualquier endpoint que exista | Autorizado en todos los casos |
| 6 | Cualquier llamante, incluido el Administrador | Operación genérica sobre `hub/app-account` (create, find, get, paginate, update, delete) | No existe: el pivot no registra controlador ni resolver, por lo que no hay ruta que autorizar |

### Implementa

- `backend/src/@api/hub/app/resolvers/hub-get-apps.resolver.ts:18` — `@Auth('hub.launchpad.access')` — protege la lectura del launchpad.
- `backend/src/@api/hub/app/resolvers/hub-toggle-favorite-app.resolver.ts:19` — `@Auth('hub.launchpad.access')`.
- `backend/src/@api/hub/app/resolvers/hub-save-my-launchpad-layout-app.resolver.ts:18` — `@Auth('hub.launchpad.access')`.
- `backend/src/@api/hub/app/resolvers/hub-my-preferences-app.resolver.ts:19` — `@Auth('hub.launchpad.access')`.
- `backend/src/@app/hub/hub.seed.ts:112` — seed del permiso `hub.launchpad.access`.
- `blueprint/hub/app.module.yaml` — el pivot `hub/app-account` excluye todas sus operaciones genéricas, y de ahí no se genera transporte.
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:22-28` — `sanitizeIncludes()` — strips `include` del QueryStatement para impedir eager-load de `OAuthApplication.secret` (mitigación de seguridad asociada al mismo endpoint).

### Tests

- `backend/src/@api/hub/hub-account-isolation.spec.ts:'has no app-account controller'`
- `backend/src/@api/hub/hub-account-isolation.spec.ts:'has no app-account resolver'`

### Reglas relacionadas

- **BR-HUB-APP-004** — regla derogada por esta; añadía además el CRUD genérico del pivot, que ya no existe.
- **BR-HUB-APP-ACCOUNT-001** — los endpoints de preferencias son seguros porque combinan `hub.launchpad.access` con `@CurrentAccount()`, y ahora son el único camino hacia el pivot.
- **BR-HUB-APP-009**, **BR-HUB-APP-006**, **BR-HUB-APP-003** — complementarias: definen la operación de registro/provisión OAuth que sigue protegida por sus propios permisos admin.
- **BR-HUB-APP-011** — define el filtro de visibilidad server-side que se aplica DESPUÉS de que esta regla autorice el acceso al endpoint.
