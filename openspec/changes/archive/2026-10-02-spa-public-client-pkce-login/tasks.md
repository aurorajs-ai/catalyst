TDD IS ACTIVE: every hand-written implementation task is preceded by its failing-test task (red →
green → refactor, `superpowers:test-driven-development`). Backend runner:
`pnpm --filter aurora-back test src/@app/o-auth/` and `pnpm --filter aurora-back test src/@api/o-auth/`.
Frontend runner (from `frontend/`): `npx ng test --include='<glob>' --watch=false`. CLI-generated
files (`@aurora-catalyst-generated`) are not TDD'd. `AC#n` = acceptance criterion n of T-228.

## 1. Schema, regeneration and migrations (AC#4, AC#5)

- [x] 1.1 Edit `blueprint/o-auth/application.aurora.yaml`: add `tokenEndpointAuthMethod` (enum `NONE` | `CLIENT_SECRET_BASIC`, `nullable: false`, `defaultValue: CLIENT_SECRET_BASIC`, RFC 7591 description) and set `secret` `nullable: true` (description: absent for a `NONE` application); verify with the `catalyst-schema` checks and the JSON schema in the editor
- [x] 1.2 Edit `blueprint/o-auth/client.aurora.yaml` (remove `PASSWORD` from `grantType` and from its description), `blueprint/o-auth/credential.aurora.yaml` (mark `PASSWORD` as historical, no writer emits it) and `blueprint/o-auth/authorization-code.aurora.yaml` (replace the stale "Reserved for future PKCE implementation" descriptions); verify by reading the diff
- [x] 1.3 Regenerate back and front `o-auth/application`, `o-auth/client` and `o-auth/credential` with `catalyst generate … --force`, reconcile every `.origin` per `catalyst-cli` (relevance first), regenerate `backend/src/@api/graphql.ts` and `frontend/src/app/aurora.types.ts`; verify `catalyst origin list` is empty and `OAuthClientGrantTypeEnum` has no `PASSWORD`
- [x] 1.4 Run `pnpm db:generate --name o-auth-application-token-endpoint-auth-method`; verify the `migration.sql` only adds `token_endpoint_auth_method` with default `'CLIENT_SECRET_BASIC'` and drops `NOT NULL` from `secret`, with zero hints
- [x] 1.5 Run `pnpm db:generate --name spa-public-client --custom` and write its `migration.sql` per design D9 step 2 (a–e); verify `pnpm db:check` reports no drift and, against a scratch copy of the dev data, `aurora` is `NONE` with null secret, no `PASSWORD` client or pivot remains, and no `iam_account.client_id` points to a deleted client

## 2. Backend — client authentication by declared method (AC#4, AC#5)

- [x] 2.1 RED: extend `o-auth-authenticate-application.function.spec.ts` with NONE (no compare, success), NONE presented with Basic (`invalid_client`), CLIENT_SECRET_BASIC body-only (`invalid_client`), CLIENT_SECRET_BASIC with null stored secret (`invalid_client` via dummy compare, never a thrown Error), wrong secret and unknown code; verify the new cases fail
- [x] 2.2 GREEN: make `oAuthAuthenticateApplication` read `tokenEndpointAuthMethod` before bcrypt and compare the presented method with the declared one (design D3, D3a); verify 2.1 passes with `pnpm --filter aurora-back test src/@app/o-auth/shared/`
- [x] 2.3 RED: controller specs for `o-auth-create-token.controller` and `o-auth-revoke-token.controller` asserting the client identification (Basic → method basic; no header + `client_id` body → method none, null secret; `client_secret` body ignored) and that `grant_type=password` maps to `UNSUPPORTED`; verify they fail
- [x] 2.4 GREEN: implement the identification in both controllers (one shared helper next to `oAuthParseBasicAuth` if both need it) and drop `password` from `normalizeGrantType`; verify 2.3 passes
- [x] 2.5 RED: `o-auth-create-token.handler.spec.ts` and `o-auth-revoke-token.handler.spec.ts` — presence check on `clientId` only (empty secret no longer rejected there), `PASSWORD` → `unsupported_grant_type`; `o-auth-create-token-refresh.service.spec.ts`, `o-auth-create-token-authorization-code.service.spec.ts` and `o-auth-revoke-token.service.spec.ts` — a NONE application refreshes, exchanges and revokes without a secret; fixtures use `AUTHORIZATION_CODE` clients; verify they fail
- [x] 2.6 GREEN: update both composite handlers, `flows.types.ts` (client identification type, no PASSWORD members) and the three services; delete `OAuthCreateTokenPasswordService` + spec and its barrel entries; verify `pnpm --filter aurora-back test src/@app/o-auth/` passes and `rg "OAuthCreateTokenPasswordService|grantType === 'PASSWORD'" backend/src` is empty

