# Tasks — align-satellite-oauth-authorization-code

> TDD ACTIVE (Complex). Logic-bearing tasks: failing test first, then implement.
> Runner: `pnpm --filter aurora-back test -- <pattern>` (testbench). The BFF controller
> calls the hub via `HttpService` — mock it in unit tests.

## 1. Preconditions

- [x] 1.1 Confirm the hub (aurora-hub :8080) has the new flow live — verified live: `/auth/login` → `/api/o-auth/authorize` (PKCE + client_id=aurora) → `/auth/sign-in?continue=`.
- [x] 1.2 Confirm/seed on the hub an `OAuthApplication` `code=aurora` linked to an `OAuthClient` `grantType=AUTHORIZATION_CODE` with `redirect` EXACTLY `http://localhost:4201/callback` — confirmed (redirect matched; flow minted code).
- [x] 1.3 Locate the source BFF (`aurora-catalyst/backend/src/@api/authorization-code/`) and the packager (`scripts/packager/backend/authorization-code.mjs`).

## 2. Verifier store (TDD) — D1

- [x] 2.1 FAILING tests for a server-side verifier store: `put(state, verifier)` then `take(state)` returns it once and deletes it (single use); `take` of unknown/expired/consumed → null; entries expire after the TTL.
- [x] 2.2 Implement an injectable verifier store (in-memory `Map` + short TTL + single-use `take`), designed so a shared (Redis) impl can replace it later. Register it in `authorization-code.module.ts`.

## 3. PKCE + `/auth/login` (TDD) — D1, D2

- [x] 3.1 FAILING tests for the PKCE helper: `code_challenge === BASE64URL(SHA256(code_verifier))` (S256); verifier is URL-safe high-entropy.
- [x] 3.2 FAILING tests for `login`: redirect URL contains `response_type=code`, non-empty `state`, `code_challenge`, `code_challenge_method=S256`, `client_id`=application code; URL does NOT contain the verifier; the verifier is stashed in the store under `state`.
- [x] 3.3 Implement `login`: generate `state`+`code_verifier`+`code_challenge`, stash verifier by `state`, redirect with PKCE params and `client_id`=application code. Make tests pass.

## 4. RFC `/token` exchange + refresh (TDD) — D3

- [x] 4.1 FAILING tests for `exchangeToken`: posts to `{hub}/api/o-auth/token` with `application/x-www-form-urlencoded`, body `grant_type=authorization_code`+`code`+`redirect_uri`+`code_verifier`, and `Authorization: Basic`; retrieves the verifier by `state`; never calls `/credentials`; never puts the secret in the body; unknown/consumed `state` → rejected, no exchange.
- [x] 4.2 Implement `exchangeToken` against `/token` (form-urlencoded + Basic), consuming the verifier from the store.
- [x] 4.3 FAILING test + implement `refreshToken`: `/token` form-urlencoded `grant_type=refresh_token` + Basic (drop `/credentials`).
- [x] 4.4 Confirm `/auth/me` and `/auth/verify` still work (proxy to hub GraphQL / JWKS) — adjust only if the contract changed.

## 5. Satellite env / config — D2, D5

- [x] 5.1 Decide and document: `OAUTH_APPLICATION_CODE` set to the application code `aurora` (reuse) vs a new `OAUTH_APPLICATION_CODE`. Update the BFF to read the application code accordingly.
      Decision: reuse `OAUTH_APPLICATION_CODE`, now renamed internally to `applicationCode` in the controller. Comment in auth.controller.ts states clearly: "OAUTH_APPLICATION_CODE = application code (e.g. aurora), NOT the OAuthClient UUID."
- [x] 5.2 Confirm `OAUTH_APPLICATION_SECRET` is backend-only; verify the satellite frontend `environment.ts` does not depend on `oAuth.applicationSecret` for auth-code (note cleanup if vestigial).
      Finding: `applicationSecret` appears in frontend `environment.ts` and is used by `aurora-graphql-auth.handler.ts` for `oAuthCreateToken`/`oAuthRevokeToken` GraphQL ops (Password Grant flow). In auth-code mode the frontend never calls `oAuthCreateToken` — the BFF handles token exchange. The `applicationSecret` in the frontend environments is vestigial for the auth-code path. Cleanup deferred along with `/auth/sign-in` UI removal (explicit follow-up scope per design.md).

## 6. Propagation — D4

> DEFERRED (archived under Option A): the satellite behavior is complete and verified end-to-end;
> CLI propagation (BFF packager + frontend `application.mjs` + installer note) is a post-archive
> follow-up to run when publishing to `aurora-catalyst-cli`. This is the change's only open item.

- [ ] 6.1 Run `node scripts/packager/backend/authorization-code.mjs` to push the updated BFF (+ verifier store) to the CLI template.
- [ ] 6.2 Add an installer/env note in `aurora-catalyst-cli` (`installers/authorization-code.ts` or docs): `OAUTH_APPLICATION_CODE` is the application code; `OAUTH_APPLICATION_SECRET` required.

## 7. Live patch — aurora-app1 — D4

- [x] 7.1 Applied the updated BFF + verifier store to aurora-app1 (direct copy from banco HEAD) + the frontend gating (guards, provider factory, environment.type, callback-error, signed-out + route); `tsc --noEmit` + `ng build` green.
- [x] 7.2 aurora-app1 env set: `OAUTH_APPLICATION_CODE=aurora`, `OAUTH_APPLICATION_SECRET` aligned to the OAuthApplication secret (a trailing-`.` typo in the value was the final `invalid_client` 401 fix), front in auth-code mode via `environment.authStrategy`.

## 8. Verification

- [x] 8.1 Testbench: scoped tests green (33 tests / 3 suites: pkce-verifier-store, pkce-helpers, auth.controller); `tsc --noEmit` clean; `openspec validate align-satellite-oauth-authorization-code --strict` valid.
- [x] 8.2 Live smoke (end-to-end): user-confirmed working after aligning the satellite `OAUTH_CLIENT_SECRET` to the **OAuthApplication.secret** (`$2y$10$EOA/...`, per-application, literal `timingSafeEqual` — NOT a per-grant secret; `OAuthClient.secret` is vestigial). Root cause of the prior 401→429: the satellite sent a non-matching secret → `invalid_client` → the callback guard's `catchError` relaunched authorize → loop → ThrottlerException.
- [x] 8.3 Complex-tier verification:
      - [x] Frontend gating slice (B+C + callback fix): judgment-day dual-opus, 2 rounds → **APPROVED**. Fix #1 mutation-tested (inverting prod logic fails the spec → not tautological).
      - [x] BFF core diff (auth.controller PKCE + `/token` exchange + verifier store): judgment-day dual-opus, 2 rounds → **APPROVED** (@Global removed, mapHubError clean 4xx, secret-leak guard fault-injection-validated, invalid_grant assertion tightened to BadRequestException).
- [x] 8.4 Done — implemented as **strategy gating** (B+C) rather than removal: `noLocalAuthGuard` blocks `/auth/*` in auth-code mode (redirect to hub launcher); `environment.authStrategy` single source of truth; sign-out strategy-aware (`/signed-out` terminal page). Deferred sub-follow-up: hub-session termination (RP-initiated logout).
