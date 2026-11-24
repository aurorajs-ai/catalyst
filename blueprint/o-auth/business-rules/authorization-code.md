---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/authorization-code
last_updated: 2026-11-03
keywords:
  - código de autorización
  - authorization code
  - un solo uso
  - single use
  - consumo atómico
  - atomic single-use
  - PKCE
  - S256
  - redirect_uri
  - invalid_grant
  - open redirect
  - loopback
  - puerto loopback
  - RFC 8252
  - superficie de API
  - API surface
  - emisión de código
  - code issuance
paths:
  - backend/src/@app/o-auth/authorization-code/**
  - backend/src/@app/o-auth/flows/application/authorize/**
  - backend/src/@app/o-auth/flows/application/create-token/services/**
  - backend/src/@app/o-auth/flows/shared/pkce/**
  - backend/src/@api/o-auth/flows/**
  - backend/src/@api/o-auth/authorization-code/**
  - backend/test/acceptance/o-auth/authorization-code-api-surface.e2e-spec.ts
  - backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.ts
---

# Reglas de Authorization Code

> **Glosario**:
>
> - **authorization code**: credencial efímera de un solo uso que el hub emite en `GET /authorize` y el cliente canjea por tokens en `POST /token` (RFC 6749 §4.1).
> - **PKCE (S256)**: Proof Key for Code Exchange; liga emisión y canje mediante `code_challenge = BASE64URL(SHA256(code_verifier))` (RFC 7636). `plain` no se acepta.
> - **binding**: los valores (`clientId`, `redirect_uri`) que se graban en el código al emitirlo y deben reproducirse exactamente al canjearlo.
> - **invalid_grant**: error RFC 6749 §5.2 que el endpoint `/token` devuelve cuando el código no es válido (no existe, expirado, ya usado, binding o PKCE que no cuadran).

---

## BR-OAUTH-AUTHCODE-001 — Código de autorización de un solo uso (consumo atómico)

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | openspec/changes/archive/2026-06-08-add-oauth-authorization-code-flow/spec.md  |

### Enunciado

Un código de autorización es de un solo uso. El canje lo invalida de forma **atómica**: un `UPDATE ... SET is_used = true WHERE is_used = false` que solo procede si afecta exactamente a 1 fila. Un segundo canje del mismo código —o cualquier carrera concurrente— encuentra 0 filas afectadas y se rechaza con `invalid_grant`, sin emitir tokens.

### Casos exhaustivos

| # | Estado del código al canjear        | Resultado                                                     |
| - | ----------------------------------- | ------------------------------------------------------------- |
| 1 | `is_used = false` (primer canje)    | `consumeCode` afecta 1 fila → continúa la emisión de tokens   |
| 2 | `is_used = true` (ya canjeado)      | 0 filas afectadas → `invalid_grant`, sin emitir tokens        |
| 3 | dos canjes concurrentes del mismo código | solo uno gana la condición atómica; el otro recibe 0 filas → `invalid_grant` |

### Implementa

- `backend/src/@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.repository.ts:37-42` — `consumeCode(id)`: `UPDATE ... SET is_used = true WHERE id = ? AND is_used = false`; devuelve `affectedCount === 1`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:98-99` — `const consumed = await consumeCode(...); if (!consumed) throw new InvalidGrantError()`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when consumeCode returns false (code already used)'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'calls consumeCode atomically before issuing tokens'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-002** — la expiración se valida antes del consumo atómico (un código vivo pero caducado tampoco se canjea).

---

## BR-OAUTH-AUTHCODE-002 — Expiración del código en ventana corta

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | openspec/changes/archive/2026-06-08-add-oauth-authorization-code-flow/spec.md  |

### Enunciado

El código de autorización expira en una ventana corta (TTL por defecto 60 s, configurable vía `OAUTH_AUTHORIZATION_CODE_TTL`). El `expiresAt` se fija en la emisión (`/authorize`); en el canje, un código cuyo `expiresAt` ya pasó se rechaza con `invalid_grant`. Un valor de TTL no numérico cae al default de 60 s (nunca produce un `expiresAt` inválido).

### Casos exhaustivos

| # | `expiresAt` vs. ahora (en el canje) | Resultado                          |
| - | ----------------------------------- | ---------------------------------- |
| 1 | `expiresAt` en el futuro            | continúa la validación / emisión   |
| 2 | `expiresAt` en el pasado            | `invalid_grant`, sin emitir tokens |
| 3 | `OAUTH_AUTHORIZATION_CODE_TTL` no numérico (emisión) | TTL = 60 s por defecto (guard) |

### Implementa

- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:123-132` — fija `expiresAt = now + ttlSeconds`; `OAUTH_AUTHORIZATION_CODE_TTL` con default 60 s y guard `Number.isFinite`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:72-73` — `if (new Date(authCode.expiresAt) < new Date()) throw new InvalidGrantError()`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when the code expiresAt is in the past'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'falls back to the 60-second default when OAUTH_AUTHORIZATION_CODE_TTL is non-numeric'`

---

## BR-OAUTH-AUTHCODE-003 — Binding exacto de clientId y redirect_uri en el canje

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | openspec/changes/archive/2026-06-08-add-oauth-authorization-code-flow/spec.md  |

### Enunciado

El canje exige que el `clientId` (cliente autenticado vía Basic) y el `redirect_uri` presentados coincidan **exactamente** con los valores ligados al código en su emisión. Cualquier discrepancia se rechaza con `invalid_grant`. Esto impide que un cliente canjee un código emitido para otro, o que se redirija a un destino distinto del registrado.

### Casos exhaustivos

| # | `clientId` del código vs. cliente | `redirect_uri` presentado vs. almacenado | Resultado        |
| - | --------------------------------- | ---------------------------------------- | ---------------- |
| 1 | coincide                          | coincide exacto                          | continúa         |
| 2 | no coincide                       | (indiferente)                            | `invalid_grant`  |
| 3 | coincide                          | no coincide (distinto / variante)        | `invalid_grant`  |

### Implementa

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:76-77` — `if (authCode.clientId !== client.id) throw new InvalidGrantError(); if (authCode.redirectUri !== payload.redirectUri) throw new InvalidGrantError();`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when the code was issued for a different client'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when redirect_uri does not exactly match the stored value'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-005** — el `redirect_uri` ya se validó contra el cliente registrado en `/authorize`; aquí se reconfirma su binding al canjear.

---

## BR-OAUTH-AUTHCODE-004 — Verificación PKCE S256 obligatoria en el canje

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | openspec/changes/archive/2026-06-08-add-oauth-authorization-code-flow/spec.md  |

### Enunciado

El canje exige PKCE S256: `BASE64URL(SHA256(code_verifier))` debe igualar el `code_challenge` almacenado en la emisión. El método `plain`, un método ausente/desconocido o un `code_verifier` que no cuadra hacen fallar la verificación; en el endpoint `/token` todos esos fallos se traducen a `invalid_grant` (RFC 7636 §4.6).

### Casos exhaustivos

| # | `code_challenge_method` / verifier                       | Resultado        |
| - | -------------------------------------------------------- | ---------------- |
| 1 | `S256` y `SHA256(verifier)` == `code_challenge`          | continúa         |
| 2 | `S256` pero el hash no coincide                          | `invalid_grant`  |
| 3 | método `plain`                                           | `invalid_grant`  |
| 4 | método ausente o desconocido / verifier vacío            | `invalid_grant`  |

### Implementa

- `backend/src/@app/o-auth/flows/shared/pkce/o-auth-verify-pkce-s256.ts` — helper S256: exige método `S256`, recomputa `BASE64URL(SHA256(verifier))` y compara; lanza `InvalidRequestError` ante `plain`/ausente/mismatch/vacío.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:84-95` — invoca el helper y re-lanza el `InvalidRequestError` como `InvalidGrantError` (RFC 6749 §5.2 en el endpoint de token).

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when code_verifier does not hash to code_challenge'`
- `backend/src/@app/o-auth/flows/shared/pkce/o-auth-verify-pkce-s256.spec.ts:'throws InvalidRequestError when the hash does not match the stored challenge'`
- `backend/src/@app/o-auth/flows/shared/pkce/o-auth-verify-pkce-s256.spec.ts:'throws InvalidRequestError when codeChallengeMethod is "plain"'`

---

## BR-OAUTH-AUTHCODE-005 — `/authorize`: validación de petición y redirect_uri sin open-redirect

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `derogated`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | openspec/changes/archive/2026-06-08-add-oauth-authorization-code-flow/spec.md  |

### Enunciado

En `GET /authorize`, antes de emitir un código: `response_type` debe ser `code`; `state` debe ser no vacío; PKCE (`code_challenge` + `code_challenge_method=S256`) es obligatorio; y el `redirect_uri` presentado debe coincidir **exactamente** con el registrado en el `OAuthClient` (absoluto `http(s)`, sin fragmento `#`). Cliente desconocido o `redirect_uri` inválido se rechazan con **400 SIN redirigir** (defensa anti open-redirect: el error nunca se comunica vía el redirect cuando el propio redirect es el problema).

### Casos exhaustivos

| # | Condición en `/authorize`                               | Resultado                          |
| - | ------------------------------------------------------- | ---------------------------------- |
| 1 | petición válida + sesión presente                       | emite código + redirige con `?code=&state=` |
| 2 | `response_type` != `code`                               | `BadRequestException` (400)        |
| 3 | `state` vacío                                           | `BadRequestException` (400)        |
| 4 | falta `code_challenge` o método != `S256`               | `InvalidRequestError` (400)        |
| 5 | cliente desconocido                                     | `BadRequestException` (400), **sin redirect** |
| 6 | `redirect_uri` no coincide con el registrado            | `BadRequestException` (400), **sin redirect** |
| 7 | `redirect_uri` registrado relativo o con fragmento `#`  | `BadRequestException` (400), **sin redirect** |
| 8 | petición válida pero sin sesión                         | 302 a `/auth/sign-in?continue=<authorizeUrl>` |

### Implementa

- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:46-50` — `response_type` debe ser `code`.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:53-55` — `state` no vacío.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:58-63` — PKCE obligatorio (`code_challenge` presente + método `S256`).
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:71-96` — resuelve el cliente SIN secret y valida `redirect_uri` exacto, absoluto `http(s)` y sin fragmento; mismatch → `BadRequestException` sin redirect.

### Tests

- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException when response_type is not "code"'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException when state is empty'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (HTTP 400, not 401) when client is unknown — resolver throws InvalidRequestError'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (no redirect) when redirect_uri does not match client'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws InvalidRequestError when codeChallenge is missing'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-003** — el binding de `redirect_uri` validado aquí se reconfirma en el canje.
- **BR-OAUTH-AUTHCODE-004** — el `code_challenge` exigido aquí es el que se verifica (S256) en el canje.

### Derogación

Derogada el 2026-10-02 a partir del cambio archivado `openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-OAUTH-AUTHCODE-006 — `/authorize`: validación de petición y redirect_uri sin open-redirect, con coincidencia exacta salvo el puerto en redirects loopback `http` (sucesora de BR-OAUTH-AUTHCODE-005)

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |

### Enunciado

En `GET /authorize`, antes de emitir un código: `response_type` debe ser `code`; `state` debe ser no vacío; PKCE (`code_challenge` + `code_challenge_method=S256`) es obligatorio; y el `redirect_uri` presentado debe coincidir **exactamente** con el registrado en el `OAuthClient` (absoluto `http(s)`, sin fragmento `#`), con una única excepción: si el registrado es una URL `http` de loopback (`localhost`, `127.0.0.1`, `[::1]`), se ignora **solo el puerto** (RFC 8252 §7.3); esquema, host, ruta y query siguen siendo iguales. Un cliente desconocido o un `redirect_uri` inválido se rechazan con **400 SIN redirigir**. El código guarda el valor PRESENTADO, así que el binding exacto del canje (BR-OAUTH-AUTHCODE-003) no cambia.

### Casos exhaustivos

| #  | Condición en `/authorize` | Resultado |
| -- | ------------------------- | --------- |
| 1  | Petición válida + sesión presente | Emite código y redirige a `redirect_uri?code=&state=` |
| 2  | `response_type` distinto de `code` | `BadRequestException` (400) |
| 3  | `state` vacío | `BadRequestException` (400) |
| 4  | Falta `code_challenge` o el método no es `S256` (incluido `plain`) | `InvalidRequestError` (400) |
| 5  | Cliente desconocido | `BadRequestException` (400), **sin redirect** |
| 6  | `redirect_uri` presentado distinto del registrado y registro NO loopback `http` | `BadRequestException` (400), **sin redirect** |
| 7  | `redirect_uri` registrado relativo o presentado vacío | `BadRequestException` (400), **sin redirect** |
| 8  | `redirect_uri` registrado con fragmento `#` | `BadRequestException` (400), **sin redirect** |
| 9  | Registro `http` loopback; el presentado difiere solo en el puerto (p. ej. `:4200` registrado, `:4215` presentado) | Aceptado; el código queda ligado al valor presentado, con su puerto |
| 10 | Registro `http` loopback; el presentado difiere en ruta, query, host o esquema, o trae usuario/contraseña | `BadRequestException` (400), **sin redirect** |
| 11 | Registro `https` en loopback, o `http` en un host que no es loopback, con otro puerto | `BadRequestException` (400): el puerto nunca se relaja |
| 12 | Petición válida pero sin sesión | 302 a `{OAUTH_SIGN_IN_FRONTEND_URL}{OAUTH_SIGN_IN_PATH}?continue=<authorizeUrl>` (por defecto `http://localhost:4200/auth/sign-in`) |
| 13 | Cliente público (`NONE`) | Se identifica solo por `client_id`: el `/authorize` no autentica secreto en ningún método |

### Implementa

- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:48` — `response_type` debe ser `code`.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:53` — `state` no vacío.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:58` — PKCE obligatorio (`code_challenge` presente y método `S256`).
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:71` — resuelve el cliente SIN secreto.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:79` — registrado o presentado vacío; `:87` registrado debe ser absoluto `http(s)`.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:91` — `oAuthRedirectUriMatches(client.redirect, input.redirectUri)`; fallo es 400 sin redirect.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:99` — registrado con fragmento: 400.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:106` — sin sesión: redirección a la pantalla de login con `continue`.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:140` — el código guarda `input.redirectUri` (el presentado).
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.ts:16` — `sameLoopbackHost`: registro `http` loopback, mismo esquema y host, sin userinfo.
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.ts:43` — `oAuthRedirectUriMatches`: igualdad exacta, o loopback con ruta, query y hash iguales.

### Tests

- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException when response_type is not "code"'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException when state is empty'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws InvalidRequestError when codeChallenge is missing'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws InvalidRequestError when codeChallengeMethod is plain'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (HTTP 400, not 401) when client is unknown — resolver throws InvalidRequestError'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (no redirect) when redirect_uri does not match client'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (not 500) when the registered redirect_uri is a relative path'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (no redirect) when the registered client redirect contains a fragment'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'accepts another port on an http loopback registration and binds the code to the presented value'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'still rejects another path on a loopback registration'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'still rejects another host on a loopback registration'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'does not relax the port of a non-loopback registration'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'returns kind=redirect with signInUrl containing continue param when accountId is null'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'ignores only the port: %s accepts %s'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'never relaxes the port of an https loopback registration'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'never relaxes the port of a non-loopback http registration'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-005** — derogada. Conserva todas las validaciones; solo cambia la igualdad exacta del `redirect_uri`, que gana la excepción de puerto loopback.
- **BR-OAUTH-AUTHCODE-003** — el binding exacto de `redirect_uri` se reconfirma en el canje, contra el valor presentado y guardado.
- **BR-OAUTH-AUTHCODE-004** — el `code_challenge` exigido aquí es el que se verifica (S256) en el canje.
- **BR-OAUTH-HUBSESSION-006** — gemela para el destino post-logout: mismo origen, con la misma excepción de puerto.

---

## BR-OAUTH-AUTHCODE-007 — Solo `/authorize` emite un código; la API de administración y la UI no lo crean ni lo modifican

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | T-353 (vía directa)                                                            |

### Enunciado

Un código de autorización se emite únicamente en el flujo `GET /authorize`. La API de administración (GraphQL y REST) y la pantalla de administración no crean ni modifican un código: nadie puede acuñar un código para otra cuenta (`clientId`, `accountId`, `redirectUri` y `codeChallenge` arbitrarios) ni reabrir uno ya usado o expirado (`isUsed` a `false`, `expiresAt` ampliado), lo que anularía BR-OAUTH-AUTHCODE-001. La operación se excluye de la capa `api` (y de `ui`) en el YAML, de modo que el campo no existe en el esquema GraphQL y el rechazo ocurre en la validación, antes de cualquier guard. Los permisos `oAuth.authorizationCode.create` y `oAuth.authorizationCode.update` ya no protegen ninguna operación pública; la lista de denegación de impersonación (prefijo `oAuth.authorizationCode.`) no cambia.

### Casos exhaustivos

| # | Vía | Operación | Resultado |
| - | --- | --------- | --------- |
| 1 | `GET /authorize` con petición válida y sesión | Crear código | Se crea mediante el servicio `@app` de creación (único emisor) |
| 2 | GraphQL | `oAuthCreateAuthorizationCode` | Rechazada: el campo no existe en el esquema, aunque el llamante tenga el permiso `oAuth.authorizationCode.create` |
| 3 | GraphQL | `oAuthUpdateAuthorizationCodeById` | Rechazada: el campo no existe en el esquema, aunque el llamante tenga el permiso `oAuth.authorizationCode.update` |
| 4 | REST | crear / actualizar por id | No existe ruta (el agregado no expone controladores REST) |
| 5 | Pantalla de administración | Crear / editar | No hay botón de alta ni formulario de edición |
| 6 | GraphQL | `oAuthFindAuthorizationCodeById`, `oAuthPaginateAuthorizationCodes` | Se mantienen (lectura) |
| 7 | GraphQL | `oAuthDeleteAuthorizationCodeById` | Se mantiene: borrar invalida un código, nunca lo reabre |
| 8 | Canje en `POST /token` | Consumir código | Lo hace el repositorio (`consumeCode`, BR-OAUTH-AUTHCODE-001); no es una operación de API |

### Implementa

- `blueprint/o-auth/authorization-code.module.yaml:109` — `excludedOperations` `create` con `layers: [api, ui]`.
- `blueprint/o-auth/authorization-code.module.yaml:132` — `excludedOperations` `updateById` con `layers: [api, ui]`.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:135` — `createAuthCodeService.main(...)`: única llamada de producción que crea un código.
- `backend/src/@api/o-auth/authorization-code/graphql/o-auth-authorization-code.graphql:111` — el tipo `Mutation` solo conserva `oAuthDeleteAuthorizationCodeById`.
- `frontend/src/app/domains/admin/apps/o-auth/authorization-code/features/authorization-code-list.component.ts:62` — la cabecera de la lista solo muestra el título y la barra de herramientas (líneas 73-94) no tiene botón de alta.
- `frontend/src/app/domains/admin/apps/o-auth/authorization-code/features/authorization-code-list-actions-cell.component.ts:33` — el menú de acciones de la fila solo ofrece `Delete`.

### Tests

- `backend/test/acceptance/o-auth/authorization-code-api-surface.e2e-spec.ts:'does not offer oAuthCreateAuthorizationCode: no code can be minted for another account'`
- `backend/test/acceptance/o-auth/authorization-code-api-surface.e2e-spec.ts:'does not offer oAuthUpdateAuthorizationCodeById: a used code cannot be reopened'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-001** — esta regla impide que la API deshaga la garantía de un solo uso reabriendo un código consumido.
- **BR-OAUTH-AUTHCODE-006** — `/authorize` es el único emisor; su validación de petición es la única puerta de entrada de un código.
