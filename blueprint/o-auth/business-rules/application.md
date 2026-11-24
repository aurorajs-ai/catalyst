---
bounded_contexts:
  - o-auth
  - hub
aggregates:
  - o-auth/application
  - hub/app
last_updated: 2026-10-02
keywords:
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
> - **Seeder de arranque**: `OAuthBootstrapSeeder` solo siembra cuando `o_auth_application` está vacía: la aplicación `aurora` como cliente público (`NONE`, sin secret), su cliente `AUTHORIZATION_CODE` y el pivote. No genera ni reconcilia ningún secret; las bases existentes las lleva a esa forma la migración de datos `spa-public-client`.

---

## BR-OAUTH-APPLICATION-001 — El secret de OAuthApplication se persiste bcrypt-hasheado, se enmascara en lectura y solo se compara, nunca se devuelve legible

| Campo     | Valor                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                            |
| Severidad | `blocking`                                                                                          |
| Origen    | openspec/changes/archive/2026-06-11-add-oauth-application-secret-hashing/proposal.md               |

### Enunciado

El campo `secret` de `OAuthApplication` se persiste **siempre** como un hash bcrypt (coste 10, mediante el type handler `password` de `@ApplySchema` en los handlers de escritura), se **enmascara** a `undefined` en toda ruta de lectura (mediante `@Format`), y solo se **compara** — nunca se devuelve legible. La única entrega del plaintext es el credential bundle one-time del registro (BR-HUB-APP-003). Toda autenticación de cliente usa `bcrypt.compare(presentedPlaintext, storedHash)`; el camino "aplicación no encontrada" ejecuta un dummy compare para igualar el timing. El seeder es idempotente: usa `bcrypt.compare` para detectar deriva antes de escribir, de modo que un segundo arranque con el hash ya correcto no reescribe. Secretos previos almacenados en plaintext (antes del cambio) dejan de autenticar: `bcrypt.compare` contra un valor no-hash devuelve false; la única ruta de migración es el re-registro o el reconcile-on-boot del seeder para la app central.

### Diagrama de cascada

```
Escritura (create/update):
  payload.secret (plaintext)
    │
    ▼ @ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' | 'update' })
    │  → password type handler: bcrypt.hash(plaintext, 10)
    ▼
  o_auth_application.secret = '$2b$10$...'  (hash en DB)

Lectura (find/find-by-id/get/paginate):
  o_auth_application.secret = '$2b$10$...'
    │
    ▼ @Format(OAuthApplicationFieldSchema)
    │  → password type handler: secret → undefined
    ▼
  response.secret = undefined  (enmascarado, fuera del JSON)

Autenticación de cliente (todo grant):
  args.clientSecret (plaintext presentado)  +  application.secret (hash en DB)
    │
    ▼ bcrypt.compare(clientSecret, storedHash)
    ├── true  → autenticado → continúa el grant
    └── false → throw InvalidClientError

Camino not-found (timing equivalence):
  código no existe
    │
    ▼ bcrypt.compare(clientSecret, DUMMY_BCRYPT_HASH)  (work done ≈ camino real)
    ▼ throw InvalidClientError  (indistinguible de wrong-secret)

Seeder (reconcile-on-boot):
  existing.secret (hash en DB)  +  BOOTSTRAP_OAUTH_APP_SECRET (plaintext)
    │
    ▼ bcrypt.compare(plaintext, storedHash)
    ├── true  → sin escritura (idempotente)
    └── false → updateApplicationByIdHandler.main({ secret: plaintext })
                  │
                  ▼ @ApplySchema hashea plaintext → actualiza hash en DB
```

### Casos exhaustivos

