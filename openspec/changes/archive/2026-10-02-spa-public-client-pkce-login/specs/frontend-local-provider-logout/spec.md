## MODIFIED Requirements

### Requirement: Logout revokes the session server-side

`AuthenticationService.signOut()` SHALL attempt server-side revocation of the current refresh token before discarding local credentials, by POSTing `application/x-www-form-urlencoded` `token=<refresh token>` and `client_id=<applicationCode>` to `{environment.api.rest}/o-auth/revoke` (RFC 7009) with no `Authorization` header, so logout ends the token session on the server and not only in the browser.

#### Scenario: Revoke is called with the current refresh token

- **WHEN** the user logs out and a refresh token is present in the token store
- **THEN** `signOut()` sends one form-urlencoded request to `/api/o-auth/revoke` carrying that refresh token and the `client_id`, with no `Authorization` header
- **AND** then clears the local credentials

### Requirement: Local credentials are always cleared

Logout SHALL clear the local credentials regardless of the revoke call's outcome (best-effort): a network or server error during revoke MUST NOT leave the user in a logged-in client state.

#### Scenario: Revoke call fails

- **WHEN** the revocation request errors (network or server failure)
- **THEN** `signOut()` still clears the local token store
- **AND** completes the logout as successful from the client's perspective

### Requirement: Logout trigger and redirect

The application SHALL provide a logout trigger at the `/sign-out` route that invokes `signOut()`. In the local strategy it SHALL then end the hub session by navigating the browser to `{environment.api.rest}/o-auth/logout?client_id=<applicationCode>&post_logout_redirect_uri=<window.location.origin>/signed-out` (capability `oauth-rp-initiated-logout`), so a later authorization request cannot sign the user back in silently with a surviving `hub_session` cookie. The satellite strategy keeps navigating to its own BFF logout endpoint.

#### Scenario: Navigating to sign-out logs the user out

- **WHEN** the user navigates to `/sign-out` in the local strategy
- **THEN** `signOut()` runs
- **AND** the browser navigates to `/api/o-auth/logout` with the `client_id` and a `post_logout_redirect_uri` ending in `/signed-out`
- **AND** the user ends on `/signed-out` with the `hub_session` row revoked

#### Scenario: After logout the guard blocks protected routes

- **WHEN** a logged-out user (no local credentials, hub session revoked) attempts to navigate to a guarded route
- **THEN** the authorization request ends on `/auth/sign-in?continue=…` and the login form is shown

## REMOVED Requirements

### Requirement: Revoke operation carries Basic client credentials

**Reason**: The SPA is a public client: it holds no secret, so no Basic header can be built.
Revocation moved from the GraphQL mutation to the REST endpoint, where the SPA identifies itself
with `client_id` in the form body.

**Migration**: See "Logout revokes the session server-side". The Apollo Basic handler
(`aurora-graphql-auth.handler.ts`) and the `GRAPHQL_AUTH_HANDLER` token are deleted.
