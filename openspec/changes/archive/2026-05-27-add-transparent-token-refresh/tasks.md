## 1. Auth handler seam (DI-aware + refresh)

- [x] 1.1 Extend the `GraphQLAuthHandler` interface (`@aurora/modules/graphql/graphql.types.ts`) with `tryRefresh(): Promise<boolean>` (true ⇒ a fresh access token is now in `TokenStore`)
- [x] 1.2 Provide a DI-aware auth handler via factory in `aurora.provider.ts` (`{ provide: GRAPHQL_AUTH_HANDLER, useFactory }`), replacing the plain default `auroraAuthHandler`. Capture `inject(Injector)` and resolve `AuthenticationService` / `Router` lazily at call time (D2, no construction-time cycle):
  - `getAuthorizationHeader` — keep the existing Basic-for-`oAuthCreateToken`/`oAuthRevokeToken` logic
  - `tryRefresh` — single-flight (one shared in-flight promise, cleared on settle, D4); delegates to `AuthenticationService.signInUsingRefreshToken()`; returns `false` when no refresh token is present
  - `handleUnauthorized` — real sign-out: clear credentials + navigate to `/auth/sign-in` (today it is a no-op `console.warn`, D7)

## 2. ErrorLink: refresh + retry

- [x] 2.1 In `apollo.factory.ts`, on the access-expiry 401 (`statusCode 401` + `OAuthAccessToken not allowed`), return an observable that runs `tryRefresh()` then retries via `forward(operation)` on success; on failure routes to `handleUnauthorized()` (D1/D3)
  - FIX (post-smoke): the chain order had to change from `[headersLink, errorLink, http]` to `[errorLink, headersLink, http]`. Apollo's `forward(operation)` only re-executes DOWNSTREAM links, so with `SetContextLink` upstream of `ErrorLink` the retry did NOT re-attach the fresh `Bearer` (D3's assumption was wrong). Extracted `createAuroraGraphqlLinks(deps)` (httpLink injectable) + integration spec `apollo.factory.spec.ts` (8 tests) proving the retry now re-attaches the fresh token.
- [x] 2.2 Retry-once guard: mark the operation context (`__refreshRetried`) before retrying; an already-retried op that 401s again goes straight to `handleUnauthorized()` — no loop (D5)
- [x] 2.3 Scope guard: attempt refresh ONLY for Bearer ops with a refresh token present; exclude the Basic ops (`oAuthCreateToken`, `oAuthRevokeToken`) so the refresh grant cannot re-enter the refresh path (D6)
- [x] 2.4 Verify the installed `@apollo/client` `ErrorLink` retry contract (return-observable from the error callback). If the API differs, adapt (e.g. a `RetryLink`/gate link) — see design Open Questions
  - Confirmed `@apollo/client@4.1.9`: the `ErrorLink` callback returns `Observable<ApolloLink.Result> | void` and `forward(operation)` retries. v4 uses **RxJS** observables (not zen-observable), so the design's `fromPromise().flatMap()` sketch was adapted to `from(tryRefresh()).pipe(switchMap(...))` + `EMPTY`. No `RetryLink` fallback needed.

## 3. Verification

- [x] 3.1 Unit-test the handler logic where feasible (mock `AuthenticationService` + `TokenStore`): single-flight (concurrent `tryRefresh` → one `signInUsingRefreshToken`), `tryRefresh` returns `false` without a refresh token, Basic ops excluded
  - `src/app/aurora-auth.handler.spec.ts` — 6 tests, all green via `ng test --include=src/app/aurora-auth.handler.spec.ts`. Covers: Basic header for `oAuthCreateToken`/`oAuthRevokeToken` (null otherwise), `tryRefresh` returns `false` without a refresh token (service not called), single-flight (3 concurrent → 1 `signInUsingRefreshToken`), in-flight cleared after settle, `handleUnauthorized` → `signOut` + redirect.
- [x] 3.2 Manual smoke (requires running app — perform manually): (a) force access-token expiry mid-session → an in-page operation refreshes + retries with no bounce; (b) trigger several operations at once on expiry → exactly one refresh; (c) revoke/expire the refresh token → operation fails refresh → redirect to `/auth/sign-in`
  - VERIFIED LIVE (Chrome, via `window.__APOLLO_CLIENT__`): 3 concurrent `IamPaginateAccounts` with an expired access token produced exactly ONE `oAuthCreateToken` (single-flight) and all 3 retried successfully with data, no redirect (a+b). Net order: `[paginate×3, oAuthCreateToken×1, paginate×3]`. The refresh-failure → `/auth/sign-in` path (c) was observed in earlier runs before the backend fix landed. Required the backend Opción B fix (commit `1e6e64f`) compiled into `dist/` on the running server (:9080).
  - How to force (a): in DevTools, edit `localStorage` credentials so the access-token JWT is expired (or wait ~1h) while keeping a valid refresh token, then trigger any Bearer query. (b): expired access + fire several queries simultaneously, confirm one `oAuthCreateToken` (refresh grant) in the Network tab. (c): also corrupt/expire the refresh token → expect redirect to `/auth/sign-in`.