| # | Operación | Payload / Condición | Resultado |
| - | --------- | ------------------- | --------- |
| 1 | create via `OAuthCreateApplicationHandler` | `secret: 'plaintext'` | persiste `$2b$10$...` (hash bcrypt); plaintext nunca en DB |
| 2 | update via `OAuthUpdateApplicationByIdHandler` con secret nuevo | `secret: 'new-plaintext'` | persiste nuevo hash bcrypt; el hash anterior deja de funcionar |
| 3 | update sin secret (form omite el campo) | `secret: undefined` (enmascarado) | `Obj.diff` excluye el campo; hash persistido intacto |
| 4 | lectura (find/find-by-id/get/paginate) | cualquier `OAuthApplication` | `secret === undefined` en respuesta; no aparece en JSON |
| 5 | bcrypt.compare — plaintext correcto | plaintext === preimage del hash almacenado | `compare` true → autenticado |
| 6 | bcrypt.compare — plaintext incorrecto | plaintext ≠ preimage del hash almacenado | `compare` false → `InvalidClientError` |
| 7 | camino not-found (código inexistente) | ningún `OAuthApplication` con ese `code` | dummy compare ejecutado → `InvalidClientError` (timing ≈ caso 6) |
| 8 | secreto legacy en plaintext (pre-cambio) | `bcrypt.compare(plaintext, legacyPlaintext)` siempre false | autenticación falla (fail-closed); requiere re-registro o reconcile |
| 9 | seeder primer arranque (sin app existente) | `BOOTSTRAP_OAUTH_APP_SECRET = 'aurora-dev-secret'` | crea app con plaintext; handler hashea → `$2b$10$...` en DB |
| 10 | seeder segundo arranque (hash ya correcto) | `bcrypt.compare(plaintext, storedHash)` true | sin escritura; hash en DB sin cambios |
| 11 | seeder reconcile (hash legacy o derive) | `bcrypt.compare(plaintext, storedHash)` false | exactamente una escritura via `OAuthUpdateApplicationByIdHandler`; el siguiente arranque es no-op |

### Implementa

- `blueprint/o-auth/application.module.yaml` — campo `secret` declarado `type: password`; activa el type handler en toda la cadena
- `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts:34` — `{ name: 'secret', type: 'password', nullable: false, maxLength: 255 }` — field schema que hace efectivos `@ApplySchema` y `@Format`
- `backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.ts:24` — `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' })` hashea el plaintext en create
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:25` — `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'update' })` hashea el plaintext en update
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:41` — `Obj.diffAtomic(payload, application)` excluye `secret: undefined` del delta → guarda contra masked-overwrite
- `backend/src/@app/o-auth/application/application/find/o-auth-find-application.handler.ts:16` — `@Format(OAuthApplicationFieldSchema)` enmascara secret en find
- `backend/src/@app/o-auth/application/application/get/o-auth-get-applications.handler.ts:16` — `@Format(OAuthApplicationFieldSchema)` enmascara secret en get
- `backend/src/@app/o-auth/application/application/paginate/o-auth-paginate-applications.handler.ts:16` — `@Format(OAuthApplicationFieldSchema)` enmascara secret en paginate
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts:41` — `oAuthAuthenticateApplication()`: `bcrypt.compare(clientSecret, application.secret)` en camino real; `bcrypt.compare(clientSecret, DUMMY_BCRYPT_HASH)` en camino not-found para igualar timing
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:107` — `bcrypt.compare(BOOTSTRAP_OAUTH_APP_SECRET, existing.secret)` para detectar deriva; escritura vía `OAuthUpdateApplicationByIdHandler` (lleva `@ApplySchema`)
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:121` — create vía `OAuthCreateApplicationHandler` con plaintext; handler hashea

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(a) returns the application when presented plaintext matches the stored bcrypt hash'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(b) throws InvalidClientError when bcrypt.compare returns false (wrong plaintext)'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(c) throws InvalidClientError for unknown code — indistinguishable from wrong secret'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(d) the not-found path (null return) performs a bcrypt comparison (timing-equivalent to a real compare)'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'(a) creates application via handler with the PLAINTEXT secret on a fresh boot'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'(b) second boot: bcrypt.compare(plaintext, stored) true → NO update written (no double-hash)'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'(c) drifted/legacy secret: bcrypt.compare false → exactly ONE update through the UPDATE HANDLER'`
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.spec.ts:'(D6-a) updating name without touching secret — service must NOT receive secret in the delta'`
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.spec.ts:'(D6-b) updating with a new explicit secret — service receives the new value (bcrypt hashed by @Sanitize)'`
- `backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 1 — stored secret begins with $2b$ (bcrypt prefix)'` (crown-jewel e2e)
- `backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 2 — password grant with configured plaintext returns access_token + refresh_token'`
- `backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 3 — second boot issues NO DB write (idempotency: stored hash unchanged)'`
- `backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 4 — password grant still succeeds after second boot (hash not rotated)'`

### Reglas relacionadas

