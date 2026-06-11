---
bounded_contexts:
  - hub
  - o-auth
aggregates:
  - hub/app
  - o-auth/application
  - o-auth/client
  - o-auth/application-client
last_updated: 2026-06-10
keywords:
  - app satélite
  - satellite app
  - provisión OAuth
  - OAuth provisioning
  - transacción atómica
  - atomic transaction
  - dueño único
  - single owner
  - secret de un solo envío
  - one-time secret
  - credential bundle
  - applicationId
  - HubApp
  - OAuthApplication
  - OAuthClient
  - autorización
  - authorization code
  - dashboard
  - hub.dashboard.access
  - acceso al dashboard
  - dashboard access
  - reorder input bounds
  - límite de entrada reorder
paths:
  - backend/src/@app/hub/app/application/create/**
  - backend/src/@app/hub/app/application/get/**
  - backend/src/@app/hub/app/application/toggle-favorite/**
  - backend/src/@app/hub/app/application/reorder-apps/**
  - backend/src/@app/hub/app/application/my-preferences/**
  - backend/src/@bridges/o-auth/application/adapters/**
  - backend/src/@bridges/o-auth/application/ports/**
  - backend/src/@api/hub/app/resolvers/**
  - backend/src/@app/hub/hub.seed.ts
  - backend/test/hub-app-provisioning.e2e-spec.ts
  - frontend/src/app/domains/admin/bounded-contexts/hub/app/**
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

---

## BR-HUB-APP-001 — Provisión OAuth atómica al registrar un HubApp

| Campo     | Valor                                                                               |
| --------- | ----------------------------------------------------------------------------------- |
| Estado    | `active`                                                                            |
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
- `backend/src/@bridges/o-auth/application/adapters/validate-redirect-uri.ts:18-49` — validación de `redirectUri`: requerida, parseable como URL, esquema `http`/`https`, sin fragmento `#`.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:47-102` — orquesta las tres escrituras de `o-auth` (application → client → pivot) recibiendo la transacción vía `repositoryOptions.transaction`.

### Tests

- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(a) persists HubApp and calls provisioner inside the same transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(b) rolls back when provisioner throws — HubApp NOT persisted after rollback'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(c) rejects a non-absolute redirectUri before opening the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(c) rejects a redirectUri with a fragment before opening the transaction'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(c) throws InternalServerErrorException when APP_URL is missing before opening the transaction'`
- `backend/src/@bridges/o-auth/application/adapters/validate-redirect-uri.spec.ts:'accepts https://example.com/callback'` (y test.each de validCases)
- `backend/src/@bridges/o-auth/application/adapters/validate-redirect-uri.spec.ts:'rejects /relative/path'` (y test.each de invalidCases)
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 / 7.2 — happy path: register a HubApp end-to-end > 7.1 — HubApp row exists in the DB'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 — rollback: mid-sequence failure leaves NO rows > NO HubApp row with ROLLBACK_APP_ID was committed (real rollback)'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 — rollback: mid-sequence failure leaves NO rows > NO OAuthApplication row with ROLLBACK_APPLICATION_ID was committed (real rollback)'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-005** — la `redirect_uri` que H1 persiste en `OAuthClient.redirect` es la misma que esta regla valida en `/authorize` (coincidencia exacta, anti open-redirect). H1 escribe el valor; BR-OAUTH-AUTHCODE-005 lo valida en runtime.
- **BR-OAUTH-HUBSESSION-002** — el mismo `redirect` persiste como base del `post_logout_redirect_uri` same-origin check en logout. H1 escribe el valor; BR-OAUTH-HUBSESSION-002 lo consume en runtime.
- **BR-HUB-APP-002** — complementaria: define que el handler de H1 es la ÚNICA ruta de provisión.
- **BR-HUB-APP-003** — complementaria: define que el `secret` generado en esta transacción se expone una sola vez.

---

## BR-HUB-APP-002 — El create-app del HUB es el único dueño de la provisión OAuth de satélites

| Campo     | Valor                                                                               |
| --------- | ----------------------------------------------------------------------------------- |
| Estado    | `active`                                                                            |
| Severidad | `blocking`                                                                          |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-oauth-provisioning/proposal.md          |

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

---

## BR-HUB-APP-003 — El secret de OAuthApplication se genera en backend y se expone una sola vez

| Campo     | Valor                                                                               |
| --------- | ----------------------------------------------------------------------------------- |
| Estado    | `active`                                                                            |
| Severidad | `blocking`                                                                          |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-oauth-provisioning/proposal.md          |

### Enunciado

`OAuthApplication.secret` se autogenera en el backend durante la provisión (`generateApplicationSecret()`: 32 bytes aleatorios codificados como 64 caracteres hex) y se incluye **una sola vez** en el `credential bundle` de la respuesta de creación del `HubApp` (`{ hubServerUrl, code, secret, redirectUri }`). El frontend lo muestra en un diálogo de muestra-única con un bloque `.env` listo para copiar. Ningún camino de lectura del HUB (`hubFindAppById`, `hubGetApps`, `hubPaginateApps`) selecciona el campo `secret` de `OAuthApplication`; la query GraphQL de creación es la única que incluye el sub-campo `credentials { secret }`.

### Casos exhaustivos

| # | Operación                                                        | `secret` devuelto                                         |
| - | ---------------------------------------------------------------- | --------------------------------------------------------- |
| 1 | `mutation HubCreateApp` (primera y única vez)                     | Presente en `credentials.secret` del response             |
| 2 | `query HubFindAppById` / `HubGetApps` / `HubPaginateApps`        | `secret` no seleccionado; `credentials` es `null`         |
| 3 | `mutation HubUpdateAppById` / `HubUpdateApps`                    | `secret` no devuelto; `credentials` no en el campo `fields` |
| 4 | Segunda llamada a `HubCreateApp` con el mismo código             | Falla por BR-HUB-APP-001 (unicidad de código en OAuthApplication) antes de generar un segundo secret |

### Implementa

- `backend/src/@bridges/o-auth/application/adapters/generate-application-secret.ts:16-18` — `generateApplicationSecret()`: `randomBytes(32).toString('hex')` — 64 caracteres hex, criptográficamente seguros.
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:56` — invocación de `generateApplicationSecret()` dentro del adapter; el secret forma parte del bundle devuelto al handler.
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.ts:128-139` — construcción del `credentials` en el objeto plano de respuesta; `credentialBundle` tiene el secret solo en el camino create.
- `frontend/src/app/domains/admin/bounded-contexts/hub/app/data-access/app.graphql.ts:63-80` — `createMutation` incluye `credentials { hubServerUrl code secret redirectUri }`; ninguna otra query o mutación del archivo lo hace.
- `frontend/src/app/domains/admin/bounded-contexts/hub/app/features/app-list.component.ts:271-282` — `lastCredentials` signal + `envBlock()` que construye el bloque `.env`; solo se establece tras el create (línea 360-363).

### Tests

- `backend/src/@bridges/o-auth/application/adapters/generate-application-secret.spec.ts:'should return exactly 64 characters (32 bytes hex-encoded)'`
- `backend/src/@bridges/o-auth/application/adapters/generate-application-secret.spec.ts:'should return only hex characters (0-9, a-f)'`
- `backend/src/@bridges/o-auth/application/adapters/generate-application-secret.spec.ts:'should return different secrets on successive calls (non-deterministic without seed)'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'should call OAuthCreateApplicationHandler with the generated secret and correct payload'`
- `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts:'should return the bundle with applicationId, code, secret, and redirectUri'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(d) returns the HubApp with one-time credentials bundle'`
- `backend/src/@app/hub/app/application/create/hub-create-app.handler.spec.ts:'(d) credentials bundle survives JSON serialization (guard against @Format stripping)'`
- `backend/test/hub-app-provisioning.e2e-spec.ts:'7.1 / 7.2 — happy path: register a HubApp end-to-end > 7.1 — response carries a one-time credential bundle that survives @Format serialization'`

### Reglas relacionadas

- **BR-HUB-APP-001** — la generación del secret ocurre dentro de la transacción atómica de provisión.
- **BR-HUB-APP-002** — el secret solo se genera porque esta regla asegura que hay una única ruta de provisión.

---

## BR-HUB-APP-004 — El dashboard y los endpoints de preferencias requieren `hub.dashboard.access`

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `blocking`                                                                                         |
| Origen    | openspec/changes/archive/2026-06-10-add-hub-app-favorites/proposal.md                             |

### Enunciado

Los endpoints de lectura del dashboard (`hubGetApps`) y los endpoints de preferencias de usuario (`toggle-favorite`, `reorder-apps`, `my-preferences`) están protegidos por el permiso `hub.dashboard.access`. Cualquier cuenta autenticada a la que se le asigne este permiso puede usar el dashboard; no se requieren permisos administrativos `hub.app.*`. Las operaciones administrativas de `hub/app` (create, update, delete) y el CRUD generado del pivot `hub/app-account` mantienen sus permisos `hub.app.*` / `hub.app-account.*` sin cambios.

### Diagrama de cascada

```
Request → @Auth('hub.dashboard.access')
  │
  ├─ hubGetApps        → hub-get-apps.resolver.ts / hub-get-apps.controller.ts
  ├─ toggle-favorite   → hub-toggle-favorite-app.resolver.ts / .controller.ts
  ├─ reorder-apps      → hub-reorder-apps-app.resolver.ts / .controller.ts
  └─ my-preferences    → hub-my-preferences-app.resolver.ts / .controller.ts

Request → @Auth('hub.app.create/update/delete')
  └─ CRUD admin hub/app → inalterado

Request → @Auth('hub.app-account.*')
  └─ CRUD pivot hub/app-account → inalterado
```

### Casos exhaustivos

| # | Rol / permisos del llamante | Endpoint                  | Resultado                                            |
| - | --------------------------- | ------------------------- | ---------------------------------------------------- |
| 1 | Cuenta con `hub.dashboard.access` | `hubGetApps` / `toggle-favorite` / `reorder-apps` / `my-preferences` | Autorizado; retorna datos |
| 2 | Cuenta sin `hub.dashboard.access` ni `hub.app.*` | `hubGetApps` | 403 — no tiene el permiso de dashboard |
| 3 | Cuenta con `hub.dashboard.access` pero sin `hub.app.create` | `HubCreateApp` mutation | 403 — el CRUD admin sigue protegido |
| 4 | Cuenta con `hub.app.create` pero sin `hub.dashboard.access` | `hubGetApps` | 403 — el permiso admin no cubre el dashboard |
| 5 | Administrador con todos los permisos | Cualquier endpoint        | Autorizado en todos los casos                        |

### Implementa

- `backend/src/@api/hub/app/resolvers/hub-get-apps.resolver.ts:15` — `@Auth('hub.dashboard.access')` — protege la lectura del dashboard.
- `backend/src/@api/hub/app/resolvers/hub-toggle-favorite-app.resolver.ts:19` — `@Auth('hub.dashboard.access')`.
- `backend/src/@api/hub/app/resolvers/hub-reorder-apps-app.resolver.ts:18` — `@Auth('hub.dashboard.access')`.
- `backend/src/@api/hub/app/resolvers/hub-my-preferences-app.resolver.ts:19` — `@Auth('hub.dashboard.access')`.
- `backend/src/@app/hub/hub.seed.ts:109-113` — seed del permiso `hub.dashboard.access` (id `c3a8f2d1-4e7b-4a0c-9b6e-8d5f2e1a3c7b`).
- `backend/src/@app/hub/app/application/get/hub-get-apps.handler.ts:22-28` — `sanitizeIncludes()` — strips `include` del QueryStatement para impedir eager-load de `OAuthApplication.secret` (mitigación de seguridad asociada al mismo endpoint).

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-001** — los endpoints de preferencias son seguros precisamente porque combinan `hub.dashboard.access` con `@CurrentAccount()` (sin posibilidad de acceder a otra cuenta).
- **BR-HUB-APP-001**, **BR-HUB-APP-002**, **BR-HUB-APP-003** — complementarias: definen la operación de registro/provisión OAuth que sigue protegida por sus propios permisos admin.

---

## BR-HUB-APP-005 — El input de `reorder-apps` está acotado: máx 200 entradas, sin duplicados, UUIDs válidos

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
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

- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.ts:23` — `const MAX_REORDER_LENGTH = 200;` — constante del límite.
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.ts:44-48` — guard de longitud: lanza `BadRequestException` si `appIds.length > MAX_REORDER_LENGTH`.
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.ts:50-53` — guard de duplicados: `new Set(appIds).size !== appIds.length` → `BadRequestException`.
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.ts:55-59` — guard de formato UUID: `UUID_RE.test(id)` sobre todas las entradas → `BadRequestException` si alguna falla.

### Tests

- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.spec.ts:'FIX 5 — input hardening > rejects arrays longer than 200 with BadRequestException'`
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.spec.ts:'FIX 5 — input hardening > rejects arrays with duplicate appIds with BadRequestException'`
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.spec.ts:'FIX 5 — input hardening > rejects arrays with non-UUID entries with BadRequestException'`
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.spec.ts:'FIX 5 — input hardening > accepts a valid list of 200 entries without throwing'`
- `backend/src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler.spec.ts:'handles an empty appIds list without calling create or update'`

### Reglas relacionadas

- **BR-HUB-APP-ACCOUNT-002** — los guards se ejecutan antes del loop de upsert que esta regla describe; son una precondición de su idempotencia segura.
- **BR-HUB-APP-ACCOUNT-001** — los guards protegen la integridad sin depender del `accountId` del cliente (el `accountId` sigue siendo `currentAccount.id`).
