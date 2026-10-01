## MODIFIED Requirements

### Requirement: Successful revocation invalidates the session

On a valid request whose `token` matches a stored refresh token — resolved by the SHA-256 hex digest of the presented value against `tokenHash` — the system SHALL mark that refresh token AND its paired access token (`accessTokenId`) as `isRevoked = true`, so the refresh token can no longer mint access tokens AND the paired access token is rejected by the authentication guard on the very next request, before its `exp`.

#### Scenario: Refresh token is revoked

- **WHEN** a valid revoke request presents a stored, non-revoked refresh token
- **THEN** the refresh token row is updated to `isRevoked = true`
- **AND** its paired access token row is updated to `isRevoked = true`

#### Scenario: Revoked refresh token can no longer refresh

- **WHEN** a previously revoked refresh token is later presented to the refresh grant (`oAuthCreateToken` / `POST /api/o-auth/token`)
- **THEN** the refresh grant fails with `invalid_grant`

#### Scenario: Logout invalidates the access token before it expires

- **GIVEN** an access token whose `exp` is still in the future and its paired refresh token
- **WHEN** the refresh token is revoked through the revocation endpoint
- **THEN** the next request presenting that access token to any `@Auth`-protected endpoint is rejected with HTTP 401 `invalid_token`

## ADDED Requirements

### Requirement: Account-wide revocation on deactivation and password change

When an account stops being active, or the password of its user changes, the system SHALL revoke every access token, every refresh token and every hub session of that account in the same request that performs the write. IAM triggers the revocation through a cross-BC port declared in `@bridges/iam/` and implemented by an `o-auth` adapter in `@bridges/o-auth/` (HR-BRIDGES-002); IAM code never reaches `o-auth` internals. The trigger covers every IAM write path that can set `isActive` to `false` or change `password`, single-record and bulk. Revocation is idempotent: already-revoked rows stay revoked and no error is raised.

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

#### Scenario: Bulk deactivation revokes every matched account

- **WHEN** a bulk account update sets `isActive = false` on several accounts
- **THEN** the tokens and sessions of every matched account are revoked

#### Scenario: Updates that touch neither field revoke nothing

- **WHEN** an account update changes neither `isActive` to `false` nor the user's password
- **THEN** no token or session row of that account changes
