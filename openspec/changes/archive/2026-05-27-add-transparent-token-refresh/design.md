## Context

Verified current behavior (`@aurora/modules/graphql/apollo.factory.ts`):
- `SetContextLink` attaches `Authorization: Bearer <access>` ONLY when `!isTokenExpired(access)`; for client ops (`oAuthCreateToken`, `oAuthRevokeToken`) it attaches `Basic` via `auroraAuthHandler.getAuthorizationHeader`.
- `ErrorLink` detects the access-expiry 401 (`statusCode 401` + message `OAuthAccessToken not allowed`) and calls `authHandler.handleUnauthorized()`.
- `auroraAuthHandler` is a plain const with NO DI; `handleUnauthorized()` is currently a no-op `console.warn`.
- `AuthenticationService.signInUsingRefreshToken(): Observable<boolean>` already exists (used by the route guard's `check()`); it calls `oAuthCreateToken` (refresh grant) and persists new tokens via `TokenStore.setCredentials()`.
- `TokenStore` deliberately has zero Apollo dependency so the Apollo factory can inject it without the `Apollo ↔ AuthenticationService ↔ Apollo` cycle.

## Goals / Non-Goals

**Goals:** on an access-expiry 401, refresh + retry the operation transparently; redirect only when refresh is impossible/fails; survive concurrent 401s; no loops.

**Non-Goals:** changing the refresh mechanism (`signInUsingRefreshToken` stays as-is); backend changes; touching opaque-refresh-token semantics; proactive (pre-emptive) refresh before expiry.

## Decisions

### D1 — The auth handler owns `tryRefresh()`; the ErrorLink orchestrates retry
Extend the `GraphQLAuthHandler` interface with `tryRefresh(): Promise<boolean>` (true ⇒ a fresh access token is now in `TokenStore`). The `ErrorLink`, on an access-expiry 401, calls `tryRefresh()`; on success it retries via `forward(operation)` (the retried request re-runs `SetContextLink`, which now reads the fresh `tokenStore.accessToken()`); on failure it calls `handleUnauthorized()`. The handler is the existing Apollo↔auth seam, so the auth dependency lives there, not in the factory.

### D2 — Break the DI cycle with a lazy `Injector` lookup
Replace the plain default `auroraAuthHandler` with a DI-aware handler provided via factory (in `aurora.provider.ts`, or the token's factory) that captures `inject(Injector)` at construction and does `injector.get(AuthenticationService)` / `injector.get(Router)` **at error time**. Construction-time the handler has no hard ref to `AuthenticationService`, so no cycle (same rationale as the `TokenStore` split).

### D3 — Retry via the ErrorLink returning an observable
In `@apollo/client/link/error`, the callback receives `{ error, operation, forward }` and may return an `Observable` to retry. Use `fromPromise(authHandler.tryRefresh()).flatMap(ok => ok ? forward(operation) : <empty + handleUnauthorized>)`. The fresh Bearer is applied by the existing `SetContextLink` on the retried pass — no manual header surgery.

### D4 — Single-flight refresh
The handler memoizes the in-flight refresh as one shared promise; concurrent 401s `await` the same promise and all retry once it resolves. The promise is cleared when it settles, so a later expiry starts a new refresh.

### D5 — Retry at most once
Before retrying, mark the operation (`operation.setContext({ __refreshRetried: true })`). If an already-retried operation 401s again, skip refresh and go straight to `handleUnauthorized()` — no infinite loop.

### D6 — Scope: only user/Bearer access-expiry triggers refresh
`tryRefresh` is attempted ONLY when: the error is the access-expiry 401 AND the operation is NOT a Basic op (`oAuthCreateToken`/`oAuthRevokeToken`) AND a refresh token is present in `TokenStore`. The refresh mutation itself (`oAuthCreateToken`, Basic) is excluded, so it cannot re-enter the refresh path; if the refresh grant fails it returns `invalid_grant` (400), not the 401, so there is no loop.

### D7 — Wire a real `handleUnauthorized()`
The refresh-failed / no-refresh path needs a real sign-out + redirect (today it is a no-op warn). The DI-aware handler clears credentials (`TokenStore.clear()` / `AuthenticationService.signOut()`) and navigates to `/auth/sign-in`.

## Risks / Trade-offs

- **[Infinite refresh/retry loop]** → mitigated by D5 (retry-once flag), D6 (Basic + refresh-op exclusion). The retried op carries a fresh token; if it STILL 401s, sign out.
- **[Concurrent 401 stampede]** → D4 single-flight: one refresh, all queued ops retried after.
- **[Apollo v4 ErrorLink retry semantics]** → confirm `return forward(operation)` from the error callback retries in the installed `@apollo/client` version; if the API differs, fall back to a `RetryLink`-style wrapper or an `ApolloLink` that owns the refresh gate. Verify before implementing.
- **[Refresh sets tokens asynchronously]** → the `flatMap` guarantees `signInUsingRefreshToken()` (and its `TokenStore.setCredentials`) completes before `forward(operation)` re-runs `SetContextLink`. Safe ordering.
- **[Risk surface = auth link path]** → smoke-test in isolation (the reason §13.1 was deferred).

## Migration Plan

- Additive behavior change in the link error path; rollback = revert the `ErrorLink` to call `handleUnauthorized()` directly and restore the plain `auroraAuthHandler`.
- Resolves the §13.1 NOTE in `frontend-local-provider-login`.

## Open Questions

- Exact `@apollo/client` version's `ErrorLink` retry contract (return-observable vs `RetryLink`) — verify at apply time.
- Where the DI-aware handler is provided: token `factory` vs explicit `{ provide: GRAPHQL_AUTH_HANDLER, useFactory }` in `aurora.provider.ts`. Lean the latter (consistent with `GRAPHQL_ERROR_HANDLER`).