- **BR-HUB-APP-003** — la entrega one-time del plaintext en el credential bundle (provisión de satélites) es el único momento en que el plaintext sale del sistema; esta regla complementa que, desde ese momento, solo existe el hash en DB.
- **BR-HUB-APP-001** — la transacción de provisión llama a `OAuthCreateApplicationHandler`, que lleva `@ApplySchema`; esta regla cubre lo que sucede con el `secret` en esa misma llamada.
- **BR-HUB-APP-007** — el reorden de apps del launchpad no toca el modelo de OAuthApplication; sin impacto en esta regla.
- **BR-OAUTH-AUTHCODE-003** — la verificación de cliente en el authorization-code grant pasa por `oAuthAuthenticateApplication` (misma función cubierta aquí).

### Derogación

Derogada el 2026-10-02 a partir del cambio archivado `openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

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
- `backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts:89` — grant `authorization_code` autentica por método declarado (vía `oAuthResolveApplicationClient`, llamado desde `o-auth-create-token-authorization-code.service.ts:61`).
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

- **BR-OAUTH-APPLICATION-003** — complementaria: cómo se persiste, enmascara y compara el secreto cuando existe.
- **BR-OAUTH-APPLICATION-001** — derogada; esta regla recoge su dummy compare y lo extiende al método declarado.
- **BR-OAUTH-AUTHCODE-003** — el canje del código autentica al cliente por esta regla antes de comprobar el binding.
- **BR-OAUTH-AUTHCODE-004** — PKCE S256 es lo que protege el canje de un cliente público, que no tiene secreto.
- **BR-OAUTH-REFRESHTOKEN-001** — la rotación con revocación de familia es lo que hace seguro el refresh de un cliente público.

---

## BR-OAUTH-APPLICATION-003 — El secret de OAuthApplication, cuando existe, se persiste bcrypt-hasheado, se enmascara en lectura y solo se compara; una aplicación `NONE` no tiene secret (sucesora de BR-OAUTH-APPLICATION-001)

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |

### Enunciado

Cuando una `OAuthApplication` tiene `secret`, se persiste **siempre** como hash bcrypt (coste 10, vía `@ApplySchema` en los handlers de escritura), se enmascara a `undefined` en toda lectura (vía `@Format`) y solo se compara con `bcrypt.compare`; nunca se devuelve legible. El campo es nullable: una aplicación `NONE` no tiene `secret`. El seeder de arranque ya no genera ni reconcilia ningún secret: solo siembra `aurora` como cliente público cuando la tabla de aplicaciones está vacía.

### Diagrama de cascada

```
Escritura (create/update):
  payload.secret (plaintext)
    │
    ▼ @ApplySchema({ schema: OAuthApplicationFieldSchema })
    │  → type 'password': bcrypt.hash(plaintext, 10)
    ▼
  o_auth_application.secret = '$2b$10$...'

Edición sin tocar el secret:
  form omite el campo → payload.secret = undefined (enmascarado)
    │
    ▼ Obj.diffAtomic(payload, application)
  el delta no incluye secret → el hash almacenado queda intacto

Lectura (find / find-by-id / get / paginate / delete):
  @Format(OAuthApplicationFieldSchema) → secret = undefined en la respuesta

Seeder (OnApplicationBootstrap):
  ¿existe alguna aplicación?
    ├── sí → no hace nada (ni crea ni reconcilia; bcrypt no se invoca)
    └── no → UNA transacción: aurora (NONE, sin secret) + cliente AUTHORIZATION_CODE + pivote
