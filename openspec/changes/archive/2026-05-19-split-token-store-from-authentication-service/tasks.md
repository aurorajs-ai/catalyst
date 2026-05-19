## 1. Introduce TokenStore (zero-coupling addition)

- [x] 1.1 Create `frontend/src/@aurora/modules/authentication/shared/token-store.service.ts`. Holds `credentials` (writable signal), `accessToken` / `refreshToken` (computed from credentials), `authenticated` (computed). Constructor hydrates from `readCredentials()` (existing helper in `authentication.ts`). Methods: `setCredentials`, `getCredentials`, `clear`. ZERO Apollo import.
- [x] 1.2 Re-export `TokenStore` from `frontend/src/@aurora/modules/authentication/index.ts` and from the `@aurora` barrel so consumers can `inject(TokenStore)` via the public surface.
- [x] 1.3 Smoke-build: nothing else changes yet; TokenStore exists in isolation. Dev server compiles clean.

## 2. Narrow AuthenticationService and update adapters

- [x] 2.1 Edit `frontend/src/@aurora/modules/authentication/shared/authentication.service.ts`. Remove abstract declarations for `accessToken`, `refreshToken`, `authenticated`, `setCredentials`, `getCredentials`, `clear`. Keep `signIn`, `signInUsingRefreshToken`, `signOut`, `signUp`, `forgotPassword`, `resetPassword`, `check`.
- [x] 2.2 Edit `frontend/src/@aurora/modules/authentication/shared/adapters/authentication-aurora-adapter.service.ts`. Inject `TokenStore`. Remove the local `credentials` signal and the `accessToken/refreshToken/authenticated` computed; remove `setCredentials/getCredentials/clear` (they live in TokenStore now). Update every internal reference (`this.setCredentials(...)` → `this.tokenStore.setCredentials(...)`, etc.). `check()` reads tokens from `this.tokenStore`. `signOut()` calls `this.tokenStore.clear()`. `signIn`/`signInUsingRefreshToken` call `this.tokenStore.setCredentials(returnedCredentials)` on success.
- [x] 2.3 Edit `frontend/src/@aurora/modules/authentication/shared/adapters/authentication-disabled.service.ts`. Same shape: inject `TokenStore`, delegate. The disabled adapter's `check()` and `signOut()` typically no-op or always-return; just ensure the abstract surface satisfies the narrowed `AuthenticationService` class.

## 3. Wire TokenStore into the auth provider

- [x] 3.1 Edit `frontend/src/@aurora/modules/authentication/shared/authentication.provider.ts`. Add `TokenStore` to the provider list returned by `provideAuthentication()` so it resolves at the same DI scope as `AuthenticationService`.
- [x] 3.2 Verify the `AuthenticationService` provider still receives the same concrete implementation it had before (no DI-mapping accidents).

## 4. Drop the Injector workaround in Apollo factory

- [x] 4.1 Edit `frontend/src/@aurora/modules/graphql/apollo.factory.ts`. Remove `inject(Injector)` and `getAuthenticationService` closure. Replace with `const tokenStore = inject(TokenStore);`. Drop the legacy comment about cyclic dependencies.
- [x] 4.2 Update `SetContextLink` callback: replace `getAuthenticationService().accessToken()` with `tokenStore.accessToken()`. Keep the `isTokenExpired` check.
- [x] 4.3 Verify the `GRAPHQL_AUTH_HANDLER` Basic-credentials branch still wins for `oAuthCreateCredentials` (the handler returns first; TokenStore branch is the else).

## 5. Audit and migrate consumers

- [x] 5.1 Run a project-wide grep: `grep -rn 'authenticationService\.\(accessToken\|refreshToken\|authenticated\|getCredentials\|setCredentials\|clear\)' frontend/src/`. List every match.
- [x] 5.2 For each match, decide:
   - **State read** (e.g., `accessToken()`, `authenticated()`, `getCredentials()`) → switch the caller to inject `TokenStore` and call the equivalent method there.
   - **Behavior call** (e.g., `signIn`, `signOut`, `check`) → no change.
- [x] 5.3 If a consumer needs BOTH (e.g., sign-in component that calls `signIn` then needs to gate UI on `authenticated`), inject both services. The two are independent.
- [x] 5.4 Compile-check: `tsc` should be clean. Any remaining type error indicates a missed consumer.

## 6. Verify in dev browser

- [x] 6.1 Restart dev server (Vite HMR may not handle the abstract-class surface change cleanly).
- [x] 6.2 Hard-reload the browser. Log in with valid credentials. Verify token persists in `localStorage` under `CREDENTIALS_KEY` and the dashboard loads (auth header present on the first paginate request).
- [x] 6.3 Sign out. Verify `CREDENTIALS_KEY` is removed and the user is redirected to login.
- [x] 6.4 Pre-existing-session smoke test: log in, close the tab, reopen — verify `TokenStore` re-hydrates from localStorage and the session continues without a re-login.
- [x] 6.5 Force token expiration (manually edit the JWT exp in localStorage or set a short-lived token in the OAuth client) and verify `check()` triggers `signInUsingRefreshToken()` via TokenStore reads.

## 7. Propagate to aurora-catalyst-cli starter templates

- [x] 7.1 Identify and run the project sync script that copies aurora-catalyst's `@aurora/modules/authentication/*` into `aurora-catalyst-cli/src/templates/frontend/application/src/@aurora/modules/authentication/*`. (Script location: TBD — confirm with the user.)
- [x] 7.2 Verify the templates in the CLI repo now contain `token-store.service.ts` and the narrowed `authentication.service.ts`.
- [x] 7.3 If there is a CI check that verifies the templates match the source, ensure it passes.

## 8. Documentation and cleanup

- [x] 8.1 Delete the orphan `frontend/src/@aurora/modules/authentication/shared/authentication.interceptor.ts` (no consumer since the apollo-upload-client migration; we discussed leaving it but it's now clearly dead code and the refactor is a good cleanup moment).
- [x] 8.2 Update CLAUDE.md (or any project-level architecture doc) to mention the TokenStore vs AuthenticationService split and link to this archived change for the rationale.
