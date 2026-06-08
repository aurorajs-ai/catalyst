---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/authorization-code
last_updated: 2026-06-08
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
paths:
  - backend/src/@app/o-auth/authorization-code/**
  - backend/src/@app/o-auth/flows/application/authorize/**
  - backend/src/@app/o-auth/flows/application/create-token/services/**
  - backend/src/@app/o-auth/flows/shared/pkce/**
  - backend/src/@api/o-auth/flows/**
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

- `backend/src/@app/o-auth/authorization-code/infrastructure/sequelize/o-auth-sequelize-authorization-code.repository.ts:37-42` — `consumeCode(id)`: `UPDATE ... SET is_used = true WHERE id = ? AND is_used = false`; devuelve `affectedCount === 1`.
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

- `backend/src/@app/o-auth/flows/application/authorize/o-auth-authorize.handler.ts:124-135` — fija `expiresAt = now + ttlSeconds`; `OAUTH_AUTHORIZATION_CODE_TTL` con default 60 s y guard `Number.isFinite`.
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
| Estado    | `active`                                                                       |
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
