## Why

Catalyst hoy solo sabe **consumir** tokens emitidos por un HUB externo (modo `aurora-hub-consumer`). Para reemplazar al aurora legacy como proveedor de identidad —objetivo declarado en `[[project_authentication_restructure]]`— catalyst tiene que aprender a **emitir** tokens él mismo. Sin eso, una instalación catalyst no puede operar autónoma: necesita un legacy aurora corriendo al lado para autenticar usuarios.

Phase 1 (archivada el 2026-05-22) dejó la infraestructura preparada: existe `AuthenticationStrategyPort`, el factory selecciona adapters por env var `OAUTH_STRATEGY`, y el módulo `@aurora/modules/authentication/` está listo para alojar un segundo adapter. Phase 2 es completar esa promesa con el adapter `local-provider` y todo lo que necesita para funcionar: el endpoint OAuth2 (RFC 6749 §4.3 Password Grant + §6 Refresh Token), el aggregate `OAuthCredential` que registra cada emisión, la firma JWT con clave local, el endpoint JWKS para que OTRAS instancias catalyst (en modo consumer) puedan validar contra esta, y la limpieza periódica de tablas de tokens.

El alcance se diseña en modo REDESIGN (no port 1:1 del legacy): se aplica el patrón Hexagonal con ports cross-BC siguiendo el skill `catalyst-cross-bounded-context-ports`, los handlers se parten por grant type según `catalyst-handler-composer`, y el endpoint sigue RFC 6749 estricto (form-urlencoded + snake_case + códigos de error estándar) en lugar de la variante JSON+camelCase del legacy. Eso convierte el `/oauth/token` en un endpoint interoperable con clientes OAuth2 genéricos del ecosistema.

## What Changes

- **Crear `OAuthCredential` aggregate** en `blueprint/o-auth/credential.aurora.yaml` con campos: `id`, `rowId`, `grantType` (enum: PASSWORD, REFRESH_TOKEN, AUTHORIZATION_CODE), `accountId`, `accessTokenId`, `refreshTokenId`, `ipAddress`, `userAgent`, `createdAt`, `updatedAt`, `deletedAt`. CRUD scaffold generado con `catalyst generate`.
- **Añadir endpoint** `POST /api/oauth/token` (RFC 6749 estricto): autenticación de cliente vía `Authorization: Basic`, body `application/x-www-form-urlencoded` con `grant_type=password|refresh_token`, respuesta JSON con `access_token`, `token_type`, `expires_in`, `refresh_token`, `scope`, errores RFC 6749 §5.2 (`invalid_request`, `invalid_client`, `invalid_grant`, `unauthorized_client`, `unsupported_grant_type`).
- **Handler split** por grant type (skill `catalyst-handler-composer`): `IssueTokenPasswordHandler` y `IssueTokenRefreshHandler`, cada uno con su servicio + tests. El controller hace dispatch por `grant_type`.
- **Tres ports cross-BC** declarados en `@aurora/modules/authentication/domain/ports/`: `ICredentialVerifier` (verifica `username+password` → `accountId`), `IAccountLoader` (carga `IamAccount` con roles), `IJwtSigner` (firma JWT con clave privada RS256). Adapters en `@bridges/` siguiendo skill `catalyst-cross-bounded-context-ports`.
- **`LocalProviderAdapter`** en `@aurora/modules/authentication/infrastructure/strategies/local-provider.adapter.ts` implementando `IAuthenticationStrategy`. El factory `authentication-strategy.factory.ts` lo añade como case del switch (segundo adapter después de `aurora-hub-consumer`).
- **JWKS controller** `GET /.well-known/jwks.json` que lee `oauth-public.key` y sirve el JWK en formato RFC 7517. Permite que otras instancias catalyst en modo `aurora-hub-consumer` apuntando a esta validen los tokens emitidos.
- **Token retention service** con `@nestjs/schedule` (`@Cron('0 3 * * *')`) que purga `OAuthAccessToken`, `OAuthRefreshToken` y `OAuthCredential` según retención configurable por env var (defaults: 7d, 7d, 90d).
- **Rate limiting TIER 1** vía `@nestjs/throttler` en `/api/oauth/token`: 5 requests/min por IP (configurable). Aplica solo a este endpoint por ahora; política tiered global queda para proposal separada.
- **JWT payload simplificado**: `{ aci, iss, iat, exp }`. Sin `dPermissions`/`dApplicationCodes`/`dTenants` embebidos (a diferencia del legacy). El consumer hidrata via `iamMeAccount` query con cache de 5 min.
- **Env vars nuevos**: `OAUTH_PRIVATE_KEY_PATH`, `OAUTH_PUBLIC_KEY_PATH`, `JWT_ACCESS_TTL_SECONDS` (default 3600), `JWT_REFRESH_TTL_SECONDS` (default 2592000), `OAUTH_ACCESS_TOKEN_RETENTION_DAYS` (default 7), `OAUTH_REFRESH_TOKEN_RETENTION_DAYS` (default 7), `OAUTH_CREDENTIAL_RETENTION_DAYS` (default 90), `THROTTLE_OAUTH_TOKEN_LIMIT` (default 5), `THROTTLE_OAUTH_TOKEN_TTL_MS` (default 60000).
- **Keys** se generan con el comando `catalyst keys` ya existente en `aurora-catalyst-cli`. La clave privada se encripta manualmente con SOPS (`sops -e -i backend/.keys/oauth-private.key`); la pública se commitea en claro. Workflow documentado en `backend/README.md`.

