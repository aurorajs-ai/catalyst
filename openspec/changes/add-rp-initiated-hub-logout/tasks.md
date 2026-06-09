## 1. Backend — navigable hub logout endpoint (TDD)

- [x] 1.1 Write FAILING tests for the logout endpoint logic: `post_logout_redirect_uri` accepted when it matches the resolved client's registered allowlist and rejected (no redirect) otherwise; `hub_session` cleared with attributes matching set-time; `state` echoed on the redirect; idempotent when no `hub_session` is present. Runner: `pnpm --filter @aurora-catalyst/backend test` scoped to the new spec.
- [x] 1.2 Implement `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts` — `GET /api/o-auth/logout`: parse `hub_session` (reuse the `OAuthAuthorizeController` approach), call `OAuthHubSessionService.clearSessionCookie(res)`, validate `post_logout_redirect_uri` against the client allowlist, 302-redirect echoing `state`. No dedicated handler (pure clear + validated redirect, like `OAuthSessionController`).
- [x] 1.3 Register the controller in the `@api/o-auth/flows` barrel (`OAuthFlowsApiControllers` in `backend/src/@api/o-auth/flows/index.ts`) — barrel-and-spread per HR-FLOWS-001; do NOT create a `logout.module.ts`.
- [x] 1.4 Run the backend test scope green; refactor.

## 2. Backend — un-stub BFF `/auth/logout` hub revocation (TDD)

- [x] 2.1 Write FAILING test for `AuthController.logout()`: in `aurora-hub` mode it performs a server-to-server refresh-token revocation against the hub with HTTP Basic auth; the secret never reaches the browser; a hub-side failure still resolves the logout successfully (best-effort). Runner: `pnpm --filter @aurora-catalyst/backend test` scoped to the auth controller spec.
- [x] 2.2 Implement the revocation in `backend/src/@api/authorization-code/controllers/auth.controller.ts` `logout()`, removing the `TODO` no-op; reuse the HTTP Basic client auth pattern from the token exchange.
- [x] 2.3 Run the backend test scope green; refactor.

## 3. Frontend — initiate RP logout by top-level navigation (TDD)

- [x] 3.1 Write FAILING test: under `AUTHORIZATION_CODE` strategy, `signOut()` clears local credentials BEFORE navigating, and the navigation target is the hub `GET /api/o-auth/logout` URL carrying `post_logout_redirect_uri` (the satellite terminal page) and a `state` value. Runner: `pnpm --filter <frontend-pkg> test` scoped to the auth adapter / sign-out.
- [x] 3.2 Implement the navigation in the `@app` sign-out layer (`frontend/src/app/domains/auth/sign-out/sign-out.component.ts`), NOT in the `@aurora` adapter — the adapter stays framework-agnostic (revoke + `tokenStore.clear()` only) per HR-PORTS-001, symmetric to how `@app/domains/auth/sign-in/oauth-session.service.ts` owns the OAuth-flow specifics. After revoke + clear, perform top-level navigation to the hub logout URL resolved from environment config (`environment.api.rest` + `environment.oAuth.applicationCode`; same origin in `local-provider`).
- [x] 3.3 Update `frontend/src/app/domains/auth/sign-out/sign-out.component.ts` and `signed-out.component.ts`: remove the "DEFERRED FOLLOW-UP" notes once wired; ensure `/signed-out` is the `post_logout_redirect_uri` target.
- [x] 3.4 Run the frontend test scope green; refactor.

## 4. Config & citations

- [ ] 4.1 Document the `post_logout_redirect_uri` resolution (reuses `OAuthClient.redirect` allowlist) and that the hub URL stays backend-only in the BFF (`OAUTH_HUB_SERVER_URL`); the frontend navigates only to its own `${api.rest}/auth/logout`. No new secret, no new frontend env var.
- [ ] 4.2 (optional) Add `@rule` JSDoc citations in the logout controller — reference precedent `BR-OAUTH-AUTHCODE-005` for the anti-open-redirect validation, and the new `o-auth/hub-session` rule IDs once promoted.

## 5. aurora-hub wiring — BFF-redirect (TDD)

- [x] 5.1 Write FAILING test for a navigable `GET /auth/logout` on `AuthController`: 302-redirects to `${hubApiUrl}/api/o-auth/logout` carrying `client_id` (application code), `post_logout_redirect_uri` (the satellite `/signed-out` page), and `state`; the hub URL is never returned to the browser. Runner: `pnpm --filter aurora-back test -- --testPathPattern auth.controller`.
- [x] 5.2 Implement `GET /auth/logout` in `backend/src/@api/authorization-code/controllers/auth.controller.ts` (distinct verb from the existing `POST /auth/logout`); reuse `hubApiUrl`/`applicationCode`/`frontendUrl` config. Run green.
- [x] 5.3 Write FAILING test: under `AUTHORIZATION_CODE` strategy the sign-out flow navigates to `${environment.api.rest}/auth/logout` (its own origin, no hub URL), AND triggers the `POST /auth/logout` hub revocation with the refresh token (giving that endpoint a caller). Runner: `pnpm --filter aurora-front test`.
- [x] 5.4 Update the frontend sign-out flow (`frontend/src/app/domains/auth/sign-out/sign-out.component.ts`): navigate to the BFF `${api.rest}/auth/logout` instead of `${api.rest}/o-auth/logout`; wire the `POST /auth/logout` revocation for `aurora-hub`. Keep `@aurora` adapter framework-agnostic (HR-PORTS-001). PASSWORD strategy unchanged. Run green.

## 6. Round-2 corrections (TDD)

- [x] 6.1 Write FAILING test then change the hub logout controller (`o-auth-logout.controller.ts`) to validate `post_logout_redirect_uri` by SAME-ORIGIN against the registered `OAuthClient.redirect` (keep the absolute-URL guard): same origin + different path accepted; different origin rejected (no redirect); non-absolute rejected with 400. Runner: `pnpm --filter aurora-back test -- --testPathPattern o-auth-logout`.
- [x] 6.2 Write FAILING test then wire the `@app` sign-out flow to call `POST /auth/logout` with the refresh token (read BEFORE local cleanup) for the `AUTHORIZATION_CODE` strategy, best-effort, before the BFF-redirect navigation. Keep the `@aurora` adapter framework-agnostic (HR-PORTS-001). Runner: `pnpm --filter aurora-front test`.

## 7. Verification & catalog

- [x] 7.1 Re-run `judgment-day` (Round 3) in FRESH context (NOT the implementer): blind dual review of the full diff → confirm the Round-2 findings are resolved and no regressions. Gate test quality: each new test must FAIL if its covered logic breaks (no tautological/TDD-theater tests). — **Round 3: both judges APPROVED ✅** (Round 1: C1–C5 fixed; Round 2: same-origin + revoke caller fixed; Round 3: clean, only INFO).
- [ ] 7.2 After `/opsx:archive`, run `/business-rules:promote` to crystallize the two new `o-auth/hub-session` rules declared in the proposal (RP-initiated hub-session termination; `post_logout_redirect_uri` anti-open-redirect).
