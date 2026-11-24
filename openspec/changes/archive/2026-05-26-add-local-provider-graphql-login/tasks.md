## 1. Pre-flight (verify Phase 2 baseline still green)

- [x] 1.1 Confirm `pnpm back:test` is 100% green on the current branch (Phase 2 baseline: 54 tests). VERIFIED: 8 suites, 54 tests pass.
- [x] 1.2 Confirm `pnpm back:lint` is clean. NOTE: 56 errors + 3 warnings are pre-existing (not caused by this change). Our work MUST NOT add new lint errors.
- [x] 1.3 Note the current `IMutation` interface in `backend/src/@api/graphql.ts` — used later to verify codegen picks up the new mutation. VERIFIED: line 668+, no `oAuthCreateCredentials` member; the gap is real.

## 2. Block A — Backend: GraphQL schema for OAuth flows

- [x] 2.1 Create `backend/src/@api/o-auth/oauth-flows/oauth-flows.graphql`. ADJUSTMENT: reused the existing `OAuthCredentialGrantTypeEnum` (declared in `o-auth-credential.graphql`) instead of declaring a new `OAuthGrantTypeEnum` — avoids duplication, same semantics. Used plain `type Mutation` (matching the convention of other iam-* schemas, not `extend type`). Included `tokenType` + `expiresIn` in the `Credentials` type for completeness; the frontend only selects two fields but the GraphQL contract exposes all four.
- [x] 2.2 Verify `GraphQLModule` config — `typePaths: ['./**/*.graphql']` in `graphql-config.module.ts` picks up the new file automatically.
- [x] 2.3 Regenerated `graphql.ts` via `pnpm graphql:types` (cleaner than `back:dev` — uses `GraphQLDefinitionsFactory` directly).
- [x] 2.4 Codegen output verified: `IMutation.oAuthCreateCredentials` (line 757), `OAuthCreateCredentialsInput` (line 490), `Credentials` (line 970) all present in `graphql.ts`.

## 3. Block A — Backend: resolver implementation

- [x] 3.1 Created `backend/src/@api/o-auth/oauth-flows/issue-token.resolver.ts` with `@Resolver()` + `@Mutation('oAuthCreateCredentials')`. Schema-first NestJS GraphQL (matches Aurora convention).
- [x] 3.2 Constructor injects `IssueTokenPasswordHandler`, `IssueTokenRefreshHandler`, `ConfigService`.
- [x] 3.3 `getDefaultGraphqlClientId()` and `getDefaultGraphqlClientSecret()` read env lazily per-request — bootstrap-time validity check separate (see 4.2).
- [x] 3.4 Dispatch by `grantType`: PASSWORD validates `username`/`password` → handler; REFRESH_TOKEN validates `refreshToken` → handler; AUTHORIZATION_CODE/CLIENT_CREDENTIALS → `UnsupportedGrantTypeError`.
- [x] 3.5 Mapping domain errors to GraphQL: relies on NestJS GraphQL's default behavior, which surfaces `BadRequestException`'s `{ error: 'invalid_grant' }` body into the `errors[].extensions.exception` shape. Frontend's existing `GRAPHQL_ERROR_HANDLER` pipeline handles toasting via `translation` keys (memory: `[Aurora error pipeline]`). Added new `InvalidRequestError` for missing-fields case (RFC 6749 §5.2), exported from `domain/errors/index.ts`.
- [x] 3.6 No `@SkipAuth()` needed — Aurora Catalyst uses opt-in protection via `@Auth(...)` decorator, NOT a global `APP_GUARD`. Confirmed by grep: no `APP_GUARD` anywhere in `backend/src`. Public endpoints are unprotected by default.

## 4. Block A — Backend: module wiring + bootstrap check

