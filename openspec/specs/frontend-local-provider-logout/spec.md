# frontend-local-provider-logout Specification

## Purpose
TBD - created by archiving change add-local-provider-logout. Update Purpose after archive.
## Requirements
### Requirement: Logout revokes the session server-side

`AuthenticationService.signOut()` SHALL attempt server-side revocation of the current refresh token via the `oAuthRevokeToken` mutation before discarding local credentials, so logout ends the session on the server and not only in the browser.

#### Scenario: Revoke is called with the current refresh token
- **WHEN** the user logs out and a refresh token is present in the token store
- **THEN** `signOut()` reads that refresh token and calls the `oAuthRevokeToken` mutation with it
- **AND** then clears the local credentials

### Requirement: Local credentials are always cleared

Logout SHALL clear the local credentials regardless of the revoke call's outcome (best-effort): a network or server error during revoke MUST NOT leave the user in a logged-in client state.

#### Scenario: Revoke call fails
- **WHEN** the `oAuthRevokeToken` mutation errors (network or server failure)
- **THEN** `signOut()` still clears the local token store
- **AND** completes the logout as successful from the client's perspective

### Requirement: Revoke operation carries Basic client credentials

The Apollo per-operation auth handler SHALL attach an HTTP Basic `Authorization` header built from the application client credentials for the `oAuthRevokeToken` operation, matching the login operation, instead of falling back to the Bearer access token.

#### Scenario: oAuthRevokeToken gets a Basic header
- **WHEN** the `oAuthRevokeToken` operation is sent through the Apollo link
- **THEN** the auth handler returns a `Basic` Authorization header derived from `applicationCode`/`applicationSecret`

### Requirement: Logout trigger and redirect

The application SHALL provide a logout trigger at the `/sign-out` route that invokes `signOut()` and redirects the user to `/auth/sign-in`.

#### Scenario: Navigating to sign-out logs the user out
- **WHEN** the user navigates to `/sign-out`
- **THEN** `signOut()` runs
- **AND** the user is redirected to `/auth/sign-in`

#### Scenario: After logout the guard blocks protected routes
- **WHEN** a logged-out user (no local credentials) attempts to navigate to a guarded route
- **THEN** the authentication guard redirects them to `/auth/sign-in`
