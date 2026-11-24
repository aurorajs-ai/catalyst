---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/credential
last_updated: 2026-10-18
keywords:
  - impersonación
  - impersonation
  - act claim
  - actor claim
  - suplantación de cuenta
  - account impersonation
  - grantType IMPERSONATION
  - auditoría de credenciales
  - credential audit trail
  - impersonatorAccountId
paths:
  - backend/src/@app/o-auth/credential/**
  - backend/src/@app/o-auth/flows/application/impersonate-token/**
  - backend/src/@app/o-auth/flows/domain/impersonation-privilege-denylist.ts
  - backend/src/@api/o-auth/flows/resolvers/o-auth-create-impersonate-token.resolver.ts
---

# Reglas de OAuth Credential

> **Glosario**:
>
> - **OAuthCredential**: fila de auditoría (nunca un almacén de secretos) que registra cada emisión de tokens, incluida la impersonación.
> - **impersonación**: sesión de soporte/administración que actúa como otra cuenta a través de un flujo dedicado, nunca por `POST /api/oauth/token`.

---

## BR-OAUTH-CREDENTIAL-001 — Vetos anti-escalada de la impersonación (cadena, auto-impersonación y objetivo privilegiado)

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------ |
| Estado    | `active`                                                                 |
| Severidad | `blocking`                                                               |
| Origen    | openspec/changes/archive/2026-08-31-add-account-impersonation/proposal.md |

### Enunciado

La emisión de un token de impersonación se rechaza si se cumple cualquiera de tres vetos: el solicitante ya actúa impersonado (V2, cadena), el objetivo es el propio solicitante (V3, auto-impersonación), o el objetivo posee alguna permission de la lista de denegación de privilegios (V1). V1 se evalúa siempre contra un snapshot de permisos refrescado en modo `strict`: si el refresco falla, la petición **falla cerrada** en vez de decidir sobre datos posiblemente obsoletos.

### Casos exhaustivos

| #   | Situación                                                                                                                   | Resultado                                                                                            |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | El token del solicitante ya lleva `act` (`requesterImpersonatedBy` con valor)                                                | `ImpersonationChainError` (V2), sin cargar ninguna cuenta                                             |
| 2   | `requesterImpersonatedBy` es `null` o `undefined`                                                                           | V2 no aplica; continúa la evaluación (comprobación por truthiness, no `!== null`)                     |
| 3   | `targetAccountId === requesterAccountId`                                                                                     | `ImpersonationSelfError` (V3), sin cargar ninguna cuenta                                              |
| 4   | El refresco `strict` del snapshot de permisos del objetivo falla                                                            | `ImpersonationPermissionRefreshFailedError` (503); V1 no se evalúa nunca                              |
| 5   | El objetivo no existe, o existe con `isActive === false`                                                                     | `ImpersonationTargetNotFoundError` en ambos casos: la negativa no revela cuál de los dos aplicó       |
| 6   | El objetivo no tiene `clientId`                                                                                              | `ImpersonationTargetNoClientError`                                                                    |
| 7   | El objetivo posee una permission del suelo (`iam.role.create`, `tools.keyValue.update`, `oAuth.authorizationCode.create`, …) | `ImpersonationTargetPrivilegedError` (V1); el servicio de emisión no se ejecuta                       |
| 8   | El objetivo solo posee permissions de solo lectura (`.access` / `.get`) de módulos con prefijo denegado                      | Se permite: el prefijo de módulo no cubre el par de solo lectura                                      |
| 9   | El objetivo posee `oAuth.accessToken.get`, `oAuth.refreshToken.get` o `oAuth.authorizationCode.get`                          | `ImpersonationTargetPrivilegedError`: entradas exactas que sí cubren el verbo de lectura              |
| 10  | El key-value `oAuth.impersonation.privilegeDenylist` declara entradas adicionales                                            | La lista efectiva es `SUELO ∪ configurado`: la configuración amplía cobertura, nunca la reduce        |
| 11  | Ese key-value está ausente, es ilegible, está malformado o vale `[]`                                                        | La lista efectiva es exactamente el suelo; V1 no se puede desactivar desde dentro de una impersonación |

### Implementa

- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.ts:78` — V2, veto de cadena.
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.ts:83` — V3, veto de auto-impersonación.
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.ts:93-98` — carga del objetivo con `refreshPermissions: 'strict'`; el fallo se traduce a `ImpersonationPermissionRefreshFailedError`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.ts:101-107` — objetivo inexistente o inactivo (mismo error) y objetivo sin `clientId`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.ts:113-118` — V1: resuelve la lista y la aplica sobre `target.dPermissions.all`.
- `backend/src/@app/o-auth/flows/domain/impersonation-privilege-denylist.ts:141` — `DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST`, el suelo no anulable.
- `backend/src/@app/o-auth/flows/domain/impersonation-privilege-denylist.ts:178` — `permissionGrantsPrivilege`: prefijo de módulo salvo `.access`/`.get`, o igualdad exacta.
- `backend/src/@app/o-auth/flows/domain/impersonation-privilege-denylist.ts:206-238` — `resolveImpersonationPrivilegeDenylist`: `SUELO ∪ configurado`, con fallback al suelo ante ausencia, error o malformación.
- `backend/src/@app/o-auth/flows/domain/errors/impersonation-target-privileged.error.ts` — el rechazo tipado de V1.

### Tests

- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'throws ImpersonationChainError regardless of the target, without loading any account'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'F4 — does NOT throw when requesterImpersonatedBy is undefined (defensive truthiness check, not strict !== null)'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'throws ImpersonationSelfError without loading any account'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'throws ImpersonationPermissionRefreshFailedError and never calls the service — V1 must not evaluate a possibly-stale snapshot'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'throws ImpersonationTargetNotFoundError when the target is inactive'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'throws ImpersonationTargetNoClientError when the target has no clientId'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'refuses a target holding a deny-listed WRITE permission (iam.role.create), not just the founding literal'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'allows a target holding only genuinely read-only permissions (tools.keyValue.access, iam.role.get)'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.spec.ts:'an explicit empty-array override still refuses a floor permission — the floor cannot be zeroed out from inside an impersonated session (NEW-1)'`
- `backend/src/@app/o-auth/flows/domain/impersonation-privilege-denylist.spec.ts:'unions the configured array with the floor — it can ADD entries, never replace them'`
- `backend/src/@app/o-auth/flows/domain/impersonation-privilege-denylist.spec.ts:'falls back to the DEFAULT deny-list — never an empty list — when the key is absent (null)'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-001** — la impersonación es la cuarta vía de emisión que recalcula `dPermissions` en la carga; aquí, además, en modo `strict`.
- **BR-OAUTH-CREDENTIAL-002** — solo tras pasar los tres vetos se firma el token de impersonación.
- **BR-OAUTH-CREDENTIAL-003** — solo una emisión que pasa los vetos deja fila de auditoría.

---

## BR-OAUTH-CREDENTIAL-002 — El token de impersonación es solo access token, de TTL corto y no renovable

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------ |
| Estado    | `derogated`                                                                 |
| Severidad | `blocking`                                                               |
| Origen    | openspec/changes/archive/2026-08-31-add-account-impersonation/proposal.md |

### Enunciado

Una impersonación emite **un único access token** que lleva el claim `act`; no se firma ni se persiste refresh token, así que la sesión impersonada no se puede renovar y muere con su TTL. Ese TTL es de 900 s por defecto y se configura con `JWT_IMPERSONATION_TTL_SECONDS` dentro del rango `(0, 3600]`; cualquier valor fuera de rango o no numérico cae al default y registra el motivo.

### Casos exhaustivos

| #   | Situación en la firma                                              | Resultado                                                              |
| --- | ------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | Carga con `act` y sin `ttlSeconds` explícito                        | TTL = `JWT_IMPERSONATION_TTL_SECONDS` (default 900 s)                   |
| 2   | Carga sin `act`                                                     | TTL = `JWT_ACCESS_TTL_SECONDS` (default 3600 s), sin cambios            |
| 3   | `ttlSeconds` explícito en la llamada, con `act` presente            | Gana el override explícito                                              |
| 4   | `JWT_IMPERSONATION_TTL_SECONDS` no finito, `<= 0` o `> 3600`        | Cae a 900 s y deja traza del motivo                                     |
| 5   | `JWT_IMPERSONATION_TTL_SECONDS = 3600` (límite superior exacto)     | Se acepta                                                               |
| 6   | Emisión de impersonación completa                                   | Una fila `OAuthAccessToken` y cero filas de refresh                     |
| 7   | Respuesta al cliente                                                | `{ accessToken, tokenType, expiresIn }`; no existe el campo `refreshToken` |

### Implementa

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts:134` — un token con `act` toma el TTL de impersonación; sin `act` toma el de access.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts:16-41` — default de 900 s, tope de 3600 s y fallback ante configuración inválida.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:93-96` — firma un solo access token con `act`, sin pasar `ttlSeconds`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:111-119` — persiste solo la fila de access token; no hay servicio de refresh inyectado.

### Tests

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.spec.ts:'defaults an impersonation token (act present, no explicit ttlSeconds) to JWT_IMPERSONATION_TTL_SECONDS'`
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.spec.ts:'honors a ttlSeconds override without disturbing JWT_ACCESS_TTL_SECONDS'`
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.spec.ts:'accepts a valid value at the upper boundary (3600s exactly)'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'signs ONE access token carrying act and relies on the signer for the impersonation TTL'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'persists NO refresh token — no refresh-token service is even injected'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'returns { accessToken, tokenType, expiresIn } — no refreshToken field at all'`

### Reglas relacionadas

- **BR-OAUTH-CREDENTIAL-001** — los tres vetos deciden si se llega siquiera a firmar este token.
- **BR-OAUTH-CREDENTIAL-003** — la misma emisión escribe la fila de auditoría con `refreshTokenId: null`.

---

### Derogación

Derogada el 2026-10-01 a partir del cambio archivado `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-OAUTH-CREDENTIAL-003 — Toda impersonación deja fila de auditoría con grantType IMPERSONATION y las dos cuentas

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------ |
| Estado    | `derogated`                                                                 |
| Severidad | `blocking`                                                               |
| Origen    | openspec/changes/archive/2026-08-31-add-account-impersonation/proposal.md |

### Enunciado

Cada impersonación con éxito escribe **exactamente una** fila `OAuthCredential` con `grantType: 'IMPERSONATION'`, `accountId` igual a la cuenta objetivo, `impersonatorAccountId` igual al operador real y `refreshTokenId: null`. `ipAddress` y `userAgent` se truncan a 45 y 255 caracteres antes de insertar, para degradar el dato en vez de romper la inserción.

### Casos exhaustivos

| #   | Situación                                                          | Fila de auditoría                                                                                             |
| --- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | Impersonación con éxito                                             | 1 fila: `IMPERSONATION`, `accountId` = objetivo, `impersonatorAccountId` = solicitante, `refreshTokenId` = null |
| 2   | Cualquiera de los tres vetos, o un objetivo rechazado               | 0 filas: el servicio de emisión no llega a ejecutarse                                                           |
| 3   | El objetivo desaparece o se desactiva entre el veto y la emisión    | 0 filas: la re-comprobación defensiva rechaza antes de escribir                                                 |
| 4   | `userAgent` de más de 255 caracteres                                | Se trunca a 255                                                                                                 |
| 5   | `ipAddress` de más de 45 caracteres                                 | Se trunca a 45 (`varchar(45)`, cubre IPv6 con sufijo de zona)                                                   |
| 6   | `ipAddress` o `userAgent` nulos                                     | Se persisten como `null`, sin truncado                                                                          |
| 7   | Consulta `oAuthGetCredentials` sobre la cuenta que actúa            | Devuelve la fila con el actor seleccionable, sin error de enum                                                  |

### Implementa

- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:123-135` — escribe la fila con ambas cuentas, `refreshTokenId: null` e `ip`/`user-agent` truncados.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:66-72` — re-comprobación defensiva: un objetivo que desaparece o se desactiva no deja fila.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:145-148` — `truncate`: respeta `null` y recorta por longitud.
- `backend/src/@app/o-auth/credential/domain/o-auth-credential.field-schema.ts:25` — el enum de `grantType` incluye `IMPERSONATION`.
- `backend/src/@app/o-auth/credential/domain/o-auth-credential.field-schema.ts:40` — la columna `impersonatorAccountId`.

### Tests

- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'persists exactly one OAuthCredential row: grantType IMPERSONATION, target as accountId, requester as impersonatorAccountId, null refreshTokenId'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'truncates userAgent longer than 255 chars on the credential row'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'F11 — truncates ipAddress longer than 45 chars on the credential row (symmetric with userAgent)'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'S3 — throws ImpersonationTargetNotFoundError if the target became inactive between the handler check and this load (race condition)'`
- `backend/test/acceptance/o-auth/impersonate-token-guarded-transports.e2e-spec.ts:'issues an access-token-only credential with five JWT claims including act, and writes one audit row'`
- `backend/test/acceptance/o-auth/impersonate-token-guarded-transports.e2e-spec.ts:'is queryable by acting account via oAuthGetCredentials, with the actor selectable — no enum error'`

### Reglas relacionadas

- **BR-OAUTH-CREDENTIAL-001** — sin pasar los vetos no hay emisión y, por tanto, no hay fila.
- **BR-OAUTH-CREDENTIAL-002** — la ausencia de refresh token es lo que hace que `refreshTokenId` sea siempre `null` aquí.

---

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-OAUTH-CREDENTIAL-004 — El token de impersonación es solo access token, de TTL corto y no renovable, con respuesta REST RFC 6749 (sucesora de BR-OAUTH-CREDENTIAL-002)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Sucesora de **BR-OAUTH-CREDENTIAL-002**; todo lo que esa regla fijaba sigue igual salvo la forma de la respuesta REST. Una impersonación emite **un único access token** con el claim `act`; no se firma ni se persiste refresh token, así que la sesión no se renueva y muere con su TTL (900 s por defecto, configurable con `JWT_IMPERSONATION_TTL_SECONDS` en `(0, 3600]`; fuera de rango cae al default). La respuesta del endpoint REST sigue RFC 6749 §5.1: `{ access_token, token_type, expires_in }`; el resolver GraphQL mantiene `{ accessToken, tokenType, expiresIn }`. El token hereda el `aud` del bearer del operador, porque la impersonación no autentica cliente.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Carga con `act` y sin `ttlSeconds` explícito | TTL = `JWT_IMPERSONATION_TTL_SECONDS` (default 900 s) |
| 2 | Carga sin `act` | TTL = `JWT_ACCESS_TTL_SECONDS` (default 3600 s) |
| 3 | `ttlSeconds` explícito con `act` | Gana el override explícito |
| 4 | `JWT_IMPERSONATION_TTL_SECONDS` no finito, `<= 0` o `> 3600` | Cae a 900 s y deja traza del motivo |
| 5 | `JWT_IMPERSONATION_TTL_SECONDS = 3600` | Se acepta |
| 6 | Emisión completa | Una fila `OAuthAccessToken` y cero filas de refresh |
| 7 | Respuesta REST | `{ access_token, token_type: "Bearer", expires_in }`; no existe `refresh_token` |
| 8 | Respuesta GraphQL | `{ accessToken, tokenType, expiresIn }` |
| 9 | `aud` del token emitido | El del bearer del operador que impersona |

### Implementa

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts`:16-41 y :126-152 — TTL por `act`, tope y fallback; `signAccess` con `jti`, `client_id` y `aud`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts` — un solo access token con `act`, sin refresh.
- `o-auth-create-impersonate-token.controller.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — mapeo a la respuesta RFC 6749.

### Tests

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.spec.ts`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts`
- `backend/src/@api/o-auth/flows/controllers/o-auth-create-impersonate-token.controller.spec.ts`
- `backend/src/@api/o-auth/flows/resolvers/o-auth-create-impersonate-token.resolver.spec.ts`

### Reglas relacionadas

- **BR-OAUTH-CREDENTIAL-002** — regla derogada que esta sucede.
- **BR-OAUTH-CREDENTIAL-001** y **BR-OAUTH-CREDENTIAL-003** — vetos previos y fila de auditoría, sin cambios.
- **BR-OAUTH-HUBSESSION-005** — un token con `act` no crea hub_session.

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-OAUTH-CREDENTIAL-005 — La respuesta GraphQL de la impersonación devuelve el token con sus miembros RFC 6749

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md`                |

### Enunciado

Sucesora de **BR-OAUTH-CREDENTIAL-004**; conserva todo lo que esa regla fijaba salvo el transporte: la ruta REST `POST /api/o-auth/impersonate` está retirada y la mutación GraphQL `oAuthCreateImpersonateToken` es el único transporte. Una impersonación emite **un único access token** con el claim `act`, sin refresh token, de TTL corto (900 s por defecto, configurable con `JWT_IMPERSONATION_TTL_SECONDS` en `(0, 3600]`), y la mutación lo devuelve con los miembros de RFC 6749 §5.1 en camelCase: `{ accessToken, tokenType, expiresIn }`, sin `refreshToken`. El token hereda el `aud` del bearer del operador, porque la impersonación no autentica cliente.

### Casos exhaustivos

| #   | Situación                                                          | Resultado                                                                         |
| --- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| 1   | Carga con `act` y sin `ttlSeconds` explícito                       | TTL = `JWT_IMPERSONATION_TTL_SECONDS` (default 900 s)                             |
| 2   | Carga sin `act`                                                    | TTL = `JWT_ACCESS_TTL_SECONDS` (default 3600 s)                                   |
| 3   | `ttlSeconds` explícito con `act`                                   | Gana el override explícito                                                        |
| 4   | `JWT_IMPERSONATION_TTL_SECONDS` no finito, `<= 0` o `> 3600`       | Cae a 900 s y deja traza del motivo                                               |
| 5   | `JWT_IMPERSONATION_TTL_SECONDS = 3600`                             | Se acepta                                                                         |
| 6   | Emisión completa                                                   | Una fila `OAuthAccessToken` y cero filas de refresh                               |
| 7   | Respuesta de `oAuthCreateImpersonateToken`                         | `{ accessToken, tokenType: "Bearer", expiresIn }`; el tipo no tiene `refreshToken` |
| 8   | `aud` del token emitido                                            | El del bearer del operador que impersona                                          |
| 9   | El solicitante no trae audiencia (su principal no viene de un token) | `ImpersonationUnavailableError`; no se firma ni se persiste nada                |

### Implementa

- `backend/src/@api/o-auth/flows/resolvers/o-auth-create-impersonate-token.resolver.ts:40` — mutación `oAuthCreateImpersonateToken`, único transporte.
- `backend/src/@api/o-auth/flows/resolvers/o-auth-create-impersonate-token.resolver.ts:82-90` — mapeo a `{ accessToken, tokenType, expiresIn }`.
- `backend/src/@api/o-auth/flows/graphql/flows.graphql:20-24` — el tipo `OAuthImpersonateTokens`, sin campo `refreshToken`.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts:16-45` — default de 900 s, tope de 3600 s y fallback ante configuración inválida.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts:125-152` — `signAccess`: un token con `act` toma el TTL de impersonación; lleva `jti`, `client_id` y `aud`.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:80-82` — sin audiencia del solicitante no hay emisión.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:105-131` — firma un solo access token con `act` y `clientId` = audiencia del operador; persiste solo la fila de access token.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:149-153` — respuesta sin refresh token.

### Tests

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.spec.ts:'defaults an impersonation token (act present, no explicit ttlSeconds) to JWT_IMPERSONATION_TTL_SECONDS'`
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.spec.ts:'honors a ttlSeconds override without disturbing JWT_ACCESS_TTL_SECONDS'`
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.spec.ts:'falls back to the 900s default when the configured value exceeds the sane upper clamp (3600s)'`
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.spec.ts:'accepts a valid value at the upper boundary (3600s exactly)'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'signs ONE access token carrying act and the operator audience, and relies on the signer for the impersonation TTL'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'inherits the operator audience: an impersonation has no client authentication of its own'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'refuses when the requester principal carries no audience (it did not come from a token)'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'persists NO refresh token — no refresh-token service is even injected'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'returns { accessToken, tokenType, expiresIn } — no refreshToken field at all'`
- `backend/src/@api/o-auth/flows/resolvers/o-auth-create-impersonate-token.resolver.spec.ts:'keeps the camelCase GraphQL members: accessToken, tokenType, expiresIn'`
- `backend/test/acceptance/o-auth/impersonate-token-guarded-transports.e2e-spec.ts:'issues an access-token-only credential with the standard claims including act.sub, and writes one audit row'`

### Reglas relacionadas

- **BR-OAUTH-CREDENTIAL-004** — regla derogada que esta sucede (retirada la respuesta REST).
- **BR-OAUTH-CREDENTIAL-001** y **BR-OAUTH-CREDENTIAL-006** — vetos previos y fila de auditoría, sin cambios.
- **BR-OAUTH-HUBSESSION-005** — un token con `act` no crea hub_session.

---

## BR-OAUTH-CREDENTIAL-006 — Toda impersonación correcta escribe su fila de auditoría con el actor y la cuenta destino

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md`                |

### Enunciado

Sucesora de **BR-OAUTH-CREDENTIAL-003**; conserva el invariante de escritura y retira el caso de lectura, porque ninguna operación GraphQL ni REST lee ya la auditoría de credenciales (`oAuthGetCredentials` y el resto de lecturas de `o-auth/credential` están retiradas). Cada impersonación con éxito escribe **exactamente una** fila `OAuthCredential` con `grantType: 'IMPERSONATION'`, `accountId` igual a la cuenta objetivo, `impersonatorAccountId` igual al operador real y `refreshTokenId: null`; `ipAddress` y `userAgent` se truncan a 45 y 255 caracteres antes de insertar. La fila se consulta directamente en la tabla `o_auth_credential`, filtrable por `impersonator_account_id`.

### Casos exhaustivos

| #   | Situación                                                          | Fila de auditoría                                                                                              |
| --- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| 1   | Impersonación con éxito                                            | 1 fila: `IMPERSONATION`, `accountId` = objetivo, `impersonatorAccountId` = solicitante, `refreshTokenId` = null |
| 2   | Cualquiera de los tres vetos, o un objetivo rechazado              | 0 filas: el servicio de emisión no llega a ejecutarse                                                           |
| 3   | El objetivo desaparece o se desactiva entre el veto y la emisión   | 0 filas: la re-comprobación defensiva rechaza antes de escribir                                                 |
| 4   | `userAgent` de más de 255 caracteres                               | Se trunca a 255                                                                                                 |
| 5   | `ipAddress` de más de 45 caracteres                                | Se trunca a 45 (`varchar(45)`, cubre IPv6 con sufijo de zona)                                                   |
| 6   | `ipAddress` o `userAgent` nulos                                    | Se persisten como `null`, sin truncado                                                                          |
| 7   | Auditoría filtrada por la cuenta que actúa                         | Se lee de la tabla `o_auth_credential` por `impersonator_account_id`; ya no existe lectura GraphQL ni REST      |

### Implementa

- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:135-147` — escribe la fila con ambas cuentas, `refreshTokenId: null` e `ip`/`user-agent` truncados.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:70-76` — re-comprobación defensiva: un objetivo que desaparece o se desactiva no deja fila.
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts:157-160` — `truncate`: respeta `null` y recorta por longitud.
- `backend/src/@app/o-auth/credential/domain/o-auth-credential.field-schema.ts:25` — el enum de `grantType` incluye `IMPERSONATION`.
- `backend/src/@app/o-auth/credential/domain/o-auth-credential.field-schema.ts:46` — la columna `impersonatorAccountId`.

### Tests

- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'persists exactly one OAuthCredential row: grantType IMPERSONATION, target as accountId, requester as impersonatorAccountId, null refreshTokenId'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'truncates userAgent longer than 255 chars on the credential row'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'F11 — truncates ipAddress longer than 45 chars on the credential row (symmetric with userAgent)'`
- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.spec.ts:'S3 — throws ImpersonationTargetNotFoundError if the target became inactive between the handler check and this load (race condition)'`
- `backend/test/acceptance/o-auth/impersonate-token-guarded-transports.e2e-spec.ts:'issues an access-token-only credential with the standard claims including act.sub, and writes one audit row'`
- `backend/test/acceptance/o-auth/impersonate-token-guarded-transports.e2e-spec.ts:'records the impersonation in the audit log, filterable by acting account'`

### Reglas relacionadas

- **BR-OAUTH-CREDENTIAL-003** — regla derogada que esta sucede (retirada la lectura `oAuthGetCredentials`).
- **BR-OAUTH-CREDENTIAL-001** — sin pasar los vetos no hay emisión y, por tanto, no hay fila.
- **BR-OAUTH-CREDENTIAL-005** — la ausencia de refresh token es lo que hace que `refreshTokenId` sea siempre `null` aquí.
