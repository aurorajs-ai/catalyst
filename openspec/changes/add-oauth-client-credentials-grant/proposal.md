## Why

The IAG7 SAP BTP application must download the PDF of every sent invoice from a portal endpoint, and its developer asks to authenticate machine-to-machine with OAuth2 client credentials (RFC 6749 §4.4). The backend's token endpoint issues tokens only for `authorization_code` and `refresh_token`; `grant_type=client_credentials` answers `unsupported_grant_type`, so an external system has no way to obtain a bearer token without a human signing in.

## What Changes

- `POST /api/o-auth/token` accepts `grant_type=client_credentials` (form-urlencoded, REST only; no GraphQL transport is added). The client authenticates with HTTP Basic (RFC 6749 §2.3.1); the `scope` parameter is accepted and ignored.
- Only confidential clients may use the grant (RFC 6749 §4.4): an application that declares `tokenEndpointAuthMethod = NONE` is refused with `unauthorized_client`, and so is an application with no linked `OAuthClient` of grant type `CLIENT_CREDENTIALS`.
- The token acts as a **SERVICE account**: the issuance resolves the single ACTIVE `IamAccount` of type `SERVICE` whose `clientId` is the resolved `CLIENT_CREDENTIALS` client. Zero such accounts → `unauthorized_client`; more than one → fail-closed HTTP 500 (server misconfiguration, never a heuristic pick). The account is loaded with the same `dPermissions`/`dTenants` refresh the other grants use, so `AuthenticationJwtGuard` and `@Auth` authorize it by its permissions like any other account.
- The JWT `sub` and the persisted access-token row carry the SERVICE account id; the TTL is the global `JWT_ACCESS_TTL_SECONDS`. **No refresh token is issued** (RFC 6749 §4.4.3): the response is `{ access_token, token_type: "Bearer", expires_in }`.
- Every successful issuance writes an `OAuthCredential` audit row with the new grant type `CLIENT_CREDENTIALS` and a null `refreshTokenId`. The enum gains the value in `cliter/o-auth/credential.aurora.yaml` and the module is regenerated; the column is `varchar`, so no database migration is needed.
- `invalid_client` responses of the token endpoint carry `WWW-Authenticate: Basic` when the client authenticated with the `Authorization` header (RFC 6749 §5.2 MUST; missing today, for every grant).
- When token issuance is disabled by the active `OAUTH_STRATEGY`, the grant answers a typed HTTP 503 refusal instead of an unhandled 500.
- The `IAccountLoader` port (`ACCOUNT_LOADER`) gains one method to load the service account of a client, implemented by the existing IAM adapter and by the scaffold's anonymous default loader. No new port.
- Documentation drift corrected: the `accountId` description in `cliter/o-auth/access-token.aurora.yaml` (claims it is NULL for client credentials), the grant-type descriptions in `cliter/o-auth/credential.aurora.yaml`, and the Client Credentials Flow and stale "Expiration Config" notes of `cliter/o-auth/CONTEXT.md`.

## Capabilities

### New Capabilities

None. The grant is one more variant of the existing token endpoint; a separate capability would split one endpoint's contract (client authentication, error taxonomy, audit, claims) across two specs.

### Modified Capabilities

- `oauth-token-issuance`: the endpoint supports a third grant and adds `WWW-Authenticate: Basic` on `invalid_client`; the claim, audit-row and permission-refresh requirements extend to `client_credentials`; a new requirement specifies the client credentials grant (confidential-only, SERVICE account resolution, no refresh token, typed 503 refusal).
- `backend-authentication`: the `IAccountLoader` port contract gains the service-account lookup, and the scaffold's framework-default account loader must answer it (no service account exists without IAM).

## Business rules affected

### Existentes

- extiende BR-OAUTH-ACCESSTOKEN-006 — the "no tokens for an inactive account" invariant gains a case row for `client_credentials`: an inactive SERVICE account (also one deactivated between resolution and issuance) receives no token; the refusal is `unauthorized_client`, as for a client with no active service account. The title, the Enunciado and the existing rows (scoped to `refresh_token` and `authorization_code`) are unchanged.
- extiende BR-IAM-ACCOUNT-007 — `dPermissions` is also recomputed at issuance by the `client_credentials` grant (same `refreshPermissions: true` load through `IAccountLoader`, fail-soft); a new case row, no existing result changes, as BR-IAM-ACCOUNT-007 already did for impersonation (case 10).
- mantiene BR-OAUTH-APPLICATION-002 — the declared `tokenEndpointAuthMethod` still decides client authentication; a `NONE` application presenting Basic credentials stays `invalid_client`.
- mantiene BR-OAUTH-APPLICATION-003 — the application secret is still compared with bcrypt only.
- mantiene BR-OAUTH-ACCESSTOKEN-003 — the service account's token is validated against its row on every request, like any other.
- mantiene BR-OAUTH-ACCESSTOKEN-004 — the access token value is not persisted.
- mantiene BR-IAM-ACCOUNT-004 — `dTenants` is recomputed through the same loader.
- mantiene BR-IAM-ACCOUNT-006 — deactivating the service account revokes its live tokens.