```

### Casos exhaustivos

| #  | Operación | Condición | Resultado |
| -- | --------- | --------- | --------- |
| 1  | Alta de aplicación `CLIENT_SECRET_BASIC` | `secret: 'plaintext'` | Se persiste `$2b$10$...`; el plaintext nunca llega a la base de datos |
| 2  | Edición con secret nuevo | `secret: 'nuevo'` | Se persiste el hash nuevo; el anterior deja de autenticar |
| 3  | Edición sin secret (el formulario omite el campo) | `secret: undefined` | El delta (`Obj.diffAtomic`) no lo incluye; el hash persistido queda intacto |
| 4  | Alta o edición de aplicación `NONE` | Sin `secret` (ausente o vacío) | Se persiste con `secret = null` (el saneado de core-back convierte un valor vacío en `null` en un campo `password` nullable); `PasswordTypeHandler` solo hashea un valor no vacío; ninguna ruta lo compara |
| 5  | Lectura (find, find-by-id, get, paginate, delete) | Cualquier `OAuthApplication` | `secret === undefined` en la respuesta |
| 6  | Autenticación con secret almacenado | `bcrypt.compare(presentado, hash)` | Coincide: autenticado; no coincide: `invalid_client` (ver BR-OAUTH-APPLICATION-002) |
| 7  | Intento de averiguar el secret por `where`, `order` o `aggregation` | Cualquier vector de consulta sobre `secret` | Rechazado o sin fuga (ver BR-OAUTH-ACCESSTOKEN-002 y el e2e de propiedades enmascaradas) |
| 8  | Seeder con tabla `o_auth_application` vacía | Arranque habilitado (`BOOTSTRAP_SEED=true` o `NODE_ENV !== 'production'`) | Crea en UNA transacción `aurora` con `tokenEndpointAuthMethod: NONE` y sin `secret`, el cliente `AUTHORIZATION_CODE` y el pivote |
| 9  | Seeder con alguna aplicación existente | Segundo arranque, o instalación inicializada | No escribe nada y no llama a bcrypt: la decisión de un operador que editó o borró esas filas se respeta |
| 10 | Seeder: fallo a mitad de la siembra | Cualquier error al crear cliente o pivote | La transacción deshace todo; la tabla sigue vacía y el siguiente arranque reintenta; el error se registra y no impide arrancar |
| 11 | Bases de datos existentes | Anteriores a este cambio | Las lleva a esta forma la migración de datos `spa-public-client`, no el seeder |

### Implementa

- `blueprint/o-auth/application.module.yaml` — `secret` declarado `type: password`, nullable.
- `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts:40` — `{ name: 'secret', type: 'password', nullable: true, maxLength: 255 }`: hace efectivos `@ApplySchema` y `@Format`.
- `backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.ts:23` — `@ApplySchema(... operation: 'create')` hashea el plaintext.
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:23` — `@ApplySchema(... operation: 'update')`.
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:48` — `Obj.diffAtomic(payload, application)` excluye `secret: undefined`: guarda contra la sobreescritura enmascarada.
- `backend/src/@app/o-auth/application/application/find/o-auth-find-application.handler.ts:15`, `.../find/o-auth-find-application-by-id.handler.ts:15`, `.../get/o-auth-get-applications.handler.ts:15`, `.../paginate/o-auth-paginate-applications.handler.ts:15`, `.../delete/o-auth-delete-application-by-id.handler.ts:22` — `@Format(OAuthApplicationFieldSchema)` enmascara `secret`.
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts:70` — única comparación: `bcrypt.compare(presentado, application.secret ?? DUMMY_BCRYPT_HASH)`.
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:78` — puerta de tabla vacía.
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:87` — siembra en una transacción.
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:106` — alta de `aurora` como `NONE` sin secret.

### Tests

- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'seeds aurora as a public application: NONE and no secret'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'never calls bcrypt: there is no secret to hash or compare'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'writes nothing: no application, client or pivot'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'does not reconcile a secret either: bcrypt is never called'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'writes the application, the client and the pivot inside ONE transaction'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'lets the transaction roll back when the client write fails: the failure propagates through it'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'swallows a seeding failure so the application still boots'`
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.spec.ts:'(D6-a) updating name without touching secret — service must NOT receive secret in the delta'`
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.spec.ts:'(D6-b) updating with a new explicit secret — service receives the new value (bcrypt hashed by @Sanitize)'`
- `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.spec.ts:'declares `secret` as type: "password" (BR-OAUTH-APPLICATION-001)'` — el título cita la regla derogada.
- `backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.spec.ts:'accepts a public NONE application without a secret'`
- `backend/test/acceptance/o-auth/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 1 — aurora is a public client: method NONE and no stored secret'`
- `backend/test/acceptance/o-auth/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 3 — second boot issues NO DB write (application and client rows unchanged)'`
- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts:'vector 4 (iLike prefix oracle): a correct and an incorrect prefix must be indistinguishable'`

### Reglas relacionadas

- **BR-OAUTH-APPLICATION-001** — derogada. Conserva: hash bcrypt coste 10, enmascarado en lectura, solo comparación, guarda contra sobreescritura enmascarada. Cambia: el secret es nullable, el seeder ya no lo siembra ni lo reconcilia, y el dummy compare pasó a BR-OAUTH-APPLICATION-002.
- **BR-OAUTH-APPLICATION-002** — el método declarado decide si el secret se exige y se compara.
- **BR-OAUTH-ACCESSTOKEN-001** y **BR-OAUTH-ACCESSTOKEN-002** — el mismo mecanismo de propiedades enmascaradas y su cierre en el Query DSL.
- **BR-HUB-APP-003** — la entrega one-time del plaintext en el credential bundle de los satélites (clientes confidenciales).