## 3. Backend — loopback redirect rule (AC#2, AC#5)

- [x] 3.1 RED: spec for a pure `@app/o-auth/shared/functions/` matcher (exact match; `http` + `localhost`/`127.0.0.1`/`[::1]` ignores only the port; `https`, other hosts, other path or query never match) and its origin twin; verify it fails
- [x] 3.2 GREEN: implement the matcher, export it through the shared barrel, use it in `o-auth-authorize.handler.ts` and in the origin check of `o-auth-logout.controller.ts`; add authorize-handler and logout-controller cases for port `4213` vs registered `4200`; verify `pnpm --filter aurora-back test src/@app/o-auth/ src/@api/o-auth/` passes

## 4. Backend — sign-in and the session convergence point (AC#3)

- [x] 4.1 RED: specs for `o-auth-complete-sign-in.service.ts` (creates exactly one session for the account id, returns id + expiry) and `o-auth-sign-in.handler.ts` (missing fields → `invalid_request` before verifying; verifier `null` → `InvalidGrantError`; success → convergence service called once, no token/credential service touched); verify they fail
- [x] 4.2 GREEN: implement both under `@app/o-auth/flows/application/sign-in/`, register them in the `@app/o-auth/flows` barrels; verify 4.1 passes
- [x] 4.3 RED: `o-auth-sign-in.controller.spec.ts` — foreign/missing `Origin` → 403 `access_denied` and the handler is not called; success → 204, `Cache-Control: no-store`, cookie set via `createSessionCookie`; throttle metadata uses `THROTTLE_OAUTH_SIGN_IN_*`; verify it fails
- [x] 4.4 GREEN: implement `@api/o-auth/flows/controllers/o-auth-sign-in.controller.ts` and add it to `OAuthFlowsApiControllers`; verify 4.3 passes and `rg "createSession\(" backend/src -g '!*.spec.ts'` shows one caller (the convergence service)

## 5. Backend — removals (AC#1, AC#4)

- [x] 5.1 Delete `OAuthSessionController` + spec, `OAuthCreateTokenResolver` + spec, `OAuthRevokeTokenResolver` + spec, their barrel entries, and the `oAuthCreateToken` / `oAuthRevokeToken` mutations and their types from `flows.graphql`; remove `verifyAccessToken` / `isAccessTokenLive` (and the `AccessTokenLivenessService` dependency) from `OAuthHubSessionService` + spec; regenerate GraphQL types; verify `pnpm --filter aurora-back test src/@app/o-auth/ src/@api/o-auth/` passes and `rg "o-auth/session|oAuthCreateToken\b|oAuthRevokeToken\b|isAccessTokenLive" backend/src` is empty

## 6. Backend — bootstrap seeder (AC#4)

- [x] 6.1 RED: `o-auth-bootstrap.seeder.spec.ts` — non-empty `o_auth_application` → no write; empty → `aurora` with `NONE` and no secret, `AUTHORIZATION_CODE` client `a0000000-0000-4000-8000-000000000011` with redirect `${OAUTH_SIGN_IN_FRONTEND_URL}/auth/callback` (default `http://localhost:4200/auth/callback`), pivot; no bcrypt call; verify it fails
- [x] 6.2 GREEN: rewrite the seeder per design D9 step 3, delete `BOOTSTRAP_OAUTH_APP_SECRET` and the reconcile branch; verify 6.1 passes and `rg "BOOTSTRAP_OAUTH_APP_SECRET|aurora-dev-secret" backend/src` is empty

## 7. Frontend — PKCE, callback and REST token calls (AC#1, AC#2)

