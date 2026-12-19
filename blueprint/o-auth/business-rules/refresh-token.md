---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/refresh-token
last_updated: 2026-12-19
keywords:
  - refresh token
  - token de refresco
  - rotación
  - rotation
  - reutilización
  - reuse detection
  - cadena de rotación
  - rotation chain
  - authorizationCodeId
  - single use
  - un solo uso
  - invalid_grant
paths:
  - blueprint/o-auth/refresh-token.module.yaml
  - backend/src/@app/o-auth/refresh-token/**
  - backend/src/@app/o-auth/flows/application/create-token/**
  - backend/src/@app/o-auth/flows/application/revoke-token/**
---

# Reglas de OAuth Refresh Token

> **Glosario**:
>
> - **rotación**: cada refresh token se usa una sola vez; al canjearlo se emite un par nuevo (access + refresh) y el antiguo queda revocado.
> - **cadena (`authorizationCodeId`)**: refresh tokens que descienden de un mismo canje de authorization code; cada fila guarda el id de ese código (clave foránea real) y cada rotación lo hereda. El código es el grupo de rotación.
> - **detección de reutilización**: presentar un refresh token ya revocado indica que la cadena se filtró; se revocan todos los refresh tokens que comparten su `authorizationCodeId`.

---

## BR-OAUTH-REFRESHTOKEN-002 — Rotación atómica del refresh token; la reutilización de un refresh token revocado revoca todos los refresh tokens de su `authorizationCodeId` (sucesora de BR-OAUTH-REFRESHTOKEN-001)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | T-509                                                                  |

### Enunciado

Sucesora de **BR-OAUTH-REFRESHTOKEN-001**, con el mismo comportamiento; cambia el grupo de rotación, que ahora es el `authorizationCodeId` (clave foránea real al código cuyo canje inició la cadena) y ya no un `familyId` propio. El refresh token es de un solo uso y su rotación es atómica: un `UPDATE ... WHERE id = $1 AND is_revoked = false` deja que **exactamente una** petición revoque el token antiguo. Quien pierde la carrera recibe `invalid_grant` y nada más; su cadena no se revoca, porque es indistinguible de dos pestañas del mismo navegador refrescando a la vez. Presentar un refresh token ya revocado se trata como reutilización: se revocan todos los refresh tokens que comparten su `authorizationCodeId` y los access tokens emparejados, y se responde `invalid_grant`. Todas las causas de fallo del grant devuelven el mismo `invalid_grant` con una única descripción, sin enumerar la causa. No hay ventana de gracia: un refresco repetido tras perder la respuesta cuenta como reutilización.

### Casos exhaustivos

| # | Situación del refresh token presentado | Resultado |
| - | --- | --- |
| 1 | Sin fila con ese `tokenHash`, o caducado | `invalid_grant` |
| 2 | Revocado (ya rotado o cerrado) | Revoca todos los refresh tokens de su `authorizationCodeId` y sus access tokens emparejados; `invalid_grant` |
| 3 | Vivo, pero su access token emparejado ya está revocado | `invalid_grant` |
| 4 | Vivo, el cliente emisor no pertenece a la aplicación autenticada | `unauthorized_client` |
| 5 | Vivo, cuenta inexistente o inactiva | `invalid_grant` |
| 6 | Vivo y gana la rotación | Revoca el refresh y el access antiguos y emite un par nuevo con el mismo `authorizationCodeId` |
| 7 | Vivo y pierde la carrera de rotación | `invalid_grant`; la cadena no se toca |
| 8 | Canje de un authorization code (único grant que abre una cadena) | La fila del refresh token guarda `authorizationCodeId` = id del código canjeado |

### Implementa

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts`:81-86 — reutilización y revocación por `authorizationCodeId`; :136-138 rotación; :166 hereda `authorizationCodeId`.
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.ts`:50 `revokeIfActive` y :67 `revokeByAuthorizationCode`.
- `backend/src/@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.repository.ts`:46 — `revokeByIds`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts`:210 — guarda `authorizationCodeId: authCode.id`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts`
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'concurrent refresh yields exactly one pair, and reusing a rotated token kills the family'

### Reglas relacionadas

- **BR-OAUTH-REFRESHTOKEN-001** — regla derogada que esta sucede (su lápida está en `_tombstones.md`).
- **BR-OAUTH-AUTHCODE-009** — reutilizar el código del que nace la cadena revoca por el mismo `authorizationCodeId`.
- **BR-OAUTH-ACCESSTOKEN-004** — el refresh token se persiste solo como hash.
- **BR-OAUTH-ACCESSTOKEN-006** — la cuenta inactiva no obtiene par nuevo.
- **BR-IAM-ACCOUNT-006** — la revocación por cuenta también cubre estas filas.
