# Spec Delta

## MODIFIED Requirements

### Requirement: Logout revokes the session server-side

`AuthenticationService.signOut()` SHALL call `POST {environment.api.rest}/auth/logout` in both strategies. The backend ends the browser session and revokes its tokens, so logout ends the session on the server and not only in the browser. The client SHALL send no token.

#### Scenario: Revoke is called with the current refresh token

- **WHEN** the user logs out
- **THEN** `signOut()` sends one request to `/api/auth/logout` with the session cookie and no token
- **AND** the backend revokes the refresh token of that session

### Requirement: Local credentials are always cleared

Logout SHALL clear the session state of the client regardless of the outcome of the call (best-effort): a network or server error MUST NOT leave the user in a logged-in client state.

#### Scenario: Revoke call fails

- **WHEN** the logout request errors (network or server failure)
- **THEN** `signOut()` still clears the session state
- **AND** completes the logout as successful from the client's perspective

### Requirement: Logout trigger and redirect

The application SHALL provide a logout trigger at the `/sign-out` route that invokes `signOut()`. In both strategies it SHALL then navigate the browser to `{environment.api.rest}/auth/logout`, which redirects to the logout endpoint of the issuer (capability `oauth-rp-initiated-logout`), so a later authorization request cannot sign the user back in silently with a surviving `hub_session` cookie.

#### Scenario: Navigating to sign-out logs the user out

- **WHEN** the user navigates to `/sign-out` in the local strategy
- **THEN** `signOut()` runs
- **AND** the browser navigates to `/api/auth/logout`, which redirects to `/api/o-auth/logout` with the `client_id` and a `post_logout_redirect_uri` ending in `/signed-out`
- **AND** the user ends on `/signed-out` with the `hub_session` row revoked

#### Scenario: After logout the guard blocks protected routes

- **WHEN** a logged-out user (no browser session, hub session revoked) attempts to navigate to a guarded route
- **THEN** the authorization request ends on `/auth/sign-in?continue=…` and the login form is shown
