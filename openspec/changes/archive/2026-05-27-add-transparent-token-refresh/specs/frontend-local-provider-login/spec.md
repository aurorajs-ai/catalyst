## MODIFIED Requirements

### Requirement: 401 GraphQL responses redirect the user to sign-in

The Apollo client SHALL, on an access-expiry `UNAUTHENTICATED` error, FIRST attempt a transparent token refresh and retry the operation (see capability `frontend-transparent-token-refresh`); it MUST route the user to `/auth/sign-in` via `handleUnauthorized()` ONLY when the refresh is unavailable or fails (no refresh token, or the refresh grant returns `invalid_grant`). Redirect is the fallback, not the default behavior.

#### Scenario: Expired access token is refreshed transparently
- **WHEN** a GraphQL operation returns `UNAUTHENTICATED` because the access token expired and a refresh token is present
- **THEN** the Apollo `ErrorLink` triggers a transparent refresh and retries the operation
- **AND** the user is NOT redirected

#### Scenario: Refresh failure bounces the user to sign-in
- **WHEN** the transparent refresh is unavailable or fails (no refresh token, or `invalid_grant`)
- **THEN** the Apollo `ErrorLink` invokes `handleUnauthorized()`
- **AND** the user is redirected to `/auth/sign-in`