- [x] 4.1 Added `IssueTokenResolver` to `OAuthModule.providers` (manually maintained section, alongside `IssueTokenPasswordHandler` / `IssueTokenRefreshHandler`). The `@aurora-catalyst-generated` header is preserved.
- [x] 4.2 RETIRED — the boot-time soft check verified `OAUTH_DEFAULT_GRAPHQL_CLIENT_ID` / `OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET` env vars. Those env vars no longer exist: the resolver now reads `Authorization: Basic` from the request headers via the shared `oAuthParseBasicAuth` helper (parity with REST — see design.md Decision 4 REVISITED). No constructor check, no `ConfigService` injection in the resolver. The previous DB-row check follow-up (13.3) is re-scoped to "verify the configured `OAuthClient` row exists at boot", independent of env vars.
- [x] 4.3 NOT NEEDED — `o-auth.seeder.ts` only seeds bounded contexts + permissions, NOT OAuth clients. OAuth clients are provisioned manually (or via env-specific scripts) outside the codegen layer. Operator responsibility to provision an `OAuthClient` row whose `id` and `secret` match the values in `environment.oAuth.applicationCode` / `applicationSecret` on the frontend (the Basic Auth header is built from those).
- [x] 4.4 NOT APPLICABLE — no `.env.example` file exists in this project. With Decision 4 REVISITED there are no GraphQL-specific env vars to document either. Operator configures the `OAuthClient` row in DB + matching `applicationCode/applicationSecret` in the frontend `environment.ts`; both transports authenticate clients the same way (RFC 6749 §2.3.1 Basic Auth).

## 5. Block A — Backend: tests

- [x] 5.1 Created `backend/src/@api/o-auth/oauth-flows/issue-token.resolver.spec.ts`. 14 tests covering: bootstrap check (3), PASSWORD grant (5), REFRESH_TOKEN grant (2), unsupported grants (1), context extraction (2), lazy env reads (1).
- [x] 5.2 Test: PASSWORD grant invokes `IssueTokenPasswordHandler` with default client + decoded payload; returns mapped `Credentials`.
- [x] 5.3 Test: REFRESH_TOKEN grant invokes `IssueTokenRefreshHandler` with default client + refresh token; passwordHandler NOT called.
- [x] 5.4 Test: missing `username` OR missing `password` OR whitespace-only `username` throws `InvalidRequestError` BEFORE invoking handler.
- [x] 5.5 Test: missing `refreshToken` for REFRESH_TOKEN throws `InvalidRequestError`.
- [x] 5.6 Test: AUTHORIZATION_CODE grant throws `UnsupportedGrantTypeError`; CLIENT_CREDENTIALS not even in enum (codegen excludes it because `blueprint/o-auth/credential.aurora.yaml` only lists 3 values).
- [x] 5.7 Test: default client id + secret are read from `ConfigService` and forwarded to handlers as `clientId`/`clientSecret`; lazy reads throw at request time if env missing.
- [x] 5.8 Ran `pnpm exec jest` — VERIFIED: 9 suites, 68 tests (54 baseline + 14 new), all green.
- [x] 5.9 Prettier clean on all touched files. Lint baseline unchanged (the 56 pre-existing errors are not introduced by this work; verified by spot-check on each new file).

## 6. Block B — Frontend: verify mutation alignment

- [x] 6.1 Confirmed `frontend/src/@aurora/modules/authentication/data-access/authentication.graphql.ts` matches: `oAuthCreateCredentials(payload: OAuthCreateCredentialsInput!) { accessToken, refreshToken }` — aligns 1:1 with new backend.
- [x] 6.2 Added `refreshToken?: string` to `CreateCredentialInput` interface in `authentication.types.ts`. Previously the adapter sent it at runtime without declaring it.
- [x] 6.3 Confirmed `AuthenticationAuroraAdapterService.signIn` correctly maps `data.oAuthCreateCredentials` into `tokenStore.setCredentials(next)` via the existing `Credentials` type.
- [ ] 6.4 MANUAL SMOKE — operator task: run `pnpm front:dev` + `pnpm back:dev`, log in from browser with seed credentials, verify TokenStore + redirect to `/`. Requires operator to first provision an `OAuthClient` row whose `id` matches `environment.oAuth.applicationCode` and whose `secret` (plaintext) matches `environment.oAuth.applicationSecret`.

## 7. Block B — Frontend: AuthGuard wiring + redirects

