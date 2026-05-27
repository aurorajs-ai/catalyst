## Why

Access tokens expire after ~1h; refresh tokens live ~30d. Today, when an in-page GraphQL operation fails with `UNAUTHENTICATED` because the access token expired, the Apollo `ErrorLink` routes to `handleUnauthorized()` (and the default `auroraAuthHandler.handleUnauthorized()` is a no-op `console.warn`). The user's request fails and — on the next navigation — the route guard's `check()` bounces them to sign-in, even though their refresh token is still valid. This is the documented UX gap §13.1 (deferred from `add-local-provider-graphql-login`, Block 8.2): users re-authenticate roughly every hour for no reason.

## What Changes

- **Transparent refresh-on-401**: the Apollo `ErrorLink`, on an access-expiry `UNAUTHENTICATED` error, SHALL attempt `AuthenticationService.signInUsingRefreshToken()` and **retry the failed operation** (which then carries the fresh Bearer token via the existing `SetContextLink`), instead of failing/bouncing. Only when the refresh is unavailable or fails (`invalid_grant`) does it fall through to `handleUnauthorized()` → `/auth/sign-in`.
- **Single-flight refresh**: concurrent operations that 401 simultaneously share ONE in-flight refresh and all retry after it, rather than firing N refreshes.
- **Retry at most once** per operation — no infinite refresh/retry loop if the retried request still 401s.
- **Scope guard**: refresh is attempted ONLY for user/Bearer operations. Client-authenticated Basic operations (`oAuthCreateToken`, `oAuthRevokeToken`) never trigger a refresh (a failed login/revoke is not an access-expiry).
- **DI seam**: the `GraphQLAuthHandler` gains a `tryRefresh(): Promise<boolean>` method and becomes DI-aware (provided via factory with a lazy `inject(Injector)` lookup at error time) so it can reach `AuthenticationService` WITHOUT reintroducing the `Apollo ↔ AuthenticationService` construction-time cycle (the reason `TokenStore` was split out). `handleUnauthorized()` is also wired to a real sign-out + redirect (currently a no-op warn).
- **NOT changed**: the refresh mechanism itself (`signInUsingRefreshToken()` already exists and is used by `check()`); the opaque-refresh-token handling; the backend.

## Capabilities

### New Capabilities
- `frontend-transparent-token-refresh`: on an access-expiry 401, the Apollo link refreshes the session and retries the operation (single-flight, retry-once, Bearer-only), keeping the user signed in until the refresh token itself expires/revokes.

### Modified Capabilities
- `frontend-local-provider-login`: the "401 GraphQL responses redirect the user to sign-in" requirement changes — redirect is now the FALLBACK (refresh fails/unavailable), not the default behavior; the §13.1 follow-up NOTE is resolved.

## Business rules affected

None. This is a frontend token-lifecycle / UX behavior; it introduces no domain invariant. (Catalog is empty.)

## Impact

- **Frontend only**: `@aurora/modules/graphql/apollo.factory.ts` (ErrorLink refresh+retry), `handlers/aurora-auth.handler.ts` + `graphql.types.ts` (`GraphQLAuthHandler.tryRefresh`, real `handleUnauthorized`), a DI-aware auth-handler provider (in `aurora.provider.ts` or the token factory) with lazy `inject(Injector)`.
- **No backend change. No new dependencies.**
- **Risk surface**: the Apollo link error path + auth lifecycle — must be smoke-tested in isolation (the reason it was deferred from the original change).
