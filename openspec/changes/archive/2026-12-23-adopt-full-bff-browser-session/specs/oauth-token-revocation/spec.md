# Spec Delta

## MODIFIED Requirements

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
