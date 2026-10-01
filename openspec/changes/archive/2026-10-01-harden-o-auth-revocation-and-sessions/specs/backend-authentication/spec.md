## MODIFIED Requirements

### Requirement: `AuroraHubConsumerAdapter` preserves today's HUB validation behavior

The adapter at `backend/src/@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter.ts` SHALL implement `IAuthenticationStrategy`. `getPassportOptions()` returns the `passport-jwt` options with `jwtFromRequest = ExtractJwt.fromAuthHeaderAsBearerToken()`, `secretOrKeyProvider = passportJwtSecret({ jwksUri: ${OAUTH_HUB_SERVER_URL}/.well-known/jwks.json, cache: true, cacheMaxAge: 600_000, rateLimit: true, jwksRequestsPerMinute: 5 })`, `algorithms = ['RS256']`, `issuer` = the single shared issuer value also used by the signer and by `LocalProviderAdapter` (the literal `'Aurora Catalyst'`, declared once), `audience` = the satellite's own `OAUTH_APPLICATION_CODE`, and `passReqToCallback = true`. The adapter MUST reject a token whose header `typ` is not `at+jwt` or whose `aud` differs from `OAUTH_APPLICATION_CODE`. The `validate(req, payload)` method MUST extract `payload.sub` as the account id, read the request's `Authorization` header, call `POST ${OAUTH_HUB_SERVER_URL}/graphql` with the same `iamMeAccount` query that exists today, cache the result for 5 minutes (300_000 ms) under a key built from the token's `jti` in `cache-manager`, and return the account on success. Revocation of a hub-issued token is enforced by the hub when that query reaches it. Because the satellite cannot read the hub's token rows, a revoked hub token SHALL stop being accepted by a satellite no later than 5 minutes after revocation (the cache TTL); keying the entry by `jti` ensures a revoked token never rides an entry filled by another token of the same account.

#### Scenario: Adapter signs requests against the HUB JWKS

- **WHEN** a request arrives with a valid Bearer token signed by the HUB's private key, issued for this satellite's application code
- **THEN** the adapter verifies the signature using the public key fetched from `${OAUTH_HUB_SERVER_URL}/.well-known/jwks.json`
- **AND** the verification succeeds

#### Scenario: Token issued for another application is rejected

- **WHEN** a request presents a hub-signed access token whose `aud` is a different application code than `OAUTH_APPLICATION_CODE`
- **THEN** the request is rejected with HTTP 401 `invalid_token`

#### Scenario: Hub and satellite agree on the issuer

- **WHEN** a hub in `local-provider` mode issues a token for the satellite's application code and the satellite runs in `aurora-hub` mode
- **THEN** the satellite accepts the token's `iss`

#### Scenario: Account hydration is cached for 5 minutes

- **WHEN** two consecutive requests with the same token (same `jti`) arrive within 5 minutes
- **THEN** the second request resolves the account from `cache-manager` without re-issuing the GraphQL call to the HUB
- **AND** the cache key is derived from the token's `jti`, not from the account id

#### Scenario: A revoked hub token stops working on the satellite within 5 minutes

- **GIVEN** a hub token that a satellite accepted and cached
- **WHEN** the token is revoked at the hub
- **THEN** the satellite rejects it with HTTP 401 at the latest on the first request after its cache entry expires (≤ 5 minutes)
- **AND** a different token of the same account sharing no `jti` does not keep the revoked token's entry alive

#### Scenario: HUB GraphQL error surfaces as authentication failure

- **WHEN** the GraphQL response from the HUB contains an `errors` array
- **THEN** the adapter throws an error whose message is the first GraphQL error message (or `'Failed to fetch user data.'` if none)
- **AND** the request is rejected with 401 by downstream guards

### Requirement: End-to-end authentication behavior is unchanged

