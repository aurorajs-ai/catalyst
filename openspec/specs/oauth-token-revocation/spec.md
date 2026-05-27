# oauth-token-revocation Specification

## Purpose
TBD - created by archiving change add-local-provider-logout. Update Purpose after archive.
## Requirements
### Requirement: Token revocation flow over both transports

The system SHALL expose token revocation over REST (`POST /api/o-auth/revoke`) and GraphQL (mutation `oAuthRevokeToken`), and both transports MUST delegate to the same composite handler `OAuthRevokeTokenHandler` without replicating any business logic. Implements BR-OAUTH-CREDENTIAL (revocación de sesión en logout).

#### Scenario: REST endpoint delegates to the handler
- **WHEN** a client calls `POST /api/o-auth/revoke` with valid Basic credentials and a `token` body field
- **THEN** the controller parses the request and invokes `OAuthRevokeTokenHandler.main` with the decoded `{ clientId, clientSecret, token }`
- **AND** responds with HTTP 200

#### Scenario: GraphQL mutation delegates to the same handler
- **WHEN** a client calls the `oAuthRevokeToken` mutation with valid Basic credentials and a `token` payload field
- **THEN** the resolver parses the request and invokes the same `OAuthRevokeTokenHandler.main` with the decoded input
- **AND** returns `true`

### Requirement: Client authentication via HTTP Basic

The handler SHALL authenticate the client by HTTP Basic credentials (RFC 7009 §2.1): it MUST locate the `OAuthApplication` by `code` and verify the `secret` with a timing-safe comparison, rejecting failures with `invalid_client`.

#### Scenario: Missing or empty client credentials
- **WHEN** the revoke request carries no Basic `Authorization` header (empty clientId or clientSecret)
- **THEN** the handler raises an `invalid_client` error

#### Scenario: Wrong client secret
- **WHEN** the Basic credentials reference a known application code but the secret does not match
- **THEN** the handler raises an `invalid_client` error
- **AND** the comparison is timing-safe (a dummy comparison runs even when the application is not found)

### Requirement: Missing token parameter is rejected

The handler SHALL reject a revoke request that omits the `token` parameter with an `invalid_request` error (RFC 7009 §2.1), before any database lookup.

#### Scenario: Authenticated client omits the token
- **WHEN** a client authenticates successfully but sends no `token`
- **THEN** the handler raises an `invalid_request` error

### Requirement: Successful revocation invalidates the session

On a valid request whose `token` matches a stored refresh token, the system SHALL mark that refresh token AND its paired access token (`accessTokenId`) as `isRevoked = true`, so the refresh token can no longer mint access tokens.

#### Scenario: Refresh token is revoked
- **WHEN** a valid revoke request presents a stored, non-revoked refresh token
- **THEN** the refresh token row is updated to `isRevoked = true`
- **AND** its paired access token row is updated to `isRevoked = true`

#### Scenario: Revoked refresh token can no longer refresh
- **WHEN** a previously revoked refresh token is later presented to the refresh grant (`oAuthCreateToken` / `POST /api/o-auth/token`)
- **THEN** the refresh grant fails with `invalid_grant`

### Requirement: Idempotent and non-enumerable revocation

The revoke operation SHALL succeed without revealing whether the presented token existed (RFC 7009 §2.2, RFC 6819 §5.3.4): unknown, malformed, or already-revoked tokens MUST return success and MUST NOT raise an error or otherwise signal existence.

#### Scenario: Unknown token returns success
- **WHEN** an authenticated client revokes a token that does not exist in the store
- **THEN** the operation returns success (REST 200 / GraphQL `true`) with no error

#### Scenario: Already-revoked token returns success
- **WHEN** an authenticated client revokes a token that is already marked revoked
- **THEN** the operation returns success and performs no further state change

### Requirement: Revocation endpoint is rate-limited

The GraphQL `oAuthRevokeToken` mutation SHALL be rate-limited by `GqlThrottlerGuard` and `@Throttle` using the same env-driven budget as token issuance, and the REST endpoint MUST be limited at parity, so revocation is not an unthrottled probing vector.

#### Scenario: GraphQL mutation is guarded
- **WHEN** the `oAuthRevokeToken` resolver method's guard metadata is inspected
- **THEN** it includes `GqlThrottlerGuard`

#### Scenario: Excess requests are throttled
- **WHEN** a client exceeds the configured request budget within the TTL window
- **THEN** further revoke requests are rejected by the throttler before reaching the handler
