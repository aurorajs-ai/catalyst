---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/client
last_updated: 2026-10-17
keywords:
  - cliente inactivo
  - inactive client
  - isActive
  - grant type
  - selección de cliente
  - client selection
paths:
  - backend/src/@app/o-auth/client/**
  - backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts
  - backend/src/@app/o-auth/flows/application/create-token/**
  - backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts
---

# Reglas de OAuth Client

> **Glosario**:
>
> - **OAuthClient**: configuración de un grant (`AUTHORIZATION_CODE`, `CLIENT_CREDENTIALS`, `REFRESH_TOKEN`) que una o varias `OAuthApplication` enlazan por la tabla pivote. El `client_id` público es el `code` de la aplicación, no el id del cliente.

---

## BR-OAUTH-CLIENT-001 — Un cliente inactivo se trata como inexistente

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | openspec/changes/archive/2026-10-17-add-oauth-client-credentials-grant/proposal.md                   |

### Enunciado

Un `OAuthClient` con `isActive: false` se trata exactamente como si no existiera en todos los grants del endpoint de token y en `/authorize`: se descarta antes de contar los candidatos del grant, de modo que uno inactivo junto a uno activo no vuelve ambigua la selección. El mismo criterio se aplica al cliente emisor de un refresh token, que cuenta como uno que no pertenece a la aplicación.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Solo hay cliente inactivo para el grant (`client_credentials`, `authorization_code` en `/token` o en `/authorize`) | `unauthorized_client`, igual que sin cliente |
| 2 | Un cliente activo y otro inactivo del mismo grant | Se elige el activo; sin error 500 |
| 3 | Dos clientes activos del mismo grant | Error 500 sin elegir |
| 4 | `refresh_token` con el cliente emisor inactivo | `unauthorized_client`, igual que un emisor que no pertenece a la aplicación; antes de rotar o revocar nada |
| 5 | `authorization_code` con el cliente inactivo | `unauthorized_client`; el código no se consume |
| 6 | `GET /o-auth/logout` con solo un cliente inactivo | La sesión se revoca y la cookie se borra antes de resolver el cliente; después responde 400 `unauthorized_client` en lugar de la redirección |

### Implementa

- `backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts:34` — `oAuthSelectApplicationClient` filtra por `isActive` y grant antes de contar; `:39` cero candidatos lanza `UnauthorizedClientError`; `:40` más de uno lanza `InternalServerErrorException`. Lo comparten `client_credentials`, `authorization_code` (`/token`) y `/authorize`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts:92` — la comprobación de vínculo exige `client.isActive`; `:95` lanza `UnauthorizedClientError` antes de rotar.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:86` — resuelve el cliente con el selector compartido antes de consumir el código.
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts:69` — revoca la sesión y `:71` borra la cookie; `:80` resuelve el cliente, de modo que un cliente inactivo corta antes de la redirección.

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.spec.ts:'treats an inactive client as nonexistent: only inactive candidates -> UnauthorizedClientError'`
- `backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.spec.ts:'discards an inactive client before counting: one active plus one inactive selects the active one'`
- `backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.spec.ts:'still fails with a 500 for two ACTIVE clients of the same grant'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'treats an inactive CLIENT_CREDENTIALS client as nonexistent: unauthorized_client, nothing written'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts:'treats an inactive issuing client exactly like one that does not belong, before any rotation'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'treats an inactive AUTHORIZATION_CODE client exactly like a missing one and consumes nothing'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts:'still revokes the session and clears the cookie when the only client is inactive, then rejects with UnauthorizedClientError (no redirect)'`
- `backend/test/acceptance/o-auth/client-credentials.e2e-spec.ts:'treats an inactive CLIENT_CREDENTIALS client as nonexistent even with an active SERVICE account'`

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-007** — el grant `client_credentials` resuelve el cliente con este criterio antes de buscar la cuenta `SERVICE`.
- **BR-OAUTH-ACCESSTOKEN-006** — la misma idea aplicada a la cuenta: una cuenta inactiva no recibe tokens.