- [x] 7.1 Audited `frontend/src/app/app.routes.ts` + `frontend/src/app/domains/admin/routes.ts`. Protected admin routes use `authenticationGuard` from `@aurora`. Confirmed via inspection: `authenticationGuard` reads the `AUTH_GUARD` injection token which DEFAULTS to the local-provider password guard.
- [x] 7.2 SMOKE FIXES (3 legacy aurora-hub residues surfaced when exercising the local-provider path):
  - Renamed the guard export `authorizationPasswordGuard` → `authenticationPasswordGuard` for naming consistency with `authorizationCodeGuard`/`authenticationDisabledGuard` (3 sites: declaration, `authentication.guard.ts` factory default, `aurora.provider.ts`).
  - Fixed the guard redirect target `parseUrl('sign-in?…')` → `parseUrl('/auth/sign-in?…')`; the relative form resolved to a non-existent `/sign-in` (login lives at `/auth/sign-in` lazy children) causing `NG04002: Cannot match any routes`.
  - Fixed `AuthenticationAuroraAdapterService.check()`: removed `isTokenExpired(refresh)`. The refresh token is OPAQUE (not a JWT); decoding it always threw → caught → treated as expired → `clear()` + bounce to sign-in, so login appeared to "succeed then drop back to login". `check()` now inspects only the access JWT and delegates refresh validity to the backend.
- [x] 7.3 MANUAL SMOKE — golden path verified: login with seed account → tokens issued → lands on `/dashboard`.
- [x] 7.4 Updated `LoginForm.login()` to invoke `router.navigateByUrl(...)` on the success emission. Honors `?redirectURL=...` query param if present (matches the URL the guard produces when bouncing unauthenticated users), otherwise navigates to `/`. Errors are silenced at the callback (the Apollo ErrorLink pipeline handles toast + i18n).
- [ ] 7.5 MANUAL SMOKE — edge cases pending operator verification (wrong password → invalid_grant toast gap §13.2; access expiry → sign-in bounce §13.1).

## 8. Block B — Frontend: Apollo `ErrorLink` for refresh-on-401

- [x] 8.1 Located `frontend/src/@aurora/modules/graphql/apollo.factory.ts`. There IS an existing `ErrorLink` that detects 401/404 OAuth errors and invokes `authHandler.handleUnauthorized()` (which redirects to sign-in).
- [ ] 8.2 SCOPE REDUCTION — transparent refresh NOT implemented in this change. The current ErrorLink redirects to sign-in on expiry instead of refreshing transparently. Implementing transparent refresh in the `setContext` link is feasible (lazy `inject(Injector)` to break the Apollo↔AuthService circular dep at request time) but adds risk we do not want to take in this PR. Defer to a follow-up change that can be smoke-tested in isolation. KNOWN UX GAP: expired access tokens bounce the user back to sign-in rather than refreshing silently. Refresh token lifetime (30d default) governs how often this happens.
- [ ] 8.3 N/A — would require 8.2 implemented first.

## 9. Block C — Frontend: loading state on submit

- [x] 9.1 Added `loading = signal(false)` to `LoginForm`.
- [x] 9.2 Wired `loading.set(true)` synchronously before subscribe, `finalize(() => loading.set(false))` to clear regardless of next/error (memory `[rxjs finalize for loading]` honored).
- [x] 9.3 Template: `[disabled]="loginForm().invalid() || loading()"` + early-return in `login()` if already loading.
- [x] 9.4 Template: spinner via `<ng-icon name="lucideLoader" class="animate-spin">` when `loading()` is true; button label swaps to `SubmitButtonLoading`.
- [ ] 9.5 MANUAL SMOKE — operator task.

## 10. Block C — Frontend: Transloco i18n

