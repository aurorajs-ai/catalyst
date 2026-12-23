# Spec Delta

## ADDED Requirements

### Requirement: The access token of a request comes from the header or from the session cookie

The backend SHALL read the access token of a request through one mechanism, used by every reader of the token. If the request has an `Authorization` header, the header SHALL be the only source and the session cookie SHALL be ignored. Otherwise the token SHALL come from the browser session of the cookie, through a port declared in `@aurora/modules/authentication` and implemented in `@bridges/o-auth` (HR-PORTS-001, HR-BRIDGES-004).

#### Scenario: Bearer clients do not change

- **WHEN** the mobile application, an MCP client or an integration sends `Authorization: Bearer <token>`
- **THEN** the request is authenticated as before, with no custom header and no origin check

#### Scenario: Invalid header with a valid cookie

- **WHEN** a request has an invalid Bearer token and the cookie of a live session
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: Cookie session

- **WHEN** a request has the cookie of a live session and passes the checks of `oauth-browser-session`
- **THEN** the token of the session passes the same validation as a Bearer token and `req.user` holds the account

#### Scenario: One resolution per request

- **WHEN** a GraphQL request has several protected root fields
- **THEN** the session is resolved once for that request

### Requirement: A clean scaffold resolves no browser session

If no adapter of the session port is installed, the default SHALL report that there is no session, so a cookie never authenticates a request.

#### Scenario: Application without the o-auth package

- **WHEN** an application without `o-auth` receives a request with a session cookie and no `Authorization` header
- **THEN** a protected endpoint answers as it does for a request with no credential

### Requirement: The MCP endpoint accepts only Bearer tokens

The MCP endpoint SHALL NOT accept the session cookie as a credential.

#### Scenario: Cookie on the MCP endpoint

- **WHEN** a request reaches the MCP endpoint with a session cookie and no `Authorization` header
- **THEN** the response is the same HTTP 401 as for a request with no credential

## MODIFIED Requirements

### Requirement: `AuroraHubConsumerAdapter` preserves today's HUB validation behavior

The adapter at `backend/src/@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter.ts` SHALL implement `IAuthenticationStrategy`. `getPassportOptions()` returns the `passport-jwt` options with `jwtFromRequest` = the shared token extractor ("The access token of a request comes from the header or from the session cookie"), `secretOrKeyProvider = passportJwtSecret({ jwksUri: ${OAUTH_HUB_SERVER_URL}/.well-known/jwks.json, cache: true, cacheMaxAge: 600_000, rateLimit: true, jwksRequestsPerMinute: 5 })`, `algorithms = ['RS256']`, `issuer` = the single shared issuer value also used by the signer and by `LocalProviderAdapter` (the literal `'Aurora Catalyst'`, declared once), `audience` = the satellite's own `OAUTH_APPLICATION_CODE`, and `passReqToCallback = true`. The adapter MUST reject a token whose header `typ` is not `at+jwt` or whose `aud` differs from `OAUTH_APPLICATION_CODE`. The `validate(req, payload)` method MUST extract `payload.sub` as the account id, take the access token of the request from the same extractor, call `POST ${OAUTH_HUB_SERVER_URL}/graphql` with that token as Bearer and the same `iamMeAccount` query that exists today, cache the result for 5 minutes (300_000 ms) under a key built from the token's `jti` in `cache-manager`, and return the account on success. Revocation of a hub-issued token is enforced by the hub when that query reaches it. Because the satellite cannot read the hub's token rows, a revoked hub token SHALL stop being accepted by a satellite no later than 5 minutes after revocation (the cache TTL); keying the entry by `jti` ensures a revoked token never rides an entry filled by another token of the same account.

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

#### Scenario: Cookie session reaches the hub as Bearer

- **WHEN** a request authenticated by the session cookie needs the account from the hub
- **THEN** the satellite sends the access token of the session to the hub as `Authorization: Bearer`
- **AND** it does not forward the cookie

### Requirement: `LocalProviderAdapter` implements `IAuthenticationStrategy` for the local issuance flow

A new adapter `LocalProviderAdapter` MUST live at `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.ts`. It MUST implement `IAuthenticationStrategy` and inject `IAccountLoader`, the access-token state port, plus the configuration needed to load the public key for verification:

- `getPassportOptions(): StrategyOptionsWithRequest` returns Passport-JWT options with `secretOrKey` set to the PEM content read from `OAUTH_PUBLIC_KEY_PATH`, `algorithms: ['RS256']`, `issuer` = the single shared issuer value, `jwtFromRequest` = the shared token extractor ("The access token of a request comes from the header or from the session cookie"), `passReqToCallback: true`. The hub does NOT check `aud`.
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

### Requirement: End-to-end authentication behavior is unchanged

When `OAUTH_STRATEGY` resolves to a JWT mode (`aurora-hub` or `local-provider`), the system MUST validate incoming Bearer tokens against the claim set and header defined by `oauth-token-issuance` ("JWT payload contains only minimal claims"); tokens in the previous `aci` format are no longer accepted. Every rejection of an access token by `AuthenticationJwtGuard` MUST follow RFC 6750 §3: HTTP 401, body `{ "statusCode": 401, "error": "invalid_token", "error_description": <string> }`, and on REST responses the header `WWW-Authenticate: Bearer error="invalid_token"`. A request that the session cookie authenticates can also be refused with HTTP 403, 409 or 503, as `oauth-browser-session` defines. The `error_description` MUST be the fixed text `The access token is missing or invalid.` unless the rejection is an `InvalidTokenError`, whose own description is used; the guard MUST NOT echo the passport library's raw message (it can disclose internals such as the expected audience). `AuthenticationJwtGuard.handleRequest` MUST NOT be weakened by the `none` mode. No environment variable other than `OAUTH_STRATEGY` SHALL need to change for the hub's JWT modes; a satellite additionally relies on `OAUTH_APPLICATION_CODE` for the `aud` check.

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
