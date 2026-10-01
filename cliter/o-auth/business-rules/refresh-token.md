---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/refresh-token
last_updated: 2026-10-01
keywords:
  - refresh token
  - token de refresco
  - rotación
  - rotation
  - reutilización
  - reuse detection
  - familia de tokens
  - token family
  - single use
  - un solo uso
  - invalid_grant
paths:
  - cliter/o-auth/refresh-token.aurora.yaml
  - backend/src/@app/o-auth/refresh-token/**
  - backend/src/@app/o-auth/flows/application/create-token/**
  - backend/src/@app/o-auth/flows/application/revoke-token/**
---

# Reglas de OAuth Refresh Token

> **Glosario**:
>
> - **rotación**: cada refresh token se usa una sola vez; al canjearlo se emite un par nuevo (access + refresh) y el antiguo queda revocado.
> - **familia (`familyId`)**: cadena de refresh tokens que descienden de un mismo login; los grants `password` y `authorization_code` abren una familia nueva y cada rotación la hereda.
> - **detección de reutilización**: presentar un refresh token ya revocado indica que la cadena se filtró; se revoca toda la familia.

---

## BR-OAUTH-REFRESHTOKEN-001 — Rotación atómica del refresh token; la reutilización de un refresh token revocado revoca toda su familia

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

El refresh token es de un solo uso y su rotación es atómica: un `UPDATE ... WHERE id = $1 AND is_revoked = false` deja que **exactamente una** petición revoque el token antiguo. Quien pierde la carrera recibe `invalid_grant` y nada más; su familia no se revoca, porque es indistinguible de dos pestañas del mismo navegador refrescando a la vez. Presentar un refresh token ya revocado se trata como reutilización: se revocan todos los refresh tokens de su `familyId` y los access tokens emparejados, y se responde `invalid_grant`. Todas las causas de fallo del grant devuelven el mismo `invalid_grant` con una única descripción, sin enumerar la causa. No hay ventana de gracia: un refresco repetido tras perder la respuesta cuenta como reutilización.

### Casos exhaustivos

| # | Situación del refresh token presentado | Resultado |
| - | --- | --- |
| 1 | Sin fila con ese `tokenHash`, o caducado | `invalid_grant` |
| 2 | Revocado (ya rotado o cerrado) | Revoca toda la familia y sus access tokens emparejados; `invalid_grant` |
| 3 | Vivo, pero su access token emparejado ya está revocado | `invalid_grant` |
| 4 | Vivo, el cliente emisor no pertenece a la aplicación autenticada | `unauthorized_client` |
| 5 | Vivo, cuenta inexistente o inactiva | `invalid_grant` |
| 6 | Vivo y gana la rotación | Revoca el refresh y el access antiguos y emite un par nuevo con el mismo `familyId` |
| 7 | Vivo y pierde la carrera de rotación | `invalid_grant`; la familia no se toca |
| 8 | Grants `password` y `authorization_code` | Abren una familia nueva con UUID propio |

### Implementa

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts`:60-111 — refresco, reutilización y rotación; :137 hereda `familyId`.
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.ts`:52 `revokeIfActive` y :69 `revokeFamily`.
- `backend/src/@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.repository.ts`:48 — `revokeByIds`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.ts`:96 y `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts`:158 — `familyId` nuevo.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts`
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'concurrent refresh yields exactly one pair, and reusing a rotated token kills the family'

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-004** — el refresh token se persiste solo como hash.
- **BR-OAUTH-ACCESSTOKEN-005** — la cuenta inactiva no obtiene par nuevo.
- **BR-IAM-ACCOUNT-006** — la revocación por cuenta también cubre estas filas.