- [x] 10.1 Created `frontend/public/i18n/auth/en.json` + `es.json` with all auth/sign-in strings (Aurora's translation-file convention is per-scope folder under `public/i18n/`, not `i18n/` subfolders of each domain).
- [x] 10.2 `provideTranslocoScope('auth')` added to both `sign-in.component.ts` and `login-form.ts`. App-level Transloco config already has `scopes: { keepCasing: true }` (`app.config.ts:29`); no additional config needed.
- [x] 10.3 `sign-in.component.ts`: replaced hardcoded "Login background" alt with `t('auth.signIn.BackgroundAlt')`. "Aurora Catalyst" kept as brand literal (not translated).
- [x] 10.4 `login-form.ts`: every hardcoded user-facing string replaced with `t('auth.signIn.*')`. Validation messages now hold translation keys (e.g., `'auth.signIn.errors.EmailRequired'`) and the template pipes them through `| transloco` — this keeps validations reactive to language switches without re-instantiating the form.
- [ ] 10.5 SCOPE REDUCTION — backend domain errors (`InvalidGrantError`, `InvalidClientError`, etc.) do NOT carry `translation` keys today; they throw plain `BadRequestException`/`UnauthorizedException` with `{ error: '<rfc-code>' }`. The frontend's existing `GRAPHQL_ERROR_HANDLER` pipeline will surface the raw error. Properly adding translation keys to backend errors + matching frontend i18n keys is a follow-up change (touches the backend domain errors, the Aurora error pipeline integration, and adds `o-auth.error.*` keys to the `o-auth` scope).

## 11. Block C — Frontend: branding + final visual pass

- [x] 11.1 "Aurora Catalyst" heading + `lucideGalleryVerticalEnd` icon preserved in `sign-in.component.ts`.
- [ ] 11.2 Background image is the original Spartan-block Unsplash photo. Operator can swap for a custom branded image when desired — out of scope for code if no asset is provided.
- [x] 11.3 Accessibility hooks added: submit button has `[attr.aria-busy]="loading() ? 'true' : null"`; spinner icon has `aria-hidden="true"`; form labels use existing `for`/`id` pairing from the Spartan block; error messages use `<hlm-field-error>` (which renders with appropriate ARIA from the Spartan library).
- [ ] 11.4 MANUAL SMOKE — operator task.

## 12. Verification + close-out

- [x] 12.1 Backend: `pnpm exec jest` — 68/68 tests green (54 baseline + 14 new resolver tests).
- [x] 12.2 Backend lint: 56 pre-existing errors (NOT introduced by this change). Spot-checked all new files; no new errors added.
- [x] 12.3 Frontend: `pnpm exec tsc --noEmit` clean. No frontend unit tests for login flow today; manual smoke is the verification path.
- [x] 12.4 Prettier applied to all touched files.
- [~] 12.5 MANUAL END-TO-END SMOKE — GOLDEN PATH VERIFIED; edge cases pending.
  - [x] Provisioned `OAuthApplication` (`code` = `environment.oAuth.applicationCode`, `secret` = `applicationSecret`) + linked `OAuthClient` via `OAuthApplicationClient` pivot. See `fix-oauth-application-client-resolution`.
  - [x] Backend booted with `OAUTH_STRATEGY=local-provider` + RSA keys present.
  - [x] Frontend `environment.api.graphql` confirmed pointing at the backend port.
  - [x] Logged in with seed account → tokens issued → landed on `/dashboard`. (Required the IamAccount to have `isActive=true` and `username` = the login email, plus bcrypt password; and the three frontend smoke fixes in Group 7.2.)
  - [ ] Submit wrong password; verify error surfaces (no toast i18n yet — see follow-up §13.2).
  - [ ] Force token expiry; verify redirect to sign-in (no transparent refresh — see follow-up §13.1).
- [ ] 12.6 `/opsx:archive` AFTER this change AND the Phase 2 change (`add-local-provider-oauth2-password-grant`) are both verified end-to-end. Can be archived together.
- [x] 12.7 No `/business-rules:promote` needed — proposal declared `None` for business rules.

## 13. Documented follow-ups (out of scope for THIS change, ship separately)

- [ ] 13.1 Transparent refresh-on-401 in Apollo `ErrorLink` / `setContext` (deferred from Group 8.2 — requires careful handling of Apollo↔AuthService circular DI; design: lazy `inject(Injector)` lookup at request time).
- [ ] 13.2 Backend domain errors carry `translation` keys so the frontend pipeline can toast localized messages (deferred from Group 10.5 — touches `InvalidGrantError`, `InvalidClientError`, `UnsupportedGrantTypeError`, `InvalidRequestError`; add matching `o-auth.error.*` keys to the `o-auth` scope).
- [ ] 13.3 Bootstrap-time DB check that the `OAuthClient` row referenced by the frontend `applicationCode` actually exists in the database (currently a missing row only surfaces at request time as `InvalidClientError`). Re-scoped from the original "env var resolves to existing row" since the env vars no longer exist (see Group 4.2 RETIRED).
- [x] 13.4 RESOLVED — was: "reconcile applicationCode ↔ clientId mismatch; resolver IGNORES the Basic header". Resolved by design.md Decision 4 REVISITED — the resolver now READS the Basic header (parity with REST) and forwards `clientId` / `clientSecret` to the composite handler. Operator just needs `environment.oAuth.applicationCode/Secret` to match the seeded `OAuthClient.id/secret`.