When `OAUTH_STRATEGY` resolves to a JWT mode (`aurora-hub` or `local-provider`), the system MUST validate incoming Bearer tokens against the claim set and header defined by `oauth-token-issuance` ("JWT payload contains only minimal claims"); tokens in the previous `aci` format are no longer accepted. Every rejection by `AuthenticationJwtGuard` MUST follow RFC 6750 §3: HTTP 401, body `{ "statusCode": 401, "error": "invalid_token", "error_description": <string> }`, and on REST responses the header `WWW-Authenticate: Bearer error="invalid_token"`. The `error_description` MUST be the fixed text `The access token is missing or invalid.` unless the rejection is an `InvalidTokenError`, whose own description is used; the guard MUST NOT echo the passport library's raw message (it can disclose internals such as the expected audience). `AuthenticationJwtGuard.handleRequest` MUST NOT be weakened by the `none` mode. No environment variable other than `OAUTH_STRATEGY` SHALL need to change for the hub's JWT modes; a satellite additionally relies on `OAUTH_APPLICATION_CODE` for the `aud` check.

#### Scenario: Valid token end-to-end

- **WHEN** a request with a HUB-signed Bearer token whose `sub` resolves to an active account and whose row is live is sent to any `@Auth`-protected endpoint
- **THEN** the request is processed normally
- **AND** the response contains the same body shape as before this change

#### Scenario: Invalid token end-to-end

- **WHEN** a request with an expired, malformed, revoked, or missing Bearer token is sent to any `@Auth`-protected REST endpoint under a JWT mode
- **THEN** the response is HTTP 401 with body containing `{ "statusCode": 401, "error": "invalid_token" }` and an `error_description`
- **AND** the response carries `WWW-Authenticate: Bearer error="invalid_token"`
- **AND** the rejection is produced by `AuthenticationJwtGuard.handleRequest`
- **AND** the `error_description` does not contain any text produced by the passport library

#### Scenario: GraphQL rejection carries the same error code

- **WHEN** the same invalid token is sent to a protected GraphQL operation
- **THEN** the GraphQL error's original error carries `statusCode: 401` and `error: "invalid_token"`

### Requirement: Three cross-BC ports define what `LocalProviderAdapter` needs from other bounded contexts

The module `@aurora/modules/authentication/domain/ports/` MUST declare three additional port interfaces beyond `IAuthenticationStrategy`, following the canonical pattern from the `cross-bc-ports` skill:

- `ICredentialVerifier` — `verify(username: string, password: string): Promise<{ accountId: string } | null>`. Returns `null` for user-not-found, password-mismatch, inactive-account OR locked-account (the cases collapse to one return shape to prevent enumeration; timing and lockout per `iam-login-protection`).
- `IAccountLoader` — `loadById(accountId: string): Promise<AuthenticatedAccount | null>`. Returns the same `iamMeAccount`-shaped object that `AuroraHubConsumerAdapter` produces (with `dPermissions`, `dApplicationCodes`, `dTenants`, `roles`, etc.), so the downstream guards see an indistinguishable shape regardless of which adapter ran.
- `IJwtSigner` — `signAccess(payload: { sub: string; jti: string; clientId: string; act?: { sub: string } }): Promise<{ token: string; expiresAt: Date }>` and `signRefresh(): Promise<{ token: string; expiresAt: Date }>`. The signer reads `OAUTH_PRIVATE_KEY_PATH`, `JWT_ACCESS_TTL_SECONDS`, `JWT_REFRESH_TTL_SECONDS` from configuration and emits the claim set and header of `oauth-token-issuance`.

Each port MUST have a `Symbol` DI token co-located in a sibling file (`*-port.token.ts`) and MUST be re-exported from the `domain/ports/` barrel.

#### Scenario: Three ports declared with their tokens

- **WHEN** the codebase is inspected after this change is applied
- **THEN** `backend/src/@aurora/modules/authentication/domain/ports/` contains files for `credential-verifier.port.ts`, `account-loader.port.ts`, `jwt-signer.port.ts` and their `*.token.ts` siblings
- **AND** the `index.ts` barrel re-exports all six

#### Scenario: Port methods are async and explicitly typed