- [x] 7.1 RED: spec for the PKCE helpers in `@aurora/modules/authentication/shared/` (verifier length and alphabet, S256 challenge equal to the RFC 7636 Appendix B vector, distinct values per call) and for the authorization-request starter (stores `{ state, codeVerifier, redirectURL }` in `sessionStorage`, builds the `/o-auth/authorize` URL with `redirect_uri = origin + '/auth/callback'`); verify it fails
- [x] 7.2 GREEN: implement the helpers and the starter; verify 7.1 passes with `npx ng test --include='src/@aurora/modules/authentication/**/*.spec.ts' --watch=false`
- [x] 7.3 RED: spec for the `/auth/callback` guard — state mismatch or no pending request → no HTTP call, `/callback-error`; success → one form-urlencoded POST to `/o-auth/token` with `grant_type=authorization_code`, `code`, `redirect_uri`, `code_verifier`, `client_id` and no `Authorization`, tokens stored, pending request removed, landing resolver receives `redirectURL`; failure → `/callback-error`, no retry; verify it fails
- [x] 7.4 GREEN: implement the callback guard, export it, add the top-level `auth/callback` route before the `auth` group in `app/app.routes.ts`; verify 7.3 passes
- [x] 7.5 RED: `session-recovery-coordinator.service.spec.ts` — refresh is a form POST to `/o-auth/token` (`grant_type=refresh_token`, `client_id`, no `Authorization`) under the existing Web Lock single flight; revocations are form POSTs to `/o-auth/revoke` with `client_id`; no Apollo mutation is issued; verify it fails
- [x] 7.6 GREEN: move the coordinator's refresh and `fireRevocation` to `HttpClient`, map the snake_case response to `OAuthTokens`; verify 7.5 and the existing coordinator scenarios pass

## 8. Frontend — sign-in, guard, sign-out and strategy (AC#1, AC#2)

