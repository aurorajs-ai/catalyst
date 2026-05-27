# oauth-graphql-login Specification

## Purpose
TBD - created by archiving change add-local-provider-graphql-login. Update Purpose after archive.
## Requirements
### Requirement: GraphQL mutation `oAuthCreateToken` for Password Grant

The system SHALL accept GraphQL mutations of shape `oAuthCreateToken(payload: OAuthCreateTokenInput!): OAuthTokens!` where the payload carries `grantType: PASSWORD` together with `username` and `password`, and respond with an `OAuthTokens` object containing `accessToken` and `refreshToken`. The mutation MUST delegate to the existing `OAuthCreateTokenPasswordService` without re-implementing business logic.

#### Scenario: Successful password grant via GraphQL

- **WHEN** a client sends `oAuthCreateToken` with `{ grantType: "PASSWORD", username: "valid@user", password: "correct" }`
- **THEN** the resolver invokes `OAuthCreateTokenPasswordService` with the equivalent input
- **AND** returns an `OAuthTokens` object with non-empty `accessToken` and `refreshToken`
- **AND** persists an `OAuthAccessToken`, `OAuthRefreshToken`, and `OAuthCredential` audit row (same side effects as REST)

#### Scenario: Invalid password grant returns OAuth2 error

- **WHEN** a client sends `oAuthCreateToken` with `{ grantType: "PASSWORD", username: "valid@user", password: "wrong" }`
- **THEN** the resolver propagates the `InvalidGrantError` thrown by `OAuthCreateTokenPasswordService`
- **AND** the GraphQL response carries `errors[0].extensions.code = "invalid_grant"` (RFC 6749 §5.2)
- **AND** no token rows are persisted

#### Scenario: Missing required PASSWORD fields rejected at resolver level

- **WHEN** a client sends `oAuthCreateToken` with `{ grantType: "PASSWORD" }` (no username/password)
- **THEN** the resolver responds with `errors[0].extensions.code = "invalid_request"`
- **AND** does NOT invoke `OAuthCreateTokenPasswordService`

### Requirement: GraphQL mutation `oAuthCreateToken` for Refresh Token Grant

The system SHALL accept the same `oAuthCreateToken` mutation with `grantType: REFRESH_TOKEN` and a `refreshToken` field, dispatching to `OAuthCreateTokenRefreshService`. Refresh token rotation MUST behave identically to the REST path (single-use; old token invalidated when new one issued, per RFC 6819 §5.2.2.3).

#### Scenario: Successful refresh token grant via GraphQL

- **WHEN** a client sends `oAuthCreateToken` with `{ grantType: "REFRESH_TOKEN", refreshToken: "<valid-current>" }`
- **THEN** the resolver invokes `OAuthCreateTokenRefreshService`
- **AND** returns an `OAuthTokens` object with a NEW `accessToken` and a NEW `refreshToken`
- **AND** the previously-presented refresh token is marked revoked (single-use rotation)

#### Scenario: Expired or revoked refresh token rejected

- **WHEN** a client sends `oAuthCreateToken` with `{ grantType: "REFRESH_TOKEN", refreshToken: "<expired-or-revoked>" }`
- **THEN** the resolver propagates `InvalidGrantError`
- **AND** the GraphQL response carries `errors[0].extensions.code = "invalid_grant"`

### Requirement: Unsupported grant type returns OAuth2-conformant error

The system SHALL respond with `errors[0].extensions.code = "unsupported_grant_type"` when the `grantType` field in the payload is one of `AUTHORIZATION_CODE` or `CLIENT_CREDENTIALS` (declared in the enum for future use but not implemented in this change), per RFC 6749 §5.2.

#### Scenario: AUTHORIZATION_CODE grant rejected as unsupported

- **WHEN** a client sends `oAuthCreateToken` with `{ grantType: "AUTHORIZATION_CODE", ... }`
- **THEN** the resolver throws `UnsupportedGrantTypeError`
- **AND** GraphQL response has `errors[0].extensions.code = "unsupported_grant_type"`

### Requirement: GraphQL endpoint authenticates clients via HTTP Basic Auth header

The resolver SHALL read client credentials from the `Authorization: Basic <base64(clientId:clientSecret)>` request header (RFC 6749 §2.3.1) — the SAME wire encoding as the REST `POST /api/o-auth/token` endpoint. The resolver MUST delegate header decoding to the shared `oAuthParseBasicAuth` helper at `@app/o-auth/shared/functions/o-auth-parse-basic-auth.function.ts` (also used by the REST controller — single source of truth for §2.3.1 parsing). NO server-side env var fallback exists; missing or malformed credentials surface as `InvalidClientError` (RFC 6749 §5.2) via the handler.

