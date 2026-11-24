Runners used below (measured forms; see design D13):

- Backend unit, scoped: `npx vitest run <path>` from `backend/` (the task's declared command is
  `pnpm --filter aurora-back test src/@app/o-auth/`; `pnpm --filter aurora-back test -- <path>` does NOT scope).
- Backend e2e: `npx vitest run --config ./vitest.config.e2e.ts <spec> --maxWorkers=4` from `backend/`, launched by
  the main session (shared database).
- Frontend, scoped: `npx ng test --include='<glob>/*.spec.ts' --watch=false` from `frontend/` (one glob per run).
- Every task group that writes hand-written logic is test-first: the failing test task comes before its
  implementation task. Generated files (`@aurora-catalyst-generated`) are not unit-tested over their output.

## 1. Schema first (YAML → generate → reconcile → migrations)

- [x] 1.1 Edit `blueprint/iam/user.aurora.yaml` per design D3 (secret → `encrypted` + `readOnly`, flag → `readOnly`, six new `readOnly` properties with WHY descriptions, `rowId`/timestamps order kept); verify `catalyst generate back module --name=iam/user --force` loads the file without error
- [x] 1.2 Add the six `additionalApis` of design D10 to `blueprint/iam/account.aurora.yaml`; verify the file loads
- [x] 1.3 Run `pnpm cli:build`, then `catalyst generate back module --name=iam/user --force`, `... --name=iam/account --force` and the two `generate front module` runs; reconcile every `.origin` ONE file at a time with `catalyst origin diff/accept/reject <path>` (relevance first, then authorship); verify `catalyst origin list` is empty
- [x] 1.4 Verify the generated surfaces: `iam-user.field-schema.ts` declares `encrypted` + `readOnly` for the secret, the create/update DTOs and GraphQL inputs no longer declare `isTwoFactorAuthenticationEnabled`/`twoFactorAuthenticationSecret`, and `iam-drizzle-user.schema.ts` has a `text` secret column and the new columns
- [x] 1.5 `pnpm db:generate --name iam-user-two-factor-totp` (zero hints expected); review `migration.sql` (type change to `text`, six new columns, nothing dropped)
- [x] 1.6 `pnpm db:generate --name reset-iam-user-two-factor-state --custom` and fill it with the D12 reset (`is_two_factor_authentication_enabled = false`, secret `NULL`, all rows); verify `pnpm db:migrate` applies both and `pnpm db:check` reports no drift
- [x] 1.7 Update the guards that assert the old shape: `iam-user.field-schema.spec.ts` (`encrypted` + `readOnly`), `@config/drizzle/aurora-field-schemas.spec.ts` if it pins the type, and `test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts` (ciphertext at rest instead of verbatim); verify with the scoped runs
- [x] 1.8 Remove the 2FA keys from the three writers (`@api/iam/iam-bootstrap.seeder.ts:252-253`, `iam-create-account.handler.ts:234-235`, `business-partner-portal-iam-provisioning.service.ts:592`) and their specs/e2e fixtures (`iam-create-account.handler.spec.ts`, `oauth-bootstrap-seeder-idempotency.e2e-spec.ts`); verify `pnpm --filter aurora-back exec tsc --noEmit` passes and the scoped specs are green

## 2. TOTP engine (IAM, `node:crypto`)

- [x] 2.1 RED: write `@app/iam/shared/functions/iam-totp.function.spec.ts` — base32 RFC 4648 vectors and round trip, RFC 4226 HOTP vectors, RFC 6238 SHA-1 vectors (6-digit truncation, e.g. T=59 → `287082`), ±1 step acceptance, ±2 rejection, 20-byte secret generation, `otpauth://` URI encoding (issuer, label, params); verify it fails for the missing module
- [x] 2.2 GREEN: implement `iam-totp.function.ts` (design D1) and export it from the IAM shared barrel; verify `npx vitest run src/@app/iam/shared/functions/iam-totp.function.spec.ts` passes
- [x] 2.3 RED → GREEN: recovery-code helpers (generation of ten 16-char base32 codes, display grouping, normalization, SHA-256 digest) and challenge helpers (split token `<userId>.<verifier>`, digest, timing-safe compare) with their specs first; verify the scoped runs pass

## 3. Serialized second-factor state (IAM repository + decision function)