**Fuera de scope:**

- Authorization Code grant (`grant_type=authorization_code`) — proposal futura si aplica.
- Form de login en el frontend — proposal `add-local-provider-login-form` (Phase 2.2).
- Adaptador OIDC externo (Keycloak/Auth0/Azure) — Phase 3.
- Modo `standalone` (no-auth) — aplazado indefinidamente.
- Política tiered de rate limiting para todos los endpoints — proposal `add-tiered-rate-limiting`.
- Flag `--sops` en `catalyst keys` para encriptar al generar — proposal en `aurora-catalyst-cli`.
- Token revocation endpoint (`/oauth/revoke` RFC 7009) — proposal futura si se demanda.

## Capabilities

### New Capabilities

- `oauth-token-issuance`: define el endpoint OAuth2 `/api/oauth/token` (Password Grant + Refresh Token Grant), el endpoint JWKS, el aggregate `OAuthCredential` como log de emisión, el servicio de retención periódica, y el rate limiting del endpoint. Cubre la capacidad de catalyst de actuar como **emisor** de tokens OAuth2 RFC 6749 compatibles.

### Modified Capabilities

- `backend-authentication`: añade `local-provider` como valor válido de `OAUTH_STRATEGY`, declara los tres ports cross-BC (`ICredentialVerifier`, `IAccountLoader`, `IJwtSigner`) en `domain/ports/`, define el adapter `LocalProviderAdapter`, y actualiza el factory para resolver entre `aurora-hub` y `local-provider`. También documenta el rename de la env var (`AUTH_STRATEGY` → `OAUTH_STRATEGY`) ya aplicado fuera de OpenSpec.

## Business rules affected

None.

## Impact

- **Código backend (nuevo):**
  - `blueprint/o-auth/credential.aurora.yaml` — schema del aggregate.
  - `backend/src/@app/o-auth/credential/` — CRUD generado por Catalyst (~8 handlers + domain + infrastructure).
  - `backend/src/@app/oauth/issue-token/` — handlers `password` y `refresh` con sus services.
  - `backend/src/@api/oauth/controllers/issue-token.controller.ts` — endpoint `/api/oauth/token`.
  - `backend/src/@api/oauth/controllers/jwks.controller.ts` — endpoint `/.well-known/jwks.json`.
  - `backend/src/@aurora/modules/authentication/domain/ports/` — 3 ports nuevos.
  - `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider.adapter.ts` — nuevo adapter.
  - `backend/src/@aurora/modules/authentication/infrastructure/retention/token-retention.service.ts` — cron.
  - `backend/src/@bridges/oauth/` — 3 cross-BC adapters.
- **Código backend (modificado):**
  - `backend/src/@aurora/modules/authentication/infrastructure/factory/authentication-strategy.factory.ts` — segundo case en el switch.
  - `backend/src/@aurora/modules/authentication/authentication.module.ts` — registra `LocalProviderAdapter`, retention service.
  - `backend/src/app.module.ts` — importa el módulo `Oauth` nuevo (controllers).
- **Schema/Migration:** una migración Sequelize nueva para crear la tabla `o_auth_credential`.
- **Dependencias externas (nuevas):** `@nestjs/throttler`, `@nestjs/schedule`, `@nestjs/jwt`. Verificar versiones compatibles con NestJS 11.
- **Keys:** `backend/.keys/oauth-private.key` (SOPS-encrypted, commited), `backend/.keys/oauth-public.key` (plain, commited).
- **Documentación:** `backend/README.md` con la sección "Local Provider Setup" (generar keys, SOPS, env vars).
- **Tests:** unit tests para cada handler nuevo, e2e test del flujo password grant + refresh token (cuando se arregle el `jest-e2e.json` config).
- **Comportamiento end-to-end:**
  - Despliegues existentes con `OAUTH_STRATEGY=aurora-hub` (o sin la variable) funcionan idénticos a hoy. CERO regresión.
  - Despliegues nuevos con `OAUTH_STRATEGY=local-provider` pueden emitir tokens propios via `POST /api/oauth/token`.
  - Una segunda instalación catalyst con `OAUTH_STRATEGY=aurora-hub` y `OAUTH_HUB_SERVER_URL` apuntando a la instalación `local-provider` valida correctamente los tokens emitidos por esta.
- **Frontend:** no se toca. El form de login es Phase 2.2.
- **CLI (`aurora-catalyst-cli`):** no se toca. El comando `catalyst keys` ya existe; este cambio solo lo usa.