#### Scenario: Valid Basic header is decoded and passed to the handler

- **WHEN** the resolver receives a PASSWORD-grant payload with `Authorization: Basic <base64("client-id:client-secret")>`
- **THEN** it calls `oAuthParseBasicAuth(header)` and obtains `{ clientId: "client-id", clientSecret: "client-secret" }`
- **AND** passes them to `OAuthCreateTokenHandler` which validates them against the `OAuthClient` row

#### Scenario: Missing Authorization header surfaces as InvalidClientError

- **WHEN** the resolver receives a payload with NO `Authorization` header
- **THEN** `oAuthParseBasicAuth(undefined)` returns `{ clientId: '', clientSecret: '' }`
- **AND** the handler raises `InvalidClientError`
- **AND** the GraphQL response carries `errors[0].extensions.code = "invalid_client"`

#### Scenario: Non-Basic Authorization scheme surfaces as InvalidClientError

- **WHEN** the resolver receives a payload with `Authorization: Bearer some-token`
- **THEN** `oAuthParseBasicAuth` returns `{ clientId: '', clientSecret: '' }` (the scheme is not Basic)
- **AND** the handler raises `InvalidClientError`

### Requirement: GraphQL mutation reuses Phase 2 handlers verbatim

The implementation SHALL NOT duplicate or rewrite the Password Grant or Refresh Token Grant business logic. The resolver MUST inject the composite handler `OAuthCreateTokenHandler` (from `@app/o-auth/flows/application/create-token/`), which in turn delegates persistence to `OAuthCreateTokenPasswordService` / `OAuthCreateTokenRefreshService` (in `@app/o-auth/flows/application/create-token/services/`). The REST controller MUST inject the same composite handler — both transports converge on a single dispatch point. Side effects (token persistence, audit row creation, retention applicability) MUST be identical between REST and GraphQL paths.

#### Scenario: Side effects identical between transports

- **WHEN** the same valid credentials are submitted once via REST `POST /api/o-auth/token` and once via GraphQL `oAuthCreateToken`
- **THEN** the database rows produced are structurally equivalent (modulo timestamps and token uuids)
- **AND** the `OAuthCredential` audit row is created in both cases

### Requirement: `oAuthCreateToken` mutation is rate-limited at parity with the REST token endpoint

The `oAuthCreateToken` GraphQL mutation MUST be rate-limited per client IP, using the SAME budget as the REST `POST /api/o-auth/token` endpoint (see `oauth-token-issuance` → "Rate limiting on `/api/oauth/token`"). The resolver SHALL apply a `GqlThrottlerGuard` (a `ThrottlerGuard` whose `getRequestResponse` resolves the request/response from a dual HTTP/GraphQL `ExecutionContext` via the project's `Api.getRequestFromExecutionContext` helper) together with `@Throttle({ default: { limit, ttl } })`, where `limit` and `ttl` are read from `THROTTLE_OAUTH_TOKEN_LIMIT` and `THROTTLE_OAUTH_TOKEN_TTL_MS` (defaults 5 requests / 60000 ms). The throttle MUST reject excess attempts BEFORE the resolver invokes `OAuthCreateTokenHandler`, so no credential verification runs for throttled requests.

#### Scenario: Excessive mutation attempts are throttled before credential check

- **WHEN** a single client IP sends more than `THROTTLE_OAUTH_TOKEN_LIMIT` `oAuthCreateToken` mutations within `THROTTLE_OAUTH_TOKEN_TTL_MS`
- **THEN** the surplus requests are rejected by `GqlThrottlerGuard` with a throttling error (HTTP 429 / `ThrottlerException`)
- **AND** `OAuthCreateTokenHandler.main()` is NOT invoked for the throttled requests (no credential verification, no DB lookup)

#### Scenario: Requests within the limit reach the handler

- **WHEN** a client sends `oAuthCreateToken` mutations at or below the configured limit within the window
- **THEN** each mutation reaches `OAuthCreateTokenHandler` and is processed normally

#### Scenario: GraphQL throttle budget matches the REST endpoint

- **WHEN** `THROTTLE_OAUTH_TOKEN_LIMIT` / `THROTTLE_OAUTH_TOKEN_TTL_MS` are configured (or left at defaults)
- **THEN** both `POST /api/o-auth/token` and the `oAuthCreateToken` mutation enforce that same per-IP limit/ttl
- **AND** the two transports throttle independently (separate counters), so neither is an unthrottled bypass of the other