- [x] 3.1 RED: write `iam-two-factor-decision.function.spec.ts` covering the D5 case table — challenge unknown/expired/mismatch/inactive account, locked (no count), wrong code counts, Nth failure locks and resets the counter, expired lock behaves as unlocked, TOTP step ≤ last used rejected, accepted step stored, recovery digest removed once, success resets counters and clears the challenge, per-operation patches (activate, disable, regenerate, enrollment confirmation); verify it fails
- [x] 3.2 GREEN: implement the pure decision function; verify the spec passes
- [x] 3.3 RED: extend `iam-drizzle-user.repository.spec.ts` for the new hand-written methods — the transactional `SELECT … FOR UPDATE` by id + patch write, `storeTwoFactorChallenge` (digest + database-clock expiry, overwrite), `storePendingTwoFactorSecret` (ciphertext), `resetTwoFactor`; verify it fails
- [x] 3.4 GREEN: implement the repository methods (design D5, "Manually maintained" doc comments, no predicate on a masked column); verify the repository spec passes
- [x] 3.5 RED → GREEN: an IAM application service (`@app/iam/user/application/two-factor/`) that wraps capability switch, policy read (`TOOLS_KEY_VALUE_CONFIG`), env limits, `Crypt` encrypt/decrypt and the repository transaction, with its spec first (switch off, policy null → false, decryption of the stored secret, lockout env defaults 5/900); verify the scoped run passes

## 4. Self-service and administrator operations (IAM `additionalApis`)

- [x] 4.1 RED: handler specs for `me-two-factor`, `enroll-two-factor-me`, `activate-two-factor-me`, `disable-two-factor-me`, `regenerate-two-factor-recovery-codes-me` — target from `@CurrentAccount()` only (payload id ignored), SERVICE account refused, every error with its `translation` (`twoFactorUnavailable`, `twoFactorAlreadyEnabled`, `twoFactorNotEnrolled`, `twoFactorNotEnabled`, `twoFactorRequired`, `invalidTwoFactorCode`, `twoFactorLocked`), regeneration refusing a recovery code, no revocation port called; verify they fail
- [x] 4.2 GREEN: refine the five scaffolded handlers/resolvers/controllers (`@Auth()` without permission, GraphQL + REST, hand-written GraphQL types for the status and codes results); verify the handler specs pass
- [x] 4.3 RED → GREEN: `reset-two-factor` — spec first (permission `iam.account.resetTwoFactor`, managed accounts allowed, SERVICE refused, every 2FA column cleared, no revocation), then the refined scaffold with `@Auth('iam.account.resetTwoFactor')`; verify the scoped run passes
- [x] 4.4 Add the permission `iam.account.resetTwoFactor` to `@app/iam/iam.seed.ts` with `roleIds: []`; verify the IAM bootstrap/collector specs stay green
- [x] 4.5 RED → GREEN: `@api/iam/iam.seeder.ts` seeding `iam.twoFactor.required` (BOOLEAN, `false`, fixed UUID, `conflictUpdateFields` without `value`) from `keyValues` in `iam.seed.ts`, registered in `iam.module.ts`; spec first (asserts the seeder call and the excluded `value`); verify the scoped run passes
- [x] 4.6 Add the seven `iam.error.*` texts to `backend/src/i18n/{en,es}/iam.json`; verify `iam.json` parses and the handler specs resolve the keys

## 5. Cross-BC port `OAUTH_SECOND_FACTOR` (HR-BRIDGES-002, HR-BARRELS-002)

- [x] 5.1 Create the consumer port in `@bridges/o-auth/second-factor/ports/` (port + token + barrels exporting contracts only, design D6)
- [x] 5.2 RED: `iam-second-factor.adapter.spec.ts` — `begin` matrix (switch off → `none`; 2FA active → `totp` + challenge; no 2FA + policy on + USER → `enroll`; policy on + capability off → `none`), `verify` outcomes (accepted with account id, invalid-code, locked, invalid-challenge), `startEnrollment` refusing a `totp` challenge, `confirmEnrollment` returning ten codes; verify it fails
- [x] 5.3 GREEN: implement `@bridges/iam/user/adapters/iam-second-factor.adapter.ts`, export it from the adapters barrel, add `@bridges/providers/o-auth-second-factor.bridge.ts`, register and export the token in `BridgesModule`; verify the adapter spec passes and `pnpm back:lint` reports no boundary violation

## 6. o-auth sign-in in two steps (HR-FLOWS-001)

