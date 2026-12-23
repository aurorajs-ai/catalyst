---
bounded_contexts:
  - o-auth
  - hub
aggregates:
  - o-auth/application
  - hub/app
last_updated: 2026-12-23
keywords:
  - cliente confidencial
  - confidential client
  - secret hasheado
  - bcrypt hash
  - enmascarado
  - masked secret
  - bcrypt.compare
  - tipo password
  - password type
  - idempotencia del seeder
  - seeder idempotency
  - migración de secretos
  - secret migration
  - masked overwrite guard
  - guarda contra sobreescritura enmascarada
  - OAuthApplication
  - autenticación de cliente
  - client authentication
  - invalid_client
  - dummy compare
  - timing equalization
  - cliente público
  - public client
  - tokenEndpointAuthMethod
  - PKCE
paths:
  - blueprint/o-auth/application.module.yaml
  - backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts
  - backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.ts
  - backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts
  - backend/src/@app/o-auth/application/application/find/**
  - backend/src/@app/o-auth/application/application/get/**
  - backend/src/@app/o-auth/application/application/paginate/**
  - backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts
  - backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts
  - backend/src/@api/o-auth/o-auth-central-application.initializer.ts
  - backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts
  - backend/src/@app/o-auth/shared/functions/o-auth-identify-client.function.ts
  - backend/src/@app/o-auth/shared/functions/o-auth-parse-basic-auth.function.ts
  - backend/src/@app/o-auth/application/shared/functions/o-auth-assert-confidential-application-has-secret.function.ts
---

# Reglas de OAuthApplication

> **Glosario**:
>
> - **`OAuthApplication`**: entidad del bounded context `o-auth` que representa una aplicación cliente registrada (portadora del `client_id` público, del `tokenEndpointAuthMethod` y, solo si es confidencial, del `secret` bcrypt-hasheado).
> - **`type: 'password'`**: tipo de campo Aurora que activa hashing en escritura (vía `@ApplySchema`) y enmascarado en lectura (vía `@Format`). Se comporta igual que `IamUser.password`.
> - **`@ApplySchema`**: decorador Aurora en los handlers de escritura (`OAuthCreateApplicationHandler`, `OAuthUpdateApplicationByIdHandler`) que aplica el pipeline del field schema al payload antes de persistir. Para campos de tipo `password`, llama al handler bcrypt (coste 10).
> - **`@Format`**: decorador Aurora en los handlers de lectura (find, find-by-id, get, paginate) que enmascara los campos de tipo `password` a `undefined` antes de serializar la respuesta.
> - **`Obj.diff`**: utilidad Aurora que compara payload vs. registro persistido y devuelve solo las claves que cambian. Un campo cuyo valor en el payload es `undefined` (resultado del enmascarado) no aparece en el diff y, por tanto, no se escribe.
> - **dummy compare**: comparación bcrypt contra un hash fijo sin preimage conocido, ejecutada en el camino "aplicación no encontrada" para igualar el tiempo de respuesta con el camino "secreto incorrecto" y evitar ataques de temporización que revelarían si un `code` existe.
> - **Seeder de arranque**: `OAuthBootstrapSeeder` solo siembra cuando `o_auth_application` está vacía: la aplicación `aurora` como cliente confidencial (`CLIENT_SECRET_BASIC`, con el hash de `OAUTH_APPLICATION_SECRET`), su cliente `AUTHORIZATION_CODE` y el pivote. No reconcilia ningún secret; a las bases existentes las lleva a esa forma la migración de datos `o-auth-confidential-central-application`, y `OAuthCentralApplicationInitializer` guarda el hash que falta.

---

## BR-OAUTH-APPLICATION-002 — El método de autenticación declarado en `OAuthApplication.tokenEndpointAuthMethod` decide si el token endpoint y la revocación exigen secreto: `NONE` se identifica solo con `client_id`; `CLIENT_SECRET_BASIC` exige HTTP Basic con secreto bcrypt

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |

### Enunciado

La autenticación de un cliente en `POST /o-auth/token` y `POST /o-auth/revoke` sigue **solo** el `tokenEndpointAuthMethod` declarado en su `OAuthApplication`; nada se infiere de lo que la petición trae. Una aplicación `NONE` (cliente público) se identifica con `client_id` en el cuerpo y no presenta secreto: si manda credenciales Basic, es `invalid_client`. Una aplicación `CLIENT_SECRET_BASIC` (cliente confidencial) exige HTTP Basic con un secreto que supere `bcrypt.compare`; una identificación solo por cuerpo, un secreto incorrecto, un secreto almacenado nulo y un `client_id` desconocido fallan todos con el mismo `invalid_client`, tras una comparación bcrypt (contra un hash ficticio cuando no hay nada que comparar) para igualar el coste.

### Casos exhaustivos

| #  | Método declarado | Identificación en la petición | Resultado |
| -- | ---------------- | ----------------------------- | --------- |
| 1  | `NONE` | `client_id` en el cuerpo, sin cabecera `Authorization` | Cliente autenticado; no se ejecuta ninguna comparación de secreto |
| 2  | `NONE` | Cabecera `Authorization: Basic` (cualquier secreto) | `invalid_client` (401); no se ejecuta bcrypt |
| 3  | `CLIENT_SECRET_BASIC` | Basic con el secreto correcto | Cliente autenticado |
| 4  | `CLIENT_SECRET_BASIC` | Basic con secreto incorrecto | `invalid_client` tras `bcrypt.compare` real |
| 5  | `CLIENT_SECRET_BASIC` | Solo `client_id` en el cuerpo, sin Basic | `invalid_client` tras dummy compare |
| 6  | `CLIENT_SECRET_BASIC` con `secret` almacenado `null` | Basic | `invalid_client` tras dummy compare; el resultado del compare ficticio nunca se confía, aunque dé `true` |
| 7  | Aplicación inexistente (`code` desconocido) | Cualquiera | `invalid_client` tras dummy compare; indistinguible del caso 4 |
| 8  | Cualquiera | Sin Basic ni `client_id`, o Basic malformado (sin esquema `Basic`, sin `:`) | El transporte entrega `clientId` vacío y el handler responde `invalid_client` antes de consultar la aplicación |
| 9  | Cualquiera | Parámetro `client_secret` en el cuerpo | Se ignora: nunca se lee (RFC 6749 §2.3 admite un único método por petición); la petición se evalúa como solo-cuerpo |
| 10 | Cualquiera | Cabecera Basic y `client_id` en el cuerpo a la vez | Gana la cabecera Basic |
| 11 | Alta o edición de aplicación | `CLIENT_SECRET_BASIC` (explícito u omitido, por ser el valor por defecto de la columna) y resultado final sin `secret` | 400 `o-auth.application.Errors.SecretRequired`; no se persiste nada |
| 12 | Alta o edición de aplicación | `NONE` sin `secret` | Aceptada |
| 13 | Edición de aplicación | Se evalúa el estado RESULTANTE (valor presentado si lo hay, si no el almacenado) | Cambiar una `NONE` sin secreto a `CLIENT_SECRET_BASIC` sin aportar secreto se rechaza; renombrar una confidencial que ya guarda secreto se acepta; pasar una confidencial a `NONE` sin secreto se acepta |
| 14 | `/authorize` y `/logout` | Identifican al cliente por `client_id` sin secreto (canal público) | El método declarado no interviene; esta regla no los alcanza |

### Implementa

- `backend/src/@app/o-auth/shared/functions/o-auth-identify-client.function.ts:14` — `oAuthIdentifyClient`: mapeo puro de transporte; Basic si hay cabecera (`clientAuthMethod: 'basic'`), si no `client_id` del cuerpo sin secreto (`'none'`); nunca lee `client_secret`.
- `backend/src/@app/o-auth/shared/functions/o-auth-parse-basic-auth.function.ts:10` — decodifica Basic; cabecera ausente, esquema distinto o sin `:` devuelve `clientId` vacío.
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts:49` — `oAuthAuthenticateApplication`: único punto de decisión; rama not-found (55-58), rama `NONE` (60-63), rama confidencial sin Basic (65-68), compare con secreto o hash ficticio (70-77).
- `backend/src/@api/o-auth/flows/controllers/o-auth-create-token.controller.ts:59` — `oAuthIdentifyClient` en el token endpoint.
- `backend/src/@api/o-auth/flows/controllers/o-auth-revoke-token.controller.ts:55` — `oAuthIdentifyClient` en la revocación.
- `backend/src/@app/o-auth/flows/application/create-token/o-auth-create-token.handler.ts:41` — `clientId` vacío es `invalid_client` en todo grant; solo se comprueba `clientId`, porque un cliente público no tiene secreto.
- `backend/src/@app/o-auth/flows/application/revoke-token/o-auth-revoke-token.handler.ts:30` — misma comprobación de presencia en la revocación.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts:53` — grant `refresh_token` autentica por método declarado.
- `backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts:89` — grant `authorization_code` autentica por método declarado (vía `oAuthResolveApplicationClient`, llamado desde `o-auth-create-token-authorization-code.service.ts:86`).
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.ts:41` — revocación autentica por método declarado.
- `backend/src/@app/o-auth/application/shared/functions/o-auth-assert-confidential-application-has-secret.function.ts:13` — rechaza el estado resultante confidencial sin secreto.
- `backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.ts:29` — aplica la aserción en el alta.
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:37` — aplica la aserción sobre el estado resultante en la edición.
- `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts:34` — `tokenEndpointAuthMethod` enum `NONE | CLIENT_SECRET_BASIC`, no nulo.
- `blueprint/o-auth/application.module.yaml` — declaración del campo y de `secret` nullable.

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'NONE: identifies the client by client_id alone and never compares a secret'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'NONE: rejects a request that presents HTTP Basic credentials with invalid_client'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'CLIENT_SECRET_BASIC: rejects a body-only identification with invalid_client after a dummy compare'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'CLIENT_SECRET_BASIC with a null stored secret: invalid_client through a dummy compare, never a thrown Error'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'CLIENT_SECRET_BASIC with a null stored secret: refused even when the dummy compare resolves true'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'unknown code with a body-only identification: invalid_client through a dummy compare'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(b) throws InvalidClientError when bcrypt.compare returns false (wrong plaintext)'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-create-token.controller.spec.ts:'identifies a public client by the client_id form parameter when there is no Authorization header'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-create-token.controller.spec.ts:'never reads a client_secret form parameter'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-create-token.controller.spec.ts:'lets the Basic header win over a client_id form parameter'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-revoke-token.controller.spec.ts:'never reads a client_secret form parameter'`
- `backend/src/@app/o-auth/flows/application/create-token/o-auth-create-token.handler.spec.ts:'throws InvalidClientError when clientId is empty'`
- `backend/src/@app/o-auth/flows/application/create-token/o-auth-create-token.handler.spec.ts:'does NOT reject an empty client secret: a public client has none (RFC 6749 §2.3.1)'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts:'rejects a public client that presents Basic credentials, before touching the token'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'rejects a public client that presents Basic credentials without consuming the code'`
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.spec.ts:'revokes its own refresh token with the client_id alone and no secret'`
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.spec.ts:'rejects a public client that presents Basic credentials and revokes nothing'`
- `backend/src/@app/o-auth/application/shared/functions/o-auth-assert-confidential-application-has-secret.function.spec.ts:'treats an omitted method as CLIENT_SECRET_BASIC (the column default)'`
- `backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.spec.ts:'rejects CLIENT_SECRET_BASIC without a secret and persists nothing'`
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.spec.ts:'rejects switching a public (NONE, no secret) application to CLIENT_SECRET_BASIC without a secret'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'refreshes and revokes with only its client_id'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'refuses client credentials presented through Authorization (NONE declares no secret)'`

### Reglas relacionadas

- **BR-OAUTH-APPLICATION-004** — complementaria: cómo se persiste, enmascara y compara el secreto cuando existe.
- **BR-OAUTH-APPLICATION-001** — derogada; esta regla recoge su dummy compare y lo extiende al método declarado.
- **BR-OAUTH-AUTHCODE-003** — el canje del código autentica al cliente por esta regla antes de comprobar el binding.
- **BR-OAUTH-AUTHCODE-004** — PKCE S256 es lo que protege el canje de un cliente público, que no tiene secreto.
- **BR-OAUTH-REFRESHTOKEN-002** — la rotación con revocación de la cadena es lo que hace seguro el refresh de un cliente público.

---

## BR-OAUTH-APPLICATION-004 — El secret de OAuthApplication se persiste con hash bcrypt, se enmascara y solo se compara; el seeder crea `aurora` como cliente confidencial con el secreto del entorno

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | `openspec/changes/archive/2026-12-23-adopt-full-bff-browser-session/proposal.md` |

### Enunciado

Sucesora de **BR-OAUTH-APPLICATION-003**. Cuando una `OAuthApplication` tiene `secret`, se guarda **siempre** como hash bcrypt (coste 10), se enmascara a `undefined` en toda lectura y solo se compara con `bcrypt.compare`. Una aplicación `NONE` no tiene `secret`. Cambia el arranque: con la tabla de aplicaciones vacía, el seeder crea `aurora` como cliente confidencial (`CLIENT_SECRET_BASIC`) con el hash de `OAUTH_APPLICATION_SECRET`. En modo `local-provider`, el backend no arranca sin `OAUTH_APPLICATION_CODE` y `OAUTH_APPLICATION_SECRET`, y guarda el hash en una `aurora` confidencial que aún no tiene secret. El arranque nunca sustituye un secret guardado.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Alta de aplicación `CLIENT_SECRET_BASIC` con `secret` | Se guarda `$2b$10$...`; el texto en claro no llega a la base de datos |
| 2 | Edición con un secret nuevo | Se guarda el hash nuevo; el anterior deja de autenticar |
| 3 | Edición sin secret (el formulario omite el campo) | El delta no lo incluye; el hash guardado queda intacto |
| 4 | Alta o edición de aplicación `NONE` sin `secret` | Se guarda `secret = null`; ninguna ruta lo compara |
| 5 | Lectura (find, find-by-id, get, paginate, delete) | `secret === undefined` en la respuesta |
| 6 | Autenticación con secret guardado | `bcrypt.compare`: coincide, autenticado; no coincide, `invalid_client` (BR-OAUTH-APPLICATION-002) |
| 7 | Consulta sobre `secret` en `where`, `order` o `aggregation` | Rechazada o sin fuga |
| 8 | Seeder habilitado, tabla vacía y `OAUTH_APPLICATION_SECRET` con valor | Crea en una transacción `aurora` confidencial, el cliente `AUTHORIZATION_CODE` y el pivote |
| 9 | Seeder habilitado, tabla vacía y sin `OAUTH_APPLICATION_SECRET` | No siembra nada y deja un aviso |
| 10 | Seeder con alguna aplicación existente | No escribe nada, sea cual sea el secreto del entorno |
| 11 | El seeder falla a mitad de la siembra | La transacción deshace todo; el error se registra y el seeder no impide arrancar |
| 12 | Modo `local-provider` sin `OAUTH_APPLICATION_CODE` o sin `OAUTH_APPLICATION_SECRET` | El backend no arranca y el error nombra la variable |
| 13 | Modo `local-provider`, `aurora` confidencial y sin secret (el estado que deja la migración) | El arranque guarda el hash de `OAUTH_APPLICATION_SECRET`, también en producción |
| 14 | Modo `local-provider` y `aurora` con secret, aunque difiera del entorno | No se sustituye |
| 15 | `aurora` pública o inexistente | El inicializador no escribe nada |
| 16 | Modo distinto de `local-provider` | El inicializador no exige variables ni escribe |

### Implementa

- `blueprint/o-auth/application.module.yaml` — `secret` declarado `type: password`, nullable.
- `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts:40` — hace efectivos `@ApplySchema` y `@Format`.
- `backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.ts:23` — hashea en el alta.
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:23` — hashea en la edición.
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:48` — `Obj.diffAtomic` excluye `secret: undefined`.
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts:70` — única comparación del secret.
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:71-114` — puerta de tabla vacía, secreto del entorno y transacción única.
- `backend/src/@api/o-auth/o-auth-central-application.initializer.ts:48-93` — variables obligatorias y hash del secret que falta, bajo un bloqueo entre instancias.

### Tests

- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'seeds aurora as a confidential application with the secret of the environment'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'writes nothing, whatever secret the environment holds now'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'writes the application, the client and the pivot inside ONE transaction'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'swallows a seeding failure so the application still boots'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'stores the bcrypt hash of the secret, hashed exactly once'`
- `backend/src/@api/o-auth/o-auth-central-application.initializer.spec.ts:'stores the bcrypt hash in a confidential aurora that has no secret'`
- `backend/src/@api/o-auth/o-auth-central-application.initializer.spec.ts:'never replaces a stored secret, also when it differs from the environment'`
- `backend/src/@api/o-auth/o-auth-central-application.initializer.spec.ts:'writes nothing to a public aurora'`
- `backend/src/@api/o-auth/o-auth-central-application.initializer.spec.ts:'writes nothing when there is no aurora'`
- `backend/test/acceptance/o-auth/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 1 — aurora is a confidential client that stores the hash of its secret'`
- `backend/test/acceptance/o-auth/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 3 — second boot issues NO DB write (application and client rows unchanged)'`
- `backend/test/acceptance/o-auth/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 5 — the upgrade makes a public aurora confidential and changes no other application'`
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.spec.ts:'(D6-a) updating name without touching secret — service must NOT receive secret in the delta'`
- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts:'vector 4 (iLike prefix oracle): a correct and an incorrect prefix must be indistinguishable'`

### Reglas relacionadas

- **BR-OAUTH-APPLICATION-003** — regla derogada que esta sucede; su seeder creaba `aurora` como cliente público sin secret.
- **BR-OAUTH-APPLICATION-002** — el método declarado decide si el secret se exige y se compara.
- **BR-OAUTH-BROWSERSESSION-001** — `aurora` es confidencial porque su backend guarda los tokens del navegador.
- **BR-HUB-APP-003** — entrega única del secret en claro a los satélites.
