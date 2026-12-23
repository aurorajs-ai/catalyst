# oauth-token-revocation Specification

## Purpose
TBD - created by archiving change add-local-provider-logout. Update Purpose after archive.

## Requirements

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

### Requirement: Missing token parameter is rejected

The handler SHALL reject a revoke request that omits the `token` parameter with an `invalid_request` error (RFC 7009 §2.1), before any database lookup.

#### Scenario: Authenticated client omits the token
- **WHEN** a client authenticates successfully but sends no `token`
- **THEN** the handler raises an `invalid_request` error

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

### Requirement: Revocation is bound to the issuing client

Per RFC 7009 §2.1 the system SHALL revoke a token only when it was issued to the authenticated client. For an access token the `client_id` claim MUST equal the authenticated application's `code`. For a refresh token the `clientId` of its paired access row MUST belong to the authenticated application's clients (the binding the refresh grant applies). A token issued to another client SHALL be a silent no-op that returns the same success body (RFC 7009 §2.2), so the response never reveals whether the token exists. When the paired access row of a refresh token has already been purged by retention, the binding cannot be checked: the refresh token SHALL still be revoked, and the missing access row SHALL NOT cause an error.

#### Scenario: Access token of another client is not revoked

- **GIVEN** a live access token issued to application A
- **WHEN** application B authenticates and presents it to the revoke flow
- **THEN** the response is a success and the token row stays live

#### Scenario: Refresh token of another client is not revoked

- **GIVEN** a live refresh token whose paired access row belongs to a client of application A
- **WHEN** application B authenticates and presents it to the revoke flow
- **THEN** the response is a success and neither row changes

#### Scenario: Refresh token whose access row was purged is still revoked

- **GIVEN** a live refresh token whose paired access row no longer exists
- **WHEN** its application presents it to the revoke flow
- **THEN** the response is a success and the refresh token row is `isRevoked = true`

### Requirement: Account-wide revocation on deactivation and password change

When an account stops being active, or the password of its user changes, the system SHALL revoke every access token, every refresh token, every hub session and every browser session of that account in the same request that performs the write. The access tokens that the account obtained as the operator of an impersonation SHALL be revoked too, whichever transport issued them. IAM triggers the revocation through a cross-BC port declared in `@bridges/iam/` and implemented by an `o-auth` adapter in `@bridges/o-auth/` (HR-BRIDGES-002); IAM code never reaches `o-auth` internals. The trigger covers every IAM write path that can set `isActive` to `false` or change `password`, single-record and bulk, including the account owner's self-service password change (`iamChangePasswordMeAccount`), where the token used to make the call is revoked too. Revocation is idempotent: already-revoked rows stay revoked and no error is raised.

#### Scenario: Deactivation revokes tokens and sessions

- **GIVEN** an active account holding a live access token, its refresh token and a live hub session
- **WHEN** an administrator updates the account with `isActive = false`
- **THEN** the access token, the refresh token and the hub session rows of that account are `isRevoked = true`
- **AND** the next request with that access token is rejected with HTTP 401 `invalid_token`
- **AND** `GET /api/o-auth/authorize` with that hub session cookie is treated as unauthenticated

#### Scenario: Password change revokes tokens and sessions

- **GIVEN** an account holding a live token pair and a live hub session
- **WHEN** the password of its user is changed through any IAM update path
- **THEN** every access token, refresh token and hub session row of that account is `isRevoked = true`
- **AND** the old refresh token fails the refresh grant with `invalid_grant`

#### Scenario: Self-service password change revokes the caller's own session

- **GIVEN** an authenticated account calling with access token T, holding its refresh token and a live hub session
- **WHEN** it changes its own password through `iamChangePasswordMeAccount` with the correct current password
- **THEN** T, the refresh token and the hub session rows are `isRevoked = true`
- **AND** the next request with T is rejected with HTTP 401 `invalid_token`

#### Scenario: Bulk deactivation revokes every matched account

- **WHEN** a write path passes several accounts to the revocation port
- **THEN** the tokens and sessions of every matched account are revoked in one call

#### Scenario: Updates that touch neither field revoke nothing

- **WHEN** an account update changes neither `isActive` to `false` nor the user's password
- **THEN** no token or session row of that account changes

#### Scenario: Browser sessions end with the account

- **GIVEN** an account with two live browser sessions and one browser session of an operator who impersonates it
- **WHEN** the account is deactivated or its password changes
- **THEN** the next request of the two sessions is rejected with HTTP 401 `invalid_token`
- **AND** the session of the operator returns to the identity of the operator

#### Scenario: The operator of an impersonation is revoked

- **GIVEN** an operator who impersonates an account from a browser session and holds another impersonation token of the GraphQL mutation
- **WHEN** the account of the operator is deactivated or its password changes
- **THEN** the browser session ends and both impersonation tokens are `isRevoked = true`