- [x] 8.1 RED: `authentication-aurora-adapter.service.spec.ts` — `signIn` POSTs JSON to `/o-auth/sign-in` with credentials enabled and never touches `TokenStore`; `signOut` revokes through the coordinator over REST; verify it fails
- [x] 8.2 GREEN: implement the adapter changes; remove `oAuthCreateToken` / `oAuthRevokeToken` from `authentication.graphql.ts`, `ClientGrantType` and `CreateTokenInput` from `authentication.types.ts`; verify 8.1 passes
- [x] 8.3 RED: specs for the local-strategy guard (authenticated → true; unauthenticated → starts the authorization request with the requested URL, `/sign-out` excluded), `aurora.provider.spec.ts` (`'local'` → that guard), `no-local-auth.guard.spec.ts` and `sign-out.component.spec.ts` (local: revoke, clear, navigate to `/o-auth/logout?client_id&post_logout_redirect_uri=<origin>/signed-out`) with environments that have no `applicationSecret`; verify they fail
- [x] 8.4 GREEN: replace `AUTH_STRATEGY.PASSWORD` with `LOCAL = 'local'`, drop `applicationSecret` from `environment.type.ts` and every `environments/*.ts`, replace `authenticationPasswordGuard` with the local-strategy guard (default of `AUTH_GUARD`), update `aurora.provider.ts` and the sign-out component; verify 8.3 passes
- [x] 8.5 RED: `login-form.spec.ts` — success follows `continue` by full-page navigation; `invalid_grant` (HTTP 400) shows `InvalidCredentials` inline without a global toast; no safe `continue` → the authorization request starts; verify it fails
- [x] 8.6 GREEN: rewrite `login-form.ts` (remove `attemptAuthenticatedContinue`, the landing branch, `getAccessToken`, the `OAuthSessionService` dependency); delete `oauth-session.service.ts` + spec; verify 8.5 passes
- [x] 8.7 RED: `apollo.factory.spec.ts` — no operation gets a Basic header and no `isBasicOperation` branch exists; verify it fails
- [x] 8.8 GREEN: delete `aurora-graphql-auth.handler.ts` + spec, `GRAPHQL_AUTH_HANDLER`, `GraphQLAuthHandler`, the `authHandler` dependency and the Basic branch of the error link, and their barrel exports; verify 8.7 passes and `rg "applicationSecret|BASIC_AUTH_OPERATIONS|GRAPHQL_AUTH_HANDLER|Basic \\$\\{" frontend/src` is empty (AC#1)
- [x] 8.9 RED → GREEN: `account-form.component.spec.ts` — a `USER` account offers `AUTHORIZATION_CODE` clients; change `account-form.component.ts` accordingly; remove `client.GrantType.PASSWORD` from `public/i18n/o-auth/{en,es}.json`; verify the spec passes
- [x] 8.10 Run the whole frontend suite (`pnpm --filter aurora-front test`) and `pnpm --filter aurora-front build`; verify both succeed

## 9. Tests that used the PASSWORD grant (AC#3, AC#4, AC#5)

- [x] 9.1 Rewrite the token acquisition of `revocation-and-sessions.e2e-spec.ts`, `masked-property-query-guard.e2e-spec.ts` and `oauth-bootstrap-seeder-idempotency.e2e-spec.ts` to sign-in → authorize (cookie + PKCE) → token, with a local function per file (design D12); switch the `PASSWORD` client of `business-partner-portal-iam-provisioning.e2e-spec.ts` to `AUTHORIZATION_CODE`; add e2e cases for sign-in Origin rejection, no token on sign-in, and a public client refreshing and revoking without a secret; verify they type-check (`pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json`)

## 10. CLI template mirror (AC#6)

- [x] 10.1 Run `node scripts/packager/publish.mjs`; verify `packages/cli/src/templates/**` carries the new files and none of the removed ones (`rg "applicationSecret|o-auth-session.controller|o-auth-create-token.resolver|aurora-graphql-auth" packages/cli/src/templates` is empty) and `pnpm cli:test` passes

## 11. Documentation (AC#1–AC#6)

- [x] 11.1 Update `blueprint/o-auth/CONTEXT.md` to the present state (grant types without PASSWORD, public/confidential applications, sign-in flow, hub session creation, loopback rule), `backend/README.md` (login walkthrough with sign-in + authorize + token), and the worked examples of `backend/.claude/skills/catalyst-handler-composer/SKILL.md` and `backend/.claude/skills/catalyst-project-structure/SKILL.md`; then invoke `catalyst-update-skill-registry`; verify no doc mentions `grant_type=password`, `POST /o-auth/session` or `oAuthCreateToken`
- [x] 11.2 (Optional) Add `@rule` JSDoc citations of the successor rules in the authorize matcher, the sign-in controller and `oAuthAuthenticateApplication` once `/business-rules:promote` assigns their ids

## 12. Verification gates

- [x] 12.1 Scoped suites green: `pnpm --filter aurora-back test src/@app/o-auth/`, `pnpm --filter aurora-back test src/@api/o-auth/`, the frontend suite, Prettier and the barrels lint on the diff
- [x] 12.2 SPEC CONFORMITY — fresh context, read-only verifier (not the implementer): walk every requirement and scenario of `specs/**` and classify each as implemented / partial / missing with file:line and the covering test; checked boxes are not evidence; any partial or missing item returns to implementation before 12.3
- [x] 12.3 `/security-review` over the change's diff in fresh context (o-auth, new public endpoint, secrets, crypto/session handling); fix every confirmed finding before 12.4
- [x] 12.4 `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; fix verified findings
- [x] 12.5 MANUAL (human, shared database). BEFORE the first boot that applies `20261001221428_spa-public-client`: the dev satellite (port 5200) borrows the `aurora` application through an `AUTHORIZATION_CODE` client with redirect `http://localhost:5200/callback`; provision that satellite from the HUB with its own application, update its `.env` (`OAUTH_APPLICATION_CODE`, `OAUTH_APPLICATION_SECRET`), and delete the 5200 client and its pivot from `aurora` — otherwise the migration refuses to run (its guard raises an exception while `aurora` has an `AUTHORIZATION_CODE` client). Apply the migration only after this PR reaches `main`. Then run the o-auth and business-partner-portal e2e suites, then log in through the SPA in the main checkout and in one worktree (`4200+N`), sign out, confirm no silent re-login, and log in to one satellite to confirm AC#5. Done 2026-10-02 before the merge, by the owner's choice: the dev satellite client moved to its own application `aurora-satellite-dev`; the migration applied on the shared database; o-auth + business-partner-portal e2e 9/10 files green (the failing `purchase-invoice-header-state-machine` fails on `main` too and is untouched by this branch); SPA login, sign-out, login again and Back verified in a worktree on port 4249. No dev satellite exists, so the satellite login was not exercised; AC#5 rests on the unchanged BFF and `/callback` code and the confidential-client unit tests.
- [x] 12.6 Tick every acceptance criterion of T-228 with its evidence before opening the PR (marked for human review: `packages/cli/` soft path)

## 13. After archive

- [x] 13.1 After `/opsx:archive`, run `/business-rules:promote` to apply the derogations and scaffold the new rules declared in the proposal; the human fills the new rule bodies
