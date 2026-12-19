---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/authorization-code
last_updated: 2026-12-19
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
  - reutilización de código
  - code replay
  - revocación por código
  - revoke by authorization code
paths:
  - backend/src/@app/o-auth/authorization-code/**
  - backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/**
  - backend/src/@app/o-auth/flows/application/authorize/**
  - backend/src/@app/o-auth/flows/application/create-token/services/**
  - backend/src/@app/o-auth/flows/shared/pkce/**
  - backend/src/@api/o-auth/flows/**
  - backend/src/@api/o-auth/authorization-code/**
  - backend/test/acceptance/o-auth/authorization-code-api-surface.e2e-spec.ts
  - backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts
  - backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.ts
  - backend/src/@app/o-auth/shared/functions/o-auth-translate-delete-authorization-code-error.function.ts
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
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:148-149` — `const consumed = await consumeCode(...); if (!consumed) throw new InvalidGrantError()`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when consumeCode returns false (code already used)'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'calls consumeCode atomically before issuing tokens'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-002** — la expiración se valida antes del consumo atómico (un código vivo pero caducado tampoco se canjea).
- **BR-OAUTH-AUTHCODE-009** — extiende esta regla: un código ya usado, presentado con todas sus pruebas, además revoca los tokens que emitió su primer canje. Esa reutilización se detecta y se rechaza antes de llegar a `consumeCode`.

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
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:137-138` — `if (expiresAt < new Date()) throw new InvalidGrantError()`; va después de la detección de reutilización (**BR-OAUTH-AUTHCODE-009**), así que un código usado y caducado también revoca.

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

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:103-104` — `if (authCode.clientId !== client.id) throw new InvalidGrantError(); if (authCode.redirectUri !== payload.redirectUri) throw new InvalidGrantError();`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when the code was issued for a different client'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when redirect_uri does not exactly match the stored value'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-005** — el `redirect_uri` ya se validó contra el cliente registrado en `/authorize`; aquí se reconfirma su binding al canjear.
- **BR-OAUTH-AUTHCODE-009** — el binding y PKCE se comprueban antes de la detección de reutilización: quien no los cumple no revoca nada.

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
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:112-125` — invoca el helper y re-lanza el `InvalidRequestError` como `InvalidGrantError` (RFC 6749 §5.2 en el endpoint de token).

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'throws InvalidGrantError when code_verifier does not hash to code_challenge'`
- `backend/src/@app/o-auth/flows/shared/pkce/o-auth-verify-pkce-s256.spec.ts:'throws InvalidRequestError when the hash does not match the stored challenge'`
- `backend/src/@app/o-auth/flows/shared/pkce/o-auth-verify-pkce-s256.spec.ts:'throws InvalidRequestError when codeChallengeMethod is "plain"'`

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
- **BR-OAUTH-AUTHCODE-008** — `/authorize` es el único emisor; su validación de petición es la única puerta de entrada de un código.
- **BR-OAUTH-AUTHCODE-009** — acota el caso 7: un código que aún tiene refresh tokens no se puede borrar (409).

---

## BR-OAUTH-AUTHCODE-008 — `/authorize`: petición y `redirect_uri` validados sin open-redirect; un cliente CIMD exige además documento verificado y una sesión recién creada (sucesora de BR-OAUTH-AUTHCODE-006)

| Campo     | Valor                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Estado    | `active`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | openspec/changes/archive/2026-12-14-add-read-only-mcp-server/proposal.md       |

### Enunciado

En `GET /authorize`, antes de emitir un código: `response_type` debe ser `code`, `state` no vacío, PKCE S256 obligatorio, y el `redirect_uri` presentado debe coincidir **exactamente** con el registrado en el `OAuthClient` (absoluto `http(s)`, sin fragmento), salvo el puerto en un registro `http` de loopback (RFC 8252 §7.3); cualquier fallo es 400 **sin redirigir**. Si `client_id` es una URL `https` con ruta (cliente CIMD), solo vale una aplicación pública (`NONE`) registrada con esa URL como `code`, el host del `client_id` debe estar en la lista de permitidos ANTES de pedir el documento, el documento debe declarar ese mismo `client_id` y listar el `redirect_uri` presentado, y `resource` es obligatorio; todo ello se comprueba antes de mirar la sesión, y solo una sesión creada dentro de `OAUTH_CIMD_MAX_AUTH_AGE_SECONDS` (60 s por defecto) autoriza: una sesión previa más antigua nunca emite código.

### Casos exhaustivos

Los casos 1 a 13 conservan lo que decía BR-OAUTH-AUTHCODE-006; el 1 y el 12 quedan matizados por la sesión fresca del cliente CIMD (casos 22 a 25).

| #  | Cliente | Condición en `/authorize` | Resultado |
| -- | ------- | ------------------------- | --------- |
| 1  | No CIMD | Petición válida + sesión presente (de cualquier antigüedad) | Emite código y redirige a `redirect_uri?code=&state=` |
| 2  | Cualquiera | `response_type` distinto de `code` | `BadRequestException` (400) |
| 3  | Cualquiera | `state` vacío | `BadRequestException` (400) |
| 4  | Cualquiera | Falta `code_challenge` o el método no es `S256` (incluido `plain`) | `InvalidRequestError` (400) |
| 5  | No CIMD | Cliente desconocido | `BadRequestException` (400), **sin redirect** |
| 6  | Cualquiera | `redirect_uri` presentado distinto del registrado y registro NO loopback `http` | `BadRequestException` (400), **sin redirect** |
| 7  | Cualquiera | `redirect_uri` registrado relativo o presentado vacío | `BadRequestException` (400), **sin redirect** |
| 8  | Cualquiera | `redirect_uri` registrado con fragmento `#` | `BadRequestException` (400), **sin redirect** |
| 9  | Cualquiera | Registro `http` loopback; el presentado difiere solo en el puerto | Aceptado; el código queda ligado al valor presentado, con su puerto |
| 10 | Cualquiera | Registro `http` loopback; el presentado difiere en ruta, query, host o esquema, o trae usuario/contraseña | `BadRequestException` (400), **sin redirect** |
| 11 | Cualquiera | Registro `https` en loopback, o `http` en host no loopback, con otro puerto | `BadRequestException` (400): el puerto nunca se relaja |
| 12 | No CIMD | Petición válida pero sin sesión | 302 a `{OAUTH_SIGN_IN_FRONTEND_URL}{OAUTH_SIGN_IN_PATH}?continue=<authorizeUrl>` (por defecto `http://localhost:4200/auth/sign-in`) |
| 13 | Cualquiera | Cliente público (`NONE`) | Se identifica solo por `client_id`: `/authorize` no autentica secreto en ningún método |
| 14 | CIMD | `client_id` URL sin aplicación registrada con ese `code` | `InvalidRequestError` (400), **sin redirect**, sin pedir documento; se registra el `client_id` rechazado en el log |
| 15 | CIMD | Aplicación registrada que declara un método con secreto (distinto de `NONE`) | `InvalidRequestError` (400), **sin redirect** |
| 16 | Cualquiera | `resource` presente y distinto de `MCP_RESOURCE_URL`, o `MCP_RESOURCE_URL` sin declarar | `InvalidTargetError` `invalid_target` (400), **sin redirect**, incluso sin sesión |
| 17 | CIMD | `resource` ausente o vacío | `InvalidTargetError` `invalid_target` (400), **sin redirect**, incluso sin sesión |
| 18 | No CIMD | `resource` ausente | Sin efecto: el código guarda `resource = null` |
| 19 | CIMD | Host del `client_id` fuera de `OAUTH_CIMD_ALLOWED_HOSTS` (vacía o sin declarar no permite nada) | `InvalidRequestError` (400), **sin redirect** y sin petición saliente |
| 20 | CIMD | El documento no se obtiene: respuesta no 2xx (500, 404, cualquier 3xx: no se siguen redirecciones), cuerpo mayor de 5 KB, sin respuesta en 5 s, fallo de transporte o cuerpo que no es un objeto JSON | `InvalidRequestError` (400), **sin redirect**, se registra el motivo |
| 21 | CIMD | El documento declara un `client_id` distinto de la URL, o `redirect_uris` no es una lista que contenga el `redirect_uri` presentado | `InvalidRequestError` (400), **sin redirect**; el match con `OAuthClient.redirect` (casos 6 a 11) sigue exigiéndose además |
| 22 | CIMD | Petición válida y documento correcto, sin sesión | 302 al sign-in con `continue`; no se emite código |
| 23 | CIMD | Sesión viva creada hace más de `OAUTH_CIMD_MAX_AUTH_AGE_SECONDS`, o con fecha de creación desconocida | 302 al sign-in con `continue`; no se emite código |
| 24 | CIMD | Sesión creada dentro de la ventana (la que acaba de crear el sign-in) | Emite código con `resource` guardado y redirige a `redirect_uri?code=&state=` |
| 25 | CIMD | Valor de `OAUTH_CIMD_MAX_AUTH_AGE_SECONDS` no numérico | Se usa el valor por defecto de 60 s |
| 26 | CIMD | La comprobación del documento (casos 14 a 21) falla y no hay sesión | 400, nunca el 302 al sign-in: los fallos preceden a la sesión |
| 27 | CIMD | El obtenedor de documentos falla con un error que no es un rechazo del documento | El error se propaga (no se disfraza de 400) |

### Implementa

- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:83` — `response_type` debe ser `code`; `:88` `state` no vacío; `:93` y `:96` PKCE obligatorio y `S256`.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:100` — `isCimdClientId` decide la rama CIMD; `:101` exige aplicación pública registrada antes de resolver el cliente.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:205` — `assertRegisteredPublicApplication`: sin aplicación (log del `client_id`) o con método distinto de `NONE`, 400.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:109` — resuelve el cliente `AUTHORIZATION_CODE` SIN secreto.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:117` — registrado o presentado vacío; `:125` registrado absoluto `http(s)`; `:129` `oAuthRedirectUriMatches`; `:137` registrado con fragmento. Todo 400 sin redirect.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:143` — llama a `assertResourceIndicator` (`:224`): `resource` igual a `MCP_RESOURCE_URL` o `invalid_target`; obligatorio para CIMD.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:145` — llama a `assertCimdDocument` (`:233`): `client_id` del documento igual a la URL y `redirect_uris` con el `redirect_uri` presentado; rechazo del obtenedor = 400.
- `backend/src/@app/o-auth/flows/infrastructure/o-auth-cimd-http-document-fetcher.adapter.ts:45` — `parseAllowedHttpsUrl`: solo `https` y host en la lista de permitidos (`:58`), ANTES de cualquier petición.
- `backend/src/@app/o-auth/flows/infrastructure/o-auth-cimd-http-document-fetcher.adapter.ts:19` — `fetch`: sin seguir redirecciones (`:26`), 5 s (`:6`), solo 2xx (`:30`), 5 KB (`:7`, `:73`), cuerpo objeto JSON (`:82`).
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:149` — sin sesión, o CIMD con sesión no fresca (`isFreshSession`, `:255`): redirección al sign-in con `continue`.
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:178` — el código guarda `input.redirectUri` (el presentado) y `resource` (`:185`).
- `backend/src/@api/o-auth/flows/controllers/o-auth-authorize.controller.ts:58` — resuelve la sesión viva; `:70` pasa `sessionCreatedAt` (fila de sesión) al handler; `:68` pasa `resource`.
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.ts:16` — `sameLoopbackHost`; `:45` `oAuthRedirectUriMatches`: igualdad exacta o loopback `http` con ruta, query y hash iguales.

### Tests

- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException when response_type is not "code"'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException when state is empty'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws InvalidRequestError when codeChallenge is missing'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws InvalidRequestError when codeChallengeMethod is plain'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (no redirect) when redirect_uri does not match client'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (not 500) when the registered redirect_uri is a relative path'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'throws BadRequestException (no redirect) when the registered client redirect contains a fragment'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'accepts another port on an http loopback registration and binds the code to the presented value'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'still rejects another path on a loopback registration'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'still rejects another host on a loopback registration'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'does not relax the port of a non-loopback registration'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'returns kind=redirect with signInUrl containing continue param when accountId is null'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'rejects a foreign resource with invalid_target and issues no code'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'rejects a foreign resource even when there is no session (no sign-in redirect)'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'rejects any resource when MCP_RESOURCE_URL is undeclared'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'stores a null resource when the request carries none'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'rejects a CIMD client without resource even when there is no session (no sign-in redirect)'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'issues a code for a registered client whose document checks out and session is fresh'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'rejects an unregistered URL with 400, logs the client_id and never fetches'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'rejects a registered URL that declares a secret method'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'rejects with 400 when the document cannot be obtained'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'lets an unexpected fetcher failure propagate (not a 400)'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'rejects a document whose client_id differs from the URL'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'still requires the registered OAuthClient.redirect to match'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'runs the document checks before the session check (no sign-in redirect on a bad document)'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'redirects to sign-in when the live session is older than the window'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'redirects to sign-in when the session creation time is unknown'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'issues a code for a session inside the default 60 s window'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'honours OAUTH_CIMD_MAX_AUTH_AGE_SECONDS'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'falls back to 60 s when the variable is not numeric'`
- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.spec.ts:'leaves a non-CIMD client untouched: a two-hour-old session still issues a code'`
- `backend/src/@app/o-auth/flows/infrastructure/o-auth-cimd-http-document-fetcher.adapter.spec.ts:'refuses a non-https URL without any outbound request'`
- `backend/src/@app/o-auth/flows/infrastructure/o-auth-cimd-http-document-fetcher.adapter.spec.ts:'returns the parsed document of an allow-listed host and never follows redirects'`
- `backend/src/@app/o-auth/flows/infrastructure/o-auth-cimd-http-document-fetcher.adapter.spec.ts:'refuses a body over 5 KB, even when the server sends no content-length'`
- `backend/src/@app/o-auth/flows/infrastructure/o-auth-cimd-http-document-fetcher.adapter.spec.ts:'aborts and refuses when the host does not answer within 5 seconds'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'ignores only the port: %s accepts %s'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'never relaxes the port of an https loopback registration'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'never relaxes the port of a non-loopback http registration'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'rejects an unregistered CIMD URL with 400, no redirect and no document fetch'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'rejects a registered host outside the allow-list with 400 and contacts nobody'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'rejects a document whose client_id differs from the URL'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'rejects a document that does not list the presented redirect_uri'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'rejects a document the host answers with HTTP 500'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'rejects a document over 5 KB'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'rejects a CIMD client without resource with invalid_target, even with no session'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'sends a user with no session to the sign-in with continue'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'ignores a two-hour-old session: sign-in redirect, no code'`
- `backend/test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts:'issues a code for the session the sign-in just created and binds the resource to its aud'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-006** — derogada. Conserva toda la validación de petición y de `redirect_uri`; añade la rama CIMD, el `resource` y la sesión fresca.
- **BR-OAUTH-AUTHCODE-003** — el binding exacto de `redirect_uri` se reconfirma en el canje, contra el valor presentado y guardado; el canje también liga el `resource` del código (ver BR-OAUTH-ACCESSTOKEN-008).
- **BR-OAUTH-AUTHCODE-004** — el `code_challenge` exigido aquí es el que se verifica (S256) en el canje.
- **BR-OAUTH-AUTHCODE-007** — `/authorize` sigue siendo el único camino que crea un código; la rama CIMD no añade otro.
- **BR-OAUTH-HUBSESSION-003** — `/authorize` solo reconoce una fila de sesión viva; para un cliente CIMD, además debe ser fresca.
- **BR-OAUTH-HUBSESSION-006** — gemela para el destino post-logout: mismo origen, con la misma excepción de puerto.
- **BR-OAUTH-APPLICATION-002** — una aplicación CIMD declara `NONE`; el método declarado sigue decidiendo la autenticación del cliente.
- **BR-OAUTH-CLIENT-001** — un cliente inactivo de una aplicación CIMD se trata como inexistente.
- **BR-OAUTH-ACCESSTOKEN-008** — el `resource` guardado en el código es el `aud` del token que se emite en el canje.

---

## BR-OAUTH-AUTHCODE-009 — Presentar de nuevo un código ya canjeado revoca los tokens que emitió su primer canje (RFC 6749 §4.1.2)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | T-509                                                                  |
| Efecto en | o-auth/refresh-token (`isRevoked`), o-auth/access-token (`isRevoked`)  |

### Enunciado

Extiende **BR-OAUTH-AUTHCODE-001**. Cuando un código ya canjeado (`is_used = true`) se presenta de nuevo con todas sus pruebas —cliente, `redirect_uri` y `code_verifier` PKCE correctos—, el primer canje pudo haber sido interceptado: se revocan todos los refresh tokens cuyo `authorizationCodeId` es el id del código (la cadena entera, rotaciones incluidas) y los access tokens emparejados, y se responde `invalid_grant` sin emitir nada ni consumir. La comprobación va **antes** de la de caducidad, porque un código vive 60 s y una reutilización suele llegar más tarde. Quien solo posee el código, sin el verifier ni el binding, no puede cerrar la sesión de la víctima: cualquier fallo de binding o PKCE responde `invalid_grant` sin revocar nada. Perder la carrera de `consumeCode` tampoco revoca: es indistinguible de dos pestañas del navegador canjeando a la vez. Límite aceptado, sin código que lo evite: la revocación solo alcanza las filas ya insertadas. Una reutilización que llega entre el consumo del código y la inserción de los tokens del primer canje, o entre la revocación del refresh token antiguo y la inserción del par nuevo en una rotación, no revoca ese par. La clave foránea real `o_auth_refresh_token.authorization_code_id` → `o_auth_authorization_code.id` (sin `ON DELETE`) impide borrar un código que aún tenga refresh tokens; la API de borrado traduce ese rechazo en un 409 con el mensaje traducido «El código de autorización tiene refresh tokens y no se puede eliminar».

### Casos exhaustivos

| # | Código presentado | Resultado |
| - | ----------------- | --------- |
| 1 | No existe | `invalid_grant`; no se revoca nada |
| 2 | Existe, pero el cliente, el `redirect_uri` o el `code_verifier` no cuadran (usado o no) | `invalid_grant`; no se revoca nada |
| 3 | Usado, pruebas correctas, aún vigente | Revoca por `authorizationCodeId` los refresh tokens y, después, los access tokens emparejados; `invalid_grant`; no emite ni consume |
| 4 | Usado, pruebas correctas y caducado | Igual que el caso 3: la reutilización se detecta antes de mirar la caducidad |
| 5 | Usado, pruebas correctas, con un `resource` que no es el del código | Igual que el caso 3: la detección precede a la comprobación de `resource` |
| 6 | No usado y caducado | `invalid_grant`; no se revoca nada |
| 7 | No usado, vigente, con `resource` distinto del del código | `invalid_target`; el código no se consume y no se revoca nada |
| 8 | No usado, vigente, y `consumeCode` afecta 0 filas (pierde la carrera) | `invalid_grant`; no se revoca nada |
| 9 | No usado, vigente, y gana `consumeCode` | Emite el par; la fila del refresh token guarda `authorizationCodeId` = id del código |
| 10 | Reutilización que llega mientras el primer canje o una rotación aún no ha insertado su par de tokens | Revoca las filas existentes, pero no el par que se inserta después; `invalid_grant` (límite aceptado) |
| 11 | Se intenta borrar un código que aún tiene refresh tokens (`oAuthDeleteAuthorizationCodeById`) | La clave foránea lo rechaza (ni cascada ni `SET NULL`) y la API responde 409 con la clave de traducción `o-auth.authorization-code.Errors.HasRefreshTokens` («El código de autorización tiene refresh tokens y no se puede eliminar»); la fila permanece |

### Implementa

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:103-138` — orden: binding (:103-104), PKCE (:112-125), detección de reutilización y revocación (:130-134), caducidad (:137-138), `resource` (:141-144), consumo (:148-149); :210 guarda `authorizationCodeId`.
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.ts:67` — `revokeByAuthorizationCode`: revoca todas las filas del código y devuelve los ids de los access tokens emparejados.
- `backend/src/@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.repository.ts:46` — `revokeByIds`.
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.schema.ts:24-26` — `authorization_code_id` con `references()` a `o_auth_authorization_code.id`.
- `backend/src/@app/o-auth/shared/functions/o-auth-translate-delete-authorization-code-error.function.ts` — `oAuthTranslateDeleteAuthorizationCodeError`: traduce el SQLSTATE 23503/23001 en `ConflictException` 409; cualquier otro error pasa intacto.
- `backend/src/@app/o-auth/authorization-code/application/delete/o-auth-delete-authorization-code-by-id.handler.ts` — región `customizations`: envuelve el borrado con esa traducción.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'revokes by the code id, then the returned access token ids, and issues nothing'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'still revokes when the used code is also expired (reuse usually arrives after 60 s)'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'revokes nothing when the presenter fails the binding checks: %s'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'revokes nothing when this request loses the consume race (two tabs, not an attack)'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'stores only the SHA-256 digest of the refresh token, bound to the exchanged code'`
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.spec.ts:'revokes every row of the authorization code and returns the paired access token ids'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'presenting a used code again kills the access and refresh tokens, including the rotated ones'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'revokes even when the used code has already expired (the 60 s window is over)'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'leaves the session alive when the replay fails the PKCE proof or the redirect_uri binding'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'two concurrent exchanges of one code yield one success, one invalid_grant, and the winner keeps its tokens'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'refuses to delete an exchanged code through the API (409) and keeps the row'`
- `backend/src/@app/o-auth/shared/functions/o-auth-translate-delete-authorization-code-error.function.spec.ts:'translates SQLSTATE %s (%s) into the 409 authorizationCodeHasRefreshTokens'`
- `backend/src/@app/o-auth/authorization-code/application/delete/o-auth-delete-authorization-code-by-id.handler.spec.ts:'turns a 23503 violation into the translated 409'`

### Reglas relacionadas

- **BR-OAUTH-AUTHCODE-001** — la regla que extiende: el código es de un solo uso y se consume de forma atómica.
- **BR-OAUTH-AUTHCODE-003** — el binding de `clientId` y `redirect_uri` se comprueba antes de decidir si es una reutilización.
- **BR-OAUTH-AUTHCODE-004** — la prueba PKCE también precede a la detección de reutilización.
- **BR-OAUTH-AUTHCODE-007** — su caso 7 (borrar un código por la API) queda acotado por el caso 11 de esta regla.
- **BR-OAUTH-REFRESHTOKEN-002** — la misma clave, `authorizationCodeId`, agrupa la cadena de rotación que revoca la reutilización de un refresh token.