### Nuevas

- en `o-auth/access-token` — El grant client_credentials emite el token para la única cuenta SERVICE activa vinculada al cliente CLIENT_CREDENTIALS: sin ninguna, `unauthorized_client`; con más de una, error 500 sin elegir.
- en `o-auth/client` (prefijo BR-OAUTH-CLIENT, agregado nuevo) — Un cliente inactivo se trata como inexistente en todos los grants del endpoint de token: se descarta antes de contar candidatos, así que uno inactivo junto a uno activo del mismo grant no es ambiguo. Casos: (1) solo hay cliente inactivo para el grant → `unauthorized_client`, igual que sin cliente; (2) un cliente activo y otro inactivo del mismo grant → se elige el activo, sin error 500; (3) dos activos del mismo grant → error 500 sin elegir; (4) refresh_token con cliente emisor inactivo → `unauthorized_client`, igual que un cliente emisor que no pertenece a la aplicación, antes de rotar nada; (5) authorization_code con cliente inactivo → `unauthorized_client`, sin consumir el código.

## Harness rules applicable

- HR-FLOWS-001 COMPLY — the grant is a new sub-service dispatched by the existing composite `OAuthCreateTokenHandler`; the controller only maps `grant_type=client_credentials` to the canonical value and never branches on it.
- HR-PORTS-001 COMPLY — o-auth reaches IAM only through the `@aurora` port `IAccountLoader`; the IAM query lives in the adapter, not in `@aurora`.
- HR-BRIDGES-003 COMPLY — the new port method is implemented in the existing `IamAccountLoaderAdapter` under `@bridges/iam/account/adapters/`, already registered zero-leak in `IamModule`.
- HR-BARRELS-002 COMPLY — no adapter is re-exported from a module barrel; the adapter stays in its `adapters/` sub-barrel.
- HR-BARRELS-004 COMPLY — new imports go through barrels or the established sub-barrels (`@aurora/modules/authentication/domain/ports/index.js`, `.../domain/errors/index.js`).
- HR-MODGRAPH-001 COMPLY — `AuthenticationModule` stays a leaf; only a port interface and the anonymous adapter change, no import is added to the module.
- HR-CODEGEN-001 COMPLY — the credential and access-token YAML edits are propagated by `catalyst generate --force` and reconciled through `.origin`, never by a parallel hand-written module.
- HR-PERSISTENCE-001 COMPLY — no update delta is computed; the grant only inserts rows.
- HR-ACL-001 COMPLY — the port result is a typed discriminated union; no `as unknown as` cast is needed.

## Impact

- **API**: `POST /api/o-auth/token` gains `grant_type=client_credentials`; `invalid_client` 401 responses for Basic-authenticated requests gain `WWW-Authenticate: Basic` (all grants). The scenario "Unknown grant_type rejected" no longer uses `client_credentials` as its example.
- **Backend code**: `@api/o-auth/flows/controllers/o-auth-create-token.controller.ts`; `@app/o-auth/flows/` (handler, new grant service, types, one new error, barrel); `@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts`; `@aurora/modules/authentication/domain/ports/account-loader.port.ts` and `anonymous-account-loader.adapter.ts`; `@bridges/iam/account/adapters/iam-account-loader.adapter.ts`.
- **Generated code**: `o-auth/credential` and `o-auth/access-token` regenerated from YAML (field schema, DTOs, GraphQL schema, `@api/graphql.ts`); the frontend `aurora.types.ts` follows via `graphql:types`. No Drizzle migration (`o_auth_credential.grant_type` is `varchar`).
- **Docs**: `cliter/o-auth/CONTEXT.md`.
- **Tests**: unit specs under `src/@app/o-auth/`, the controller spec, the IAM adapter spec; a new e2e under `backend/test/acceptance/o-auth/`.
- **Operations**: an integrator needs an `OAuthApplication` declaring `CLIENT_SECRET_BASIC`, a linked `OAuthClient` with grant `CLIENT_CREDENTIALS`, and exactly one active SERVICE `IamAccount` on that client holding roles with the required permissions.
- **Security surface**: authentication, token issuance and `@Auth` authorization — `/security-review` runs over the diff.
