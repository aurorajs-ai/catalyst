# frontend-transparent-token-refresh Specification

## Purpose
TBD - created by archiving change add-transparent-token-refresh. Update Purpose after archive.

## Requirements
### Requirement: Transparent refresh and retry on access-expiry 401

The Apollo client SHALL, when a user (Bearer) operation fails with the access-expiry `UNAUTHENTICATED` error and a refresh token is present, attempt `AuthenticationService.signInUsingRefreshToken()` and retry the failed operation, so a still-valid session continues without the user noticing.

#### Scenario: Expired access is refreshed and the operation retried
- **WHEN** a Bearer GraphQL operation returns the access-expiry 401 and the token store holds a refresh token
- **THEN** the `ErrorLink` triggers `signInUsingRefreshToken()`, and on success retries the same operation
- **AND** the retried operation carries the fresh Bearer token (via the existing context link) and succeeds
- **AND** the user is not redirected

#### Scenario: Refresh fails → sign out
- **WHEN** the refresh attempt fails (no refresh token, or the refresh grant returns `invalid_grant`)
- **THEN** the client routes to `handleUnauthorized()` (clears credentials and redirects to `/auth/sign-in`)

### Requirement: Concurrent 401s share a single refresh

The client SHALL coalesce simultaneous access-expiry 401s into a single in-flight refresh (single-flight): concurrent failing operations MUST await the same refresh and retry after it, never triggering more than one refresh per expiry.

#### Scenario: Several operations expire at once
- **WHEN** multiple Bearer operations return the access-expiry 401 within the same window
- **THEN** exactly one `signInUsingRefreshToken()` runs
- **AND** every queued operation is retried once the shared refresh resolves

### Requirement: Each operation is retried at most once

The client MUST retry a given operation at most once after a refresh; if an already-retried operation fails again with the access-expiry 401, it MUST go to `handleUnauthorized()` rather than refreshing again, preventing an infinite loop.

#### Scenario: Retried operation still unauthorized
- **WHEN** an operation that was already retried after a refresh returns the access-expiry 401 again
- **THEN** no further refresh is attempted
- **AND** the client routes to `handleUnauthorized()`

### Requirement: Only user operations trigger a refresh

Refresh SHALL be attempted only for user (Bearer) operations; the client-authenticated Basic operations (`oAuthCreateToken`, `oAuthRevokeToken`) MUST NOT trigger a refresh, so a failed login/revoke or the refresh grant itself cannot re-enter the refresh path.

#### Scenario: Failed login does not trigger refresh
- **WHEN** `oAuthCreateToken` (a Basic operation) returns an error
- **THEN** the client does NOT attempt a token refresh

### Requirement: No construction-time circular dependency

The refresh wiring MUST reach `AuthenticationService` through a lazy `Injector` lookup at error time, so the Apollo client does not acquire a construction-time dependency on `AuthenticationService` (which would recreate the `Apollo ↔ AuthenticationService` cycle that the `TokenStore` split avoids).

#### Scenario: Apollo client constructs without the auth cycle
- **WHEN** the Apollo client and its links are constructed at bootstrap
- **THEN** no eager injection of `AuthenticationService` occurs in the link chain
- **AND** `AuthenticationService` is resolved only when a refresh is actually needed