- **WHEN** TypeScript compiles a consumer importing `ICredentialVerifier`
- **THEN** `verify(username, password)` is typed as `Promise<{ accountId: string } | null>`
- **AND** no parameter is `any` or `unknown`

### Requirement: `LocalProviderAdapter` implements `IAuthenticationStrategy` for the local issuance flow

A new adapter `LocalProviderAdapter` MUST live at `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.ts`. It MUST implement `IAuthenticationStrategy` and inject `IAccountLoader`, the access-token state port, plus the configuration needed to load the public key for verification:

- `getPassportOptions(): StrategyOptionsWithRequest` returns Passport-JWT options with `secretOrKey` set to the PEM content read from `OAUTH_PUBLIC_KEY_PATH`, `algorithms: ['RS256']`, `issuer` = the single shared issuer value, `jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken()`, `passReqToCallback: true`. The hub does NOT check `aud`.
- `validate(req, payload)` MUST reject a token whose header `typ` is not `at+jwt` or that lacks `sub` or `jti`. It MUST then load the access-token state by primary key `jti` on EVERY request, with no cache, and reject when the row is missing, `isRevoked`, past `expiresAt`, or bound to a different account than `sub`. It then reads the account from the cache (key `jwt-account:${accountId}`, 5-min TTL — identical pattern to `AuroraHubConsumerAdapter`) or, on miss, from `IAccountLoader.loadById(payload.sub)` and caches it; it MUST reject when the account is missing or `isActive` is `false`.
- `validate` additionally reads the optional actor claim `payload.act.sub`. The resolved principal MUST expose `impersonatedBy`: the actor's account id when the presented token carries the claim, and `null` otherwise. Because the cache entry is keyed by account id alone and is therefore shared across every session for that account, the value written to the cache MUST be the undecorated account; the `impersonatedBy` field MUST be applied to a per-request copy of the account returned to the caller, never to the object stored in or read back from the cache.

The adapter is wired into the factory under the `local-provider` case (see the `OAUTH_STRATEGY` requirement above).

#### Scenario: LocalProviderAdapter validates tokens issued by the same instance

- **WHEN** the application boots with `OAUTH_STRATEGY=local-provider`
- **AND** a token issued via `POST /api/oauth/token` is sent in an Authorization Bearer header to any `@Auth`-protected endpoint
- **THEN** the request is processed normally with the authenticated account on `req.user`

#### Scenario: LocalProviderAdapter caches hydrated account

- **WHEN** two consecutive requests with the same valid token arrive within 5 minutes
- **THEN** the second request resolves the account from `cache-manager` without calling `IAccountLoader.loadById` again
- **AND** both requests load the access-token row by `jti`

#### Scenario: Revoked access token rejected on the next request

- **GIVEN** a request with a valid token succeeded and cached the account
- **WHEN** the token's row is set `isRevoked = true` and the same token is presented again
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: Token without a row rejected

- **WHEN** a correctly signed `at+jwt` token is presented whose `jti` matches no `o_auth_access_token` row
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: Inactive account's token rejected

- **WHEN** a token with a live row is presented for an account whose `isActive` is `false`
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: LocalProviderAdapter rejects token signed by a different issuer

- **WHEN** a request arrives with a Bearer token whose `iss` claim is not the shared issuer value
- **THEN** the token is rejected at signature/issuer verification, before `validate()` is invoked
- **AND** the response is HTTP 401 `invalid_token`

#### Scenario: Normal token yields a principal with no actor

- **WHEN** a request presents a token that carries no `act` claim
- **THEN** `req.user.impersonatedBy` is `null`

#### Scenario: Impersonation token yields a principal naming the actor

- **WHEN** a request presents a token whose `act.sub` is `"admin-9"` and whose `sub` is `"abc-123"`
- **THEN** `req.user` is the account `"abc-123"`
- **AND** `req.user.impersonatedBy` is `"admin-9"`

#### Scenario: The shared cache entry is never marked as impersonated

