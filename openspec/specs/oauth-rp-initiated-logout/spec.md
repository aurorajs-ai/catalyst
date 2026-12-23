# oauth-rp-initiated-logout Specification

## Purpose

RP-initiated (front-channel) logout flow that terminates the hub session by clearing the `hub_session` cookie and then returns the browser to the satellite terminal page via a validated `post_logout_redirect_uri`.

## Requirements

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

### Requirement: Post-logout redirect destination validated by same-origin against the registered redirect

The endpoint MUST validate the requested `post_logout_redirect_uri` by SAME-ORIGIN comparison against the resolved client's registered `OAuthClient.redirect` before redirecting to it. Both MUST be absolute `http(s)` URLs; the destination is accepted only when its origin equals the registered redirect's origin. The same loopback exception as `/authorize` applies (RFC 8252 §7.3): when the registered redirect uses the `http` scheme and its host is `localhost`, `127.0.0.1` or `[::1]`, the port is ignored and scheme and host MUST still be equal; the exception never applies to `https` nor to any other host. A destination on a different origin MUST NOT be used as a redirect target (anti-open-redirect; precedent: the successor of BR-OAUTH-AUTHCODE-005). Same-origin (rather than the stricter exact-match the `/authorize` endpoint applies to `redirect_uri`) is deliberate: `OAuthClient.redirect` is single-valued and set to the login callback, so the post-logout destination (`/signed-out`) shares the login origin but a different path.

#### Scenario: Same-origin destination is honored

- **WHEN** `GET /api/o-auth/logout` is called with a `post_logout_redirect_uri` whose origin matches the resolved client's registered `redirect` (e.g. registered `https://app.example/callback`, requested `https://app.example/signed-out`)
- **THEN** the endpoint 302-redirects to that destination
- **AND** the `state` query parameter, when supplied, is echoed back on the redirect

#### Scenario: Loopback destination on another port is honored

- **GIVEN** the client's registered `redirect` is `http://localhost:4200/auth/callback`
- **WHEN** `GET /api/o-auth/logout` is called with `post_logout_redirect_uri=http://localhost:4213/signed-out`
- **THEN** the endpoint 302-redirects to that destination

#### Scenario: Cross-origin destination is rejected

- **WHEN** `GET /api/o-auth/logout` is called with a `post_logout_redirect_uri` on a different origin than the registered `redirect` (a different port included, unless the registered redirect is `http` loopback)
- **THEN** the endpoint does NOT redirect the browser to that destination
- **AND** it responds with a client error (no open redirect)

#### Scenario: Non-absolute destination is rejected

- **WHEN** `GET /api/o-auth/logout` is called with a `post_logout_redirect_uri` that is not an absolute `http(s)` URL
- **THEN** the endpoint responds with a client error (no `TypeError`/500)

### Requirement: Satellite initiates RP logout by navigating to its own BFF after local cleanup

The frontend SHALL, in both strategies: (1) end the browser session via `POST /auth/logout`, which revokes its refresh token at the issuer, (2) clear its session state, then (3) perform a top-level browser navigation to its OWN backend logout endpoint (`${api.rest}/auth/logout`), NOT directly to the hub. The frontend MUST NOT need to know the hub URL — the BFF owns it (symmetric to how login navigates to `${api.rest}/auth/login`). This is what makes the `httpOnly` hub cookie — unreachable from client JavaScript and possibly on another domain — clearable by the hub itself. Steps (2) and (3) SHALL run only after the first call succeeds: after a failure the session can still be alive, and the terminal page would say that it is closed. The revocation at the issuer stays best-effort inside the backend.

#### Scenario: Authorization Code strategy revokes then navigates to the BFF logout

- **WHEN** a user signs out while the active auth strategy is `AUTHORIZATION_CODE`
- **THEN** `POST /auth/logout` is sent with the session cookie and no token
- **AND** the session state is cleared
- **AND** the browser performs a top-level navigation to the satellite's own `${api.rest}/auth/logout`, carrying no hub URL

#### Scenario: The backend does not confirm the end of the session

- **WHEN** `POST /auth/logout` fails
- **THEN** the browser does not navigate to `${api.rest}/auth/logout`, and the user can try again

#### Scenario: Round-trip lands on the terminal page

- **WHEN** the BFF redirects to the hub logout and the hub redirects back to the satellite `post_logout_redirect_uri`
- **THEN** the user lands on the `signed-out` terminal page with the browser session already ended
