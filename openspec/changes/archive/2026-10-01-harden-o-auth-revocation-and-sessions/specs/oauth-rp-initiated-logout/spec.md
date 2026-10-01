## MODIFIED Requirements

### Requirement: Navigable hub logout endpoint terminates the hub session

The system SHALL expose a navigable `GET /api/o-auth/logout` endpoint that, given a request carrying a `hub_session` cookie, (1) marks the `o_auth_session` row identified by the cookie's `jti` as `isRevoked = true` and (2) clears that cookie by emitting a `Set-Cookie` expiration whose attributes (`httpOnly`, `secure`, `sameSite`, `domain`, `path`) match those used when the cookie was set, so the browser actually drops it. Revoking the row ends the session server-side even if a copy of the cookie survives in another place. The endpoint MUST be idempotent: a request without a valid `hub_session`, or whose session row is missing or already revoked, still completes and redirects rather than erroring.

#### Scenario: Logout clears the hub session cookie

- **WHEN** the browser navigates to `GET /api/o-auth/logout` with a valid `hub_session` cookie and an allowed `post_logout_redirect_uri`
- **THEN** the `o_auth_session` row named by the cookie's `jti` is `isRevoked = true`
- **AND** the response clears the `hub_session` cookie (expiration `Set-Cookie` with matching attributes)
- **AND** the response is a 302 redirect to the `post_logout_redirect_uri`

#### Scenario: Logout is idempotent without a session

- **WHEN** the browser navigates to `GET /api/o-auth/logout` with no `hub_session` cookie, or with one whose row is already revoked, and an allowed `post_logout_redirect_uri`
- **THEN** the endpoint completes without error and 302-redirects to the `post_logout_redirect_uri`

#### Scenario: No silent re-authentication after logout

- **WHEN** a user completes logout and then navigates to `GET /api/o-auth/authorize` with no other valid session
- **THEN** the request is treated as unauthenticated (it is NOT re-authenticated by a surviving `hub_session`)

#### Scenario: A copied cookie is dead after logout

- **GIVEN** a copy of the `hub_session` cookie value taken before logout
- **WHEN** that copy is replayed to `GET /api/o-auth/authorize` after logout
- **THEN** the request is treated as unauthenticated because its session row is revoked
