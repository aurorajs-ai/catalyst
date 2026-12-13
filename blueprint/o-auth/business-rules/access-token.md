---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/access-token
  - o-auth/refresh-token
last_updated: 2026-10-02
keywords:
  - masking
  - enmascarado
  - secret property type
  - tipo secret
  - token OAuth
  - OAuth token
  - lectura enmascarada
  - masked read
  - query-DSL aliasing
  - aggregation alias
  - iLike prefix oracle
  - oráculo de prefijo
  - residual exposure
  - exposición residual
  - masked-property-query-guard
  - guard de query
  - exención
  - exemption
  - unsafeAllowMaskedPropertyQuery
  - cuenta inactiva
  - inactive account
paths:
  - blueprint/o-auth/access-token.module.yaml
  - blueprint/o-auth/refresh-token.module.yaml
  - backend/src/@app/o-auth/access-token/**
  - backend/src/@app/o-auth/refresh-token/**
  - backend/src/@api/o-auth/access-token/**
  - backend/src/@api/o-auth/refresh-token/**
  - backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts
  - backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.ts
  - backend/src/@config/drizzle/aurora-field-schemas.ts
  - scripts/contracts/masked-property-guard.test.ts
  - backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts
  - backend/src/@app/o-auth/flows/application/sign-in/**
---

# Reglas de OAuth Access Token / Refresh Token

> **Glosario**:
>
> - **masking / enmascarado**: ocultar el valor almacenado de un campo en toda ruta de lectura
>   declarada, sin dejar de poder usarlo como predicado de búsqueda server-side.
> - **tipo `secret`**: property type de Aurora que persiste el valor verbatim y lo enmascara a
>   `undefined` en el pipeline `@Format`, igual que `password` pero sin transformación de escritura
>   (el valor debe sobrevivir intacto, no hashearse).
> - **exposición residual**: vector de lectura que no pasa por el nombre de propiedad declarado —
>   un alias de `aggregation`, una fila de `paginate` sin tipar, una key `as` de REST, o un filtro
>   `iLike`/`order` — y que por tanto el enmascarado por nombre de campo no cubre.

---

## BR-OAUTH-ACCESSTOKEN-003 — El access token se valida contra su fila (`jti`) en cada petición: fila ausente, revocada o caducada, o cuenta inactiva, se rechaza

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Un access token firmado solo es válido mientras lo sea su fila `o_auth_access_token`, identificada por el claim `jti`. En **cada** petición (HTTP y handshake de WebSocket) se lee esa fila por clave primaria, sin caché, y se rechaza el token si la fila falta, está revocada, está caducada o pertenece a otra cuenta que el `sub`; también se rechaza si la cuenta no existe o está inactiva. El rechazo es un 401 con `error: invalid_token` y la cabecera `WWW-Authenticate: Bearer error="invalid_token"` (RFC 6750). La caché de cuenta (5 min) solo guarda datos de la cuenta y nunca decide la revocación. El token debe llevar la cabecera `typ: at+jwt`: una cookie `hub_session` firmada con la misma clave no vale como bearer.

### Casos exhaustivos

| # | Situación del token en la petición | Resultado |
| - | --- | --- |
| 1 | Firma válida, `typ: at+jwt`, fila viva de la misma cuenta, cuenta activa | Autenticado; `req.user` es una copia de la cuenta con `impersonatedBy` (claim `act.sub`) y `audience` (claim `aud`) de esta petición |
| 2 | Fila inexistente para el `jti` | 401 `invalid_token` |
| 3 | Fila con `isRevoked = true` | 401 `invalid_token` en la petición siguiente a la revocación |
| 4 | Fila caducada, o sin `expiresAt` que lo pruebe | 401 `invalid_token` |
| 5 | Fila de una cuenta distinta del `sub` del token | 401 `invalid_token` |
| 6 | Cuenta inexistente o inactiva (aunque esté en caché) | 401 `invalid_token` |
| 7 | Cabecera `typ` distinta de `at+jwt` (por ejemplo `hub-session+jwt`) | 401 `invalid_token` |
| 8 | Falta el claim `sub` o `jti` | 401 `invalid_token` |
| 9 | Scaffold sin lector de filas enlazado (adaptador nulo) | Falla cerrado: 401 `invalid_token` para todo token |

### Implementa

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.ts` — `validate`: exige `typ`, `sub` y `jti`, delega la comprobación de vida y devuelve una copia de la cuenta.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/access-token-liveness.service.ts` — `assertLive`: lectura de la fila en cada llamada y comprobaciones de revocación, caducidad, cuenta y actividad; compartida por HTTP y WebSocket.
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts`:69 — cuerpo `invalid_token` y cabecera `WWW-Authenticate`.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.ts` — lector nulo del scaffold (falla cerrado).
- `backend/src/@bridges/providers/access-token-state-reader.bridge.ts` — enlaza el puerto `ACCESS_TOKEN_STATE_READER` con el adaptador de o-auth.

### Tests

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.spec.ts`
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.spec.ts`
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'a revoked token is rejected on the very next request with RFC 6750 invalid_token'
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'revoking an access token directly rejects it on the very next request'

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-005** — la cuenta inactiva tampoco obtiene tokens nuevos.
- **BR-IAM-ACCOUNT-006** — desactivar la cuenta o cambiar su contraseña revoca estas mismas filas.
- **BR-OAUTH-HUBSESSION-003** — la sesión del hub se valida contra su propia fila con el mismo criterio.

---

## BR-OAUTH-ACCESSTOKEN-004 — El valor del access token no se persiste y el refresh token se persiste solo como hash SHA-256 (sucesora de BR-OAUTH-ACCESSTOKEN-002)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Sucesora de **BR-OAUTH-ACCESSTOKEN-002**, cuyo objeto (la columna `token`) ya no existe. `OAuthAccessToken` no guarda el valor del JWT: la fila se identifica por `id` (= `jti`) y la revocación es por ese id. `OAuthRefreshToken` guarda únicamente `tokenHash`, el SHA-256 en hexadecimal del valor opaco, con índice único; la búsqueda al refrescar o revocar es por igualdad exacta contra ese hash. Como el hash no es una credencial, `tokenHash` no es un campo `secret` y el grant de refresco y la revocación ya no necesitan exención del guard de propiedades enmascaradas.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Se emite un access token | Se inserta una fila con `id = jti`; no hay columna con el valor del JWT |
| 2 | Se emite un refresh token | Se inserta la fila con `tokenHash = sha256(valor)` y `familyId`; el valor solo viaja en la respuesta |
| 3 | Se vuelca la tabla `o_auth_refresh_token` | Ninguna columna contiene el valor del token |
| 4 | Se presenta un refresh token al grant de refresco o a la revocación | Se calcula su SHA-256 y se busca por `tokenHash` exacto, sin exención de consulta |
| 5 | Se presenta un valor sin fila con ese hash | `invalid_grant` (refresco) o respuesta idempotente (revocación) |

### Implementa

- `backend/src/@app/o-auth/shared/functions/o-auth-hash-refresh-token.function.ts`:9 — SHA-256 hexadecimal del valor.
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.ts`:64 — revocación por `tokenHash`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts` — búsqueda por digest y reemisión con el mismo `familyId`.
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.ts` — repositorio con `revokeIfActive` y `revokeFamily`.

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-hash-refresh-token.function.spec.ts`
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'the database holds the refresh digest only, never a token value'

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-002** — regla derogada que esta sucede.
- **BR-OAUTH-REFRESHTOKEN-001** — rotación y reutilización del refresh token.

---

## BR-OAUTH-ACCESSTOKEN-006 — Ningún grant (refresh_token, authorization_code) emite tokens para una cuenta inactiva (sucesora de BR-OAUTH-ACCESSTOKEN-005)

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |

### Enunciado

Los dos grants que quedan comprueban que la cuenta exista y esté activa **justo antes de emitir**, aunque la hubieran validado antes. Una cuenta inactiva o inexistente recibe `invalid_grant`, la misma respuesta que cualquier otro fallo del grant, sin pista de la causa. En el grant de código de autorización el código ya queda consumido cuando la comprobación falla; en el grant de refresh el refresh presentado no se rota.

### Casos exhaustivos

| # | Grant | Cuenta activa | Cuenta inactiva o inexistente |
| - | ----- | ------------- | ----------------------------- |
| 1 | `refresh_token` | Emite el par de tokens y rota el refresh | `invalid_grant`; el refresh presentado no se rota ni se revoca el access emparejado; no se emite nada |
| 2 | `authorization_code` (cuenta desactivada entre `/authorize` y el canje) | Emite el par de tokens | `invalid_grant`; el código ya está consumido; no se firma ni se escribe ninguna fila |
| 3 | `password` | Ya no existe: `grant_type=password` es `unsupported_grant_type` | No aplica |
| 4 | Inicio de sesión con credenciales (`POST /o-auth/sign-in`, no es un grant) | Crea la sesión del hub | `invalid_grant` idéntico a una contraseña errónea; no se crea fila ni cookie. La invariante la aplica `IamFindUserByUsernamePasswordService` (vía el verificador de credenciales), que responde `null` para una cuenta inactiva |
| 5 | `client_credentials` (fuera del título de la regla; la cuenta `SERVICE` también puede desactivarse entre la resolución y la emisión) | Emite el access token, sin refresh | `unauthorized_client`, como para un cliente sin cuenta `SERVICE` activa; no se firma ni se escribe ninguna fila. Ver **BR-OAUTH-ACCESSTOKEN-007** |

### Implementa

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts:100` — carga la cuenta; `:104` `!account || !account.isActive` lanza `InvalidGrantError` antes de rotar (la rotación empieza en el paso 6).
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:110` — carga la cuenta; `:115` mismo rechazo, tras consumir el código (paso 6, `consumeCode`).
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.ts:35` — `credentialVerifier.verify(...)` devuelve `null` y se responde `InvalidGrantError` (`:36`).
- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts:60` — `isActive` excluye la cuenta inactiva del candidato; todo fallo colapsa en `null` (`:75`).
- `backend/src/@app/o-auth/flows/application/create-token/o-auth-create-token.handler.ts:79` — `grant_type=password` ya no se despacha: cae en `UnsupportedGrantTypeError`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.ts:96` — caso 5: rechaza la cuenta `SERVICE` inactiva con `UnauthorizedClientError`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts:'is invalid_grant, with the presented row left unrotated and nothing issued'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'refuses to issue tokens and writes no rows for a code bound to an inactive account'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.spec.ts:'throws InvalidGrantError when the verifier returns null (unknown user, wrong password, inactive or locked account)'`
- `backend/src/@app/o-auth/flows/application/create-token/o-auth-create-token.handler.spec.ts:'is not dispatched: the transport maps it to UNSUPPORTED and the handler rejects it'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'the refresh grant refuses an account deactivated behind the back of the revocation port'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'the authorization_code grant refuses an account deactivated between authorize and exchange'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'refuses with unauthorized_client when the loaded account turns out inactive'`

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-005** — derogada. Conserva el invariante y el `invalid_grant` sin pista; pierde la fila `password`.
- **BR-OAUTH-ACCESSTOKEN-003** — la misma cuenta inactiva es rechazada en cada petición con un token ya emitido.
- **BR-IAM-ACCOUNT-006** — la desactivación revoca los tokens vivos; esta regla cierra la emisión de nuevos.
- **BR-OAUTH-HUBSESSION-008** — la sesión se crea tras verificar un factor; el verificador excluye las cuentas inactivas.
- **BR-OAUTH-ACCESSTOKEN-007** — el grant `client_credentials` aplica la misma invariante a la cuenta `SERVICE` (caso 5).

---

## Cascadas que dispara este agregado

- **Emisión de token (`authorization_code`, `refresh_token`)** → ver **BR-IAM-ACCOUNT-007** (`dPermissions` se recalcula en cada emisión de token; vive en
  [`account.md`](../../iam/business-rules/account.md)).

---

## BR-OAUTH-ACCESSTOKEN-007 — El grant client_credentials emite el token para la única cuenta SERVICE activa del cliente

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | openspec/changes/archive/2026-10-17-add-oauth-client-credentials-grant/proposal.md                   |

### Enunciado

El grant `client_credentials` emite el token en nombre de la única cuenta `IamAccount` de tipo `SERVICE`, activa y vinculada (`clientId`) al cliente `CLIENT_CREDENTIALS` resuelto. Si no hay ninguna responde `unauthorized_client`; si hay más de una es una mala configuración del servidor y falla con HTTP 500 sin elegir ninguna. El `sub` del JWT y la fila del access token llevan el id de esa cuenta.

### Casos exhaustivos

| # | Cuentas del cliente | Resultado |
| - | ------------------- | --------- |
| 1 | Ninguna cuenta `SERVICE` activa | `unauthorized_client`; no se firma ni se escribe nada |
| 2 | Exactamente una cuenta `SERVICE` activa | Emite el access token con `sub` = id de la cuenta `SERVICE`; sin refresh token |
| 3 | Más de una cuenta `SERVICE` activa | HTTP 500 sin elegir; se registra la aplicación, el cliente y el recuento; no se emite nada |
| 4 | Solo cuentas `USER` o cuentas `SERVICE` inactivas | No cuentan: equivale al caso 1, `unauthorized_client` |
| 5 | La cuenta se desactiva entre la búsqueda y la emisión | `unauthorized_client`; el adaptador responde `none` si la fila desaparece y el grant rechaza `isActive: false` tras la carga |

### Implementa

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.ts:87` — `none` lanza `UnauthorizedClientError`; `:88` `ambiguous` registra el error y lanza `InternalServerErrorException`; `:96` rechaza la cuenta inactiva; `:107` firma con `sub: account.id`.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:222` — `loadServiceAccountByClientId` filtra `type = SERVICE`, `clientId` e `isActive` con `limit: 2` y devuelve `none`, `ambiguous` o `found` (`:235-240`); no decide la política.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'refuses with unauthorized_client when the client has no SERVICE account'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'fails with a 500, logging the application, client and count, when two accounts match'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'refuses with unauthorized_client when the loaded account turns out inactive'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'signs one access token for the SERVICE account with the application code and the default TTL'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'queries active SERVICE accounts of the client with limit 2'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'answers none and runs no roles, tenants or account load when nothing matches'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'answers ambiguous with the count and loads neither account when two match'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'answers none when the account vanishes between the lookup and the load'`
- `backend/test/acceptance/o-auth/client-credentials.e2e-spec.ts:'issues an access token with no refresh token and writes the audit rows'`
- `backend/test/acceptance/o-auth/client-credentials.e2e-spec.ts:'refuses a client with no SERVICE account with unauthorized_client'` — cubre también las cuentas `USER` e inactivas (caso 4).
- `backend/test/acceptance/o-auth/client-credentials.e2e-spec.ts:'fails closed with a 500 when the client has two active SERVICE accounts'`

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-006** — la cuenta `SERVICE` inactiva tampoco obtiene token; esta regla añade el caso de `client_credentials`.
- **BR-IAM-ACCOUNT-007** — la cuenta se carga con el mismo recálculo de `dPermissions` que el resto de grants.
- **BR-OAUTH-CLIENT-001** — el cliente `CLIENT_CREDENTIALS` se resuelve antes, descartando los inactivos.