- **WHEN** a request presents an impersonation token for an account whose principal is not yet cached
- **THEN** the value stored in `cache-manager` under `jwt-account:${accountId}` carries no `impersonatedBy` actor
- **AND** a subsequent request for the same account presenting a normal token resolves a principal whose `impersonatedBy` is `null`

## ADDED Requirements

### Requirement: Access-token state reaches the guard through an `@aurora` port

The authentication module SHALL declare in `@aurora/modules/authentication/domain/ports/` a port that returns, for an access-token id, the minimal state the guard needs (`accountId`, `isRevoked`, `expiresAt`) or `null`, with a `Symbol` token re-exported from the `domain/ports` barrel. Its adapter SHALL live in `@bridges/o-auth/` and read `o_auth_access_token` by primary key, and the token SHALL be mapped in the `@Global()` `BridgesModule`, so `@aurora` never imports `@app/o-auth` (HR-PORTS-001) and `authentication.module.ts` stays a leaf (HR-MODGRAPH-001). The adapter MUST NOT cache.

#### Scenario: No framework-to-app import

- **WHEN** the files under `backend/src/@aurora/**` are inspected
- **THEN** none imports from `@app/o-auth/**`

#### Scenario: The guard reads the row through the port

- **WHEN** `LocalProviderAdapter.validate` runs for a token with `jti = X`
- **THEN** it calls the port with `X` exactly once

### Requirement: The WebSocket handshake applies the same liveness check as the HTTP guard

Every WebSocket gateway that authenticates a handshake with a bearer access token SHALL apply the same liveness check as `LocalProviderAdapter.validate` after the signature and `typ` verification: the access-token row (by `jti`, through the access-token state port, never cached) MUST exist, not be revoked, not be expired and belong to the token's `sub`, and the account MUST exist and be active. The check SHALL live in ONE injectable of the authentication module used by both the HTTP strategy and the gateways, not be copied. A handshake failing it SHALL be refused exactly as an invalid token is: `next(new Error('unauthorized'))`, no account id on the socket and no room joined.

#### Scenario: Revoked token is refused at the handshake

- **GIVEN** a signature-valid access token whose row is `is_revoked = true` (logout, deactivation or password change)
- **WHEN** a socket handshake presents it
- **THEN** the connection is refused as `unauthorized`

#### Scenario: Token without a live row is refused at the handshake

- **WHEN** a signature-valid access token whose `jti` matches no row, or whose row is expired, is presented in a handshake
- **THEN** the connection is refused as `unauthorized`

#### Scenario: Token of an inactive account is refused at the handshake

- **WHEN** a token with a live row is presented in a handshake for an account whose `isActive` is `false`
- **THEN** the connection is refused as `unauthorized`

#### Scenario: Live token is accepted at the handshake

- **WHEN** a token with a live row of an active account is presented in a handshake
- **THEN** the connection proceeds and the socket carries the account id

### Requirement: A clean scaffold provides a fail-closed default for the access-token state port

The published backend scaffold, which ships without the `o-auth` and `iam` bounded contexts or their bridges, MUST bind the access-token state token to a framework-default adapter that lives under `@aurora/modules/authentication/`, has zero imports from `@app/`, `@api/` or any bounded context, and returns `null` for every id, so `AuthenticationModule` resolves at bootstrap and any `local-provider` token is rejected rather than accepted. As with the default `ACCOUNT_LOADER`, the binding SHALL be inserted only by the packager into the scaffold's `authentication.module.ts`; the catalyst source module MUST NOT register it, and the scaffold's `bridges.module.ts` MUST NOT reference the o-auth/iam bridge providers introduced by this change.

#### Scenario: Clean scaffold boots with the default reader

- **WHEN** the published scaffold's `AuthenticationModule` is compiled with no `o-auth` module and no bridge override
- **THEN** the module instantiates without a dependency-resolution error
- **AND** the default reader returns `null` for any id

#### Scenario: Source module has no default binding

- **WHEN** the catalyst repo's `authentication.module.ts` is inspected
- **THEN** it does not bind the access-token state token, and its `imports` array is unchanged