- [x] 6.1 RED: extend `o-auth-sign-in.handler.spec.ts` — `begin` → `none` keeps calling the convergence point once; `totp`/`enroll` returns `{ step, challenge }` and never calls it; verifier `null` still `invalid_grant` with no `begin` call; verify it fails
- [x] 6.2 GREEN: update `OAuthSignInHandler` and `OAuthSignInResult` (discriminated union); verify the handler spec passes
- [x] 6.3 RED → GREEN: `oAuthAssertAllowedOrigin` helper beside `oAuthIsAllowedOrigin`, spec first; then refactor `o-auth-sign-in.controller.ts` to it; verify `o-auth-sign-in.controller.spec.ts` (204 path unchanged, new 200 JSON path with `no-store` and no cookie) passes
- [x] 6.4 RED: specs for `OAuthSignInTwoFactorHandler`, `OAuthStartTwoFactorEnrollmentHandler`, `OAuthConfirmTwoFactorEnrollmentHandler` (convergence called exactly once on acceptance, never otherwise; outcome → error mapping; `invalid_request` on malformed bodies) and for their three controllers (Origin first, throttle metadata, 204/200 + cookie only on success); verify they fail
- [x] 6.5 GREEN: implement the three handlers under `@app/o-auth/flows/application/sign-in/` and the three controllers, add them to the flows barrel arrays; verify `pnpm --filter aurora-back test src/@app/o-auth/` and `npx vitest run src/@api/o-auth/flows/` pass
- [x] 6.6 Update the doc comments of `OAuthCompleteSignInService` and `OAuthSignInHandler` to the two-factor reality (present state only); verify no other caller of `createSession` exists (`rg "createSession\(" backend/src`)

## 7. Backend end-to-end proof (main session, shared database)

- [x] 7.1 RED → GREEN: `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts` — password-only user unchanged (204), 2FA user 200 + challenge + no cookie, valid code 204 + session row, wrong code then right code, replayed code rejected, two concurrent submissions of one code → exactly one session, lockout after 5 and unlock after expiry, recovery code works once, expired/consumed challenge, deactivated account mid-challenge, forced enrollment end to end, capability off ignores everything, foreign Origin 403 on the three new endpoints
- [x] 7.2 RED → GREEN: `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts` — secret stored as ciphertext and masked on every read (including `account.user{}`), `where` on the secret refused 403, enrollment/activation/regeneration/deactivation (policy on refuses deactivation), status counts, generic update input rejects the flag (GraphQL) and the secret (REST 400), admin reset with and without `iam.account.resetTwoFactor`, live session kept after reset

## 8. Frontend authentication port and shared enrollment component (HR-PORTS-001)

- [x] 8.1 RED: specs for `authentication-aurora-adapter.service` — `signIn` resolves `signed-in` on 204 and `second-factor` with step and challenge on 200; `verifySecondFactor`, `startTwoFactorEnrollment`, `confirmTwoFactorEnrollment` post to the three endpoints `withCredentials`; nothing touches `TokenStore`; verify they fail
- [x] 8.2 GREEN: extend `AuthenticationService`, `authentication.types.ts`, the aurora adapter and the disabled adapter (design D11); verify the scoped run passes and `npx ng build` compiles
- [x] 8.3 Add the `qrcode` dependency (and its types) to `frontend/package.json` and install; verify `pnpm install` honours the workspace release-age policy and the lockfile change is limited to it
- [x] 8.4 RED: `two-factor-enrollment.component.spec.ts` — renders the QR `<img>` from the URI with an accessible alternative and the secret as text, emits `codeSubmitted` only for six digits, shows the recovery codes with a copy action and emits `done`, renders the `error` input; verify it fails
- [x] 8.5 GREEN: implement the component in `@aurora/modules/authentication/components/two-factor-enrollment/`, export it from the module barrel, add `auth.twoFactor.*` keys to `frontend/public/i18n/auth/{en,es}.json`; verify the scoped run passes

## 9. Login form steps

- [x] 9.1 RED: extend `login-form.spec.ts` — 204 navigates to `continue`; 200 `totp` shows the code step; valid code navigates; `invalid_code` stays with `InvalidCode`; `two_factor_locked` shows `TwoFactorLocked`; `invalid_challenge` returns to credentials with the password cleared and `ChallengeExpired`; recovery-code toggle sends `recoveryCode`; `enroll` loads the enrollment, confirmation shows codes and navigates only after "done"; challenge never written to storage; no global toast; verify it fails
- [x] 9.2 GREEN: implement the step machine in `login-form.ts` and add the `auth.signIn.errors.*` and step texts in both locales; verify the scoped run passes

## 10. Profile 2FA section

- [x] 10.1 Add the GraphQL documents for the status query and the four self-service mutations to the IAM account data-access; verify `npx ng build` compiles
- [x] 10.2 RED: specs for the two-factor block — hidden when unavailable, activate flow (enroll → code → codes shown once → active with ten codes), regenerate with a TOTP code, deactivate offered only when the policy is off, translated `iam.error.*` shown, no sign-out triggered; verify they fail
- [x] 10.3 GREEN: implement the block in `account-profile-security.component.ts` (and the dialog wiring), reusing the shared enrollment component; add the `iam.profile.*` texts and the seven `iam.error.*` keys to `frontend/public/i18n/iam/{en,es}.json`; verify the scoped run passes

## 11. Account form

