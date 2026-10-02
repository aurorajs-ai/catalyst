## MODIFIED Requirements

### Requirement: Token revocation flow over both transports

The system SHALL expose token revocation over REST only (`POST /api/o-auth/revoke`, RFC 7009, `application/x-www-form-urlencoded`). The controller MUST delegate to the composite handler `OAuthRevokeTokenHandler` without replicating any business logic. No GraphQL operation revokes tokens.

#### Scenario: REST endpoint delegates to the handler

- **WHEN** a client calls `POST /api/o-auth/revoke` with valid client authentication and a `token` body field
- **THEN** the controller parses the request and invokes `OAuthRevokeTokenHandler.main` with the decoded client identification and `token`
- **AND** responds with HTTP 200

#### Scenario: GraphQL mutation delegates to the same handler

- **WHEN** the GraphQL schema is inspected
- **THEN** it declares no `oAuthRevokeToken` mutation and no `OAuthRevokeTokenInput` type

### Requirement: Client authentication via HTTP Basic

The handler SHALL authenticate the client as defined by `oauth-token-issuance` "Client authentication follows the application's declared token endpoint auth method" (RFC 7009 §2.1): a `NONE` application is identified by the `client_id` form parameter with no secret, a `CLIENT_SECRET_BASIC` application presents HTTP Basic credentials verified with a timing-safe bcrypt comparison, and every failure is rejected with `invalid_client`.

#### Scenario: Missing or empty client credentials

- **WHEN** the revoke request carries neither a Basic `Authorization` header nor a `client_id` form parameter
- **THEN** the handler raises an `invalid_client` error

#### Scenario: Wrong client secret

- **WHEN** the Basic credentials reference a known `CLIENT_SECRET_BASIC` application code but the secret does not match
- **THEN** the handler raises an `invalid_client` error
- **AND** the comparison is timing-safe (a dummy comparison runs even when the application is not found)

#### Scenario: Public client revokes without a secret

- **WHEN** a `NONE` application sends `client_id` in the form body, no `Authorization` header, and its own refresh token as `token`
- **THEN** the token is revoked and the response is HTTP 200

#### Scenario: Confidential client cannot skip its secret

- **WHEN** a revoke request names a `CLIENT_SECRET_BASIC` application only through the `client_id` form parameter
- **THEN** the handler raises an `invalid_client` error and nothing is revoked

### Requirement: Successful revocation invalidates the session

On a valid request whose `token` matches a stored refresh token — resolved by the SHA-256 hex digest of the presented value against `tokenHash` — the system SHALL mark that refresh token AND its paired access token (`accessTokenId`) as `isRevoked = true`, so the refresh token can no longer mint access tokens AND the paired access token is rejected by the authentication guard on the very next request, before its `exp`.

#### Scenario: Refresh token is revoked

- **WHEN** a valid revoke request presents a stored, non-revoked refresh token
- **THEN** the refresh token row is updated to `isRevoked = true`
- **AND** its paired access token row is updated to `isRevoked = true`

#### Scenario: Revoked refresh token can no longer refresh

- **WHEN** a previously revoked refresh token is later presented to the refresh grant (`POST /api/o-auth/token`)
- **THEN** the refresh grant fails with `invalid_grant`

#### Scenario: Logout invalidates the access token before it expires

- **GIVEN** an access token whose `exp` is still in the future and its paired refresh token
- **WHEN** the refresh token is revoked through the revocation endpoint
- **THEN** the next request presenting that access token to any `@Auth`-protected endpoint is rejected with HTTP 401 `invalid_token`

### Requirement: Idempotent and non-enumerable revocation

The revoke operation SHALL succeed without revealing whether the presented token existed (RFC 7009 §2.2, RFC 6819 §5.3.4): unknown, malformed, or already-revoked tokens MUST return success and MUST NOT raise an error or otherwise signal existence.

#### Scenario: Unknown token returns success

- **WHEN** an authenticated client revokes a token that does not exist in the store
- **THEN** the operation returns HTTP 200 with no error

#### Scenario: Already-revoked token returns success

- **WHEN** an authenticated client revokes a token that is already marked revoked
- **THEN** the operation returns success and performs no further state change

### Requirement: Revocation endpoint is rate-limited

The REST endpoint `POST /api/o-auth/revoke` SHALL be rate-limited with `ThrottlerGuard` and `@Throttle` using the same env-driven budget as token issuance, so revocation is not an unthrottled probing vector.

#### Scenario: GraphQL mutation is guarded

- **WHEN** the GraphQL schema and the revoke controller are inspected
- **THEN** no `oAuthRevokeToken` mutation exists to guard
- **AND** the revoke controller method's guard metadata includes `ThrottlerGuard`

#### Scenario: Excess requests are throttled

- **WHEN** a client exceeds the configured request budget within the TTL window
- **THEN** further revoke requests are rejected by the throttler before reaching the handler

### Requirement: The revocation endpoint accepts access tokens

The revoke flow (`POST /api/o-auth/revoke`, RFC 7009 §2.1) SHALL also accept an access token as `token`. When `token_type_hint` is `access_token`, or when the presented value verifies as an access JWT (signature, issuer, header `typ: at+jwt`), the system SHALL set `isRevoked = true` on the `o_auth_access_token` row named by the token's `jti` and evict the cached account of that row. The paired refresh token, if any, is left untouched. An unknown, invalid or already-revoked value SHALL remain a successful no-op (RFC 7009 §2.2), and client authentication is required as before. This is the only way to revoke an impersonation token, which has no refresh token.

#### Scenario: Revoking an access token kills it on the next request

- **GIVEN** a live access token whose `exp` is still in the future
- **WHEN** a valid revoke request presents that access token with `token_type_hint=access_token`
- **THEN** its `o_auth_access_token` row is `isRevoked = true`
- **AND** the next request presenting it to any `@Auth`-protected endpoint is rejected with HTTP 401 `invalid_token`

#### Scenario: Revoking an impersonation token

- **GIVEN** an impersonation access token (it carries `act`) and no refresh token
- **WHEN** a valid revoke request from the application named by its `client_id` claim presents it
- **THEN** its row is `isRevoked = true` and the next request carrying it is rejected with HTTP 401 `invalid_token`

#### Scenario: Unknown or forged access token is a no-op

- **WHEN** a valid revoke request presents an access JWT that fails verification or whose row does not exist
- **THEN** the response is a success and no row changes