- [x] 11.1 RED: extend `account-form.component.spec.ts` — the emitted `user` never carries `isTwoFactorAuthenticationEnabled`; the "Reset 2FA" action is rendered only with `iam.account.resetTwoFactor`, enabled only when 2FA is active, opens a confirmation, cancel sends nothing, confirm calls the reset mutation and shows 2FA inactive; verify it fails
- [x] 11.2 GREEN: drop the flag from the form model and payload, add the reset mutation document and the permission-gated action with its confirmation dialog and texts; verify the scoped run passes and the account detail still reads the flag

## 12. Contracts, documentation and wiring checks

- [x] 12.1 Add the seven new keys to `SELF_SERVICE_ERROR_KEYS` in `scripts/contracts/iam-self-service-i18n.test.ts`; verify `pnpm test:contracts` passes
- [x] 12.2 Update `blueprint/iam/CONTEXT.md` (Authentication flow, 2FA state on the user, the reset permission) and `blueprint/o-auth/CONTEXT.md` (two-step sign-in, the second-factor port) in present tense; verify no "before/after" narrative remains
- [x] 12.3 Document `IAM_TWO_FACTOR_ENABLED`, `IAM_TWO_FACTOR_MAX_ATTEMPTS`, `IAM_TWO_FACTOR_LOCK_SECONDS`, `IAM_TWO_FACTOR_ISSUER` wherever the backend env reference lists the `OAUTH_LOGIN_*` variables, including the key-rotation note for the encrypted secret; verify by grep
- [ ] 12.4 (Optional) Cite `@rule` identifiers in JSDoc only after `/business-rules:promote` assigns them (task 15.2); verify with `pnpm br:validate:citations`
- [x] 12.5 Run the DoD checks on the diff: scoped backend and frontend suites, `pnpm --filter aurora-back test src/@app/o-auth/`, Prettier on the touched workspaces, `pnpm hr:lint-barrels`, `pnpm back:lint`, `npx ng build`; verify all exit 0

## 13. Spec conformity (fresh context, read-only verifier)

- [x] 13.1 A fresh-context, READ-ONLY verifier (not the implementer) walks every requirement and scenario of the five delta specs (`iam-two-factor-authentication`, `oauth-hub-session`, `frontend-local-provider-login`, `frontend-account-profile`, `iam-account-form`) and classifies each as implemented / partial / missing with file:line and the covering test; any partial or missing item goes back to implementation before task 14.1

## 14. Quality gates (fresh context, not the implementer)

- [x] 14.1 `/security-review` over the change's diff (authentication, crypto, new public endpoints, env); fix every confirmed finding and re-run the affected scoped suites
- [x] 14.2 `judgment-day` (Complex: two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge); each new test is checked with "would it fail if the logic it covers broke?"
- [x] 14.3 `/code-review high` ONLY if hand-written changes landed under `packages/` (the packager mirror under `packages/cli/src/templates/` is generated output and does not count); otherwise record "not applicable" with the `git diff --stat -- packages/` evidence — not applicable: `git diff --stat 750614072..HEAD -- packages/` is empty
- [x] 14.4 Tick every T-220 acceptance criterion with evidence (file:line + passing test) BEFORE opening the PR: #1 → spec "The owner enrols and activates 2FA from the profile" + 10.3; #2 → oauth-hub-session "A second factor completes the sign-in of a 2FA user" + 7.1; #3 → login "The login asks for the second factor" + 9.2; #4 → "The TOTP secret is encrypted at rest and never leaves the API after enrollment" + 7.2; #5 → oauth-hub-session "Credentials sign-in creates a hub session without issuing tokens" (204 path) + 7.1; #6 → 8.5, 9.2, 10.3; #7 → "One backend variable switches the whole capability" + 7.1/7.2/10.2; #8 → secret encryption + "A code is accepted at most once" + 7.1/7.2; #9 → "Repeated wrong codes lock the second-factor step temporarily" + 7.1; #10 → "Recovery codes are one-shot and stored hashed" + 7.1/7.2

## 15. Archive, rules and mirror (in this order)

- [x] 15.1 `/opsx:archive add-iam-two-factor-totp` once every gate of groups 13-14 is green; verify the five specs synced under `openspec/specs/` with requirement/scenario parity
- [x] 15.2 `/business-rules:promote <archive-folder>` (dry-run first, check the titles are not truncated), write the bodies of the new rules (Spanish prose, English ids), add the back-links of the `extiende` rules by hand (BR-OAUTH-HUBSESSION-007, BR-IAM-ACCOUNT-009), then `pnpm br:generate && pnpm br:validate` with zero `proposed` rules left
- [x] 15.3 Assign `iam.account.resetTwoFactor` to the intended role in the IAM panel (manual, human) and verify `pnpm exec tsx scripts/iam/permissions-without-role.ts` from `backend/` no longer lists it
- [x] 15.4 Regenerate the packager mirror LAST: `node scripts/packager/publish.mjs`, then `pnpm test:packager`; verify `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo` shows only the expected mirror changes, then push
