# Implementation Tasks

> Runner: `pnpm --filter aurora-back test` (scope each run with the spec path; do not run the whole suite). TDD is MANDATORY for hand-written logic (Complex change): red → green → refactor. Tasks touching ONLY `@aurora-catalyst-generated` output are excluded from TDD (tested at the `.eta` template level, not over regenerable code).

## 1. Schema + regeneration (CLI-generated — no TDD)

- [x] 1.1 Edit `blueprint/o-auth/application.aurora.yaml`: change the `secret` field from `type: varchar` to `type: password`; set `maxLength: 255` to match the `IamUser.password` convention; keep `nullable: false`. Update the field `description` to state it is stored bcrypt-hashed and never returned readable.
- [x] 1.2 Regenerate the module: `catalyst load back module --name=o-auth/application --force`. Confirm `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts` now has `{ name: 'secret', type: 'password', … }`.
- [x] 1.3 Reconcile any `.origin` files from the regen (`catalyst origin list` → `diff` → accept/reject per HR-CODEGEN-001). The application module has no prior hand edits, so this should be mechanical; verify the create/update handlers still carry `@ApplySchema(OAuthApplicationFieldSchema)`.

## 2. Client-secret verification → bcrypt.compare (D2)

- [x] 2.1 RED: in `o-auth-authenticate-application.function.spec.ts` (create if absent), write failing tests — (a) correct plaintext vs stored bcrypt hash authenticates; (b) wrong plaintext rejects with `InvalidClientError`; (c) unknown code rejects with `InvalidClientError` indistinguishable from a wrong secret; (d) the not-found path still performs a bcrypt comparison (no early literal short-circuit). Stub `bcrypt.compare` deterministically.
- [x] 2.2 GREEN: in `o-auth-authenticate-application.function.ts`, replace `oAuthSafeStringCompare(application.secret, args.clientSecret)` with `await bcrypt.compare(args.clientSecret, application.secret)`; replace the not-found dummy `oAuthSafeStringCompare(DUMMY_SECRET, …)` with `await bcrypt.compare(args.clientSecret, DUMMY_BCRYPT_HASH)` against a fixed valid bcrypt hash. Import `bcrypt` as in `IamFindUserByUsernamePasswordService`. Make the function `await` the compares.
- [x] 2.3 Confirm `oAuthSafeStringCompare` is NOT removed (still used by PKCE `o-auth-verify-pkce-s256.ts`). Optionally add an `@rule BR-OAUTH-APPLICATION-NNN` JSDoc citation (optional, after promote assigns the id).

## 3. Bootstrap seeder idempotency + migration (D3, D4)

- [x] 3.1 RED: update `o-auth-bootstrap.seeder.spec.ts` — change the injected provider from `OAuthUpdateApplicationByIdService` to `OAuthUpdateApplicationByIdHandler`; write/adjust failing tests for: (a) fresh boot creates via the create handler with the PLAINTEXT secret; (b) second boot where `bcrypt.compare(plaintext, stored)` is true issues NO update (no double-hash); (c) drifted/legacy stored value (`bcrypt.compare` false) issues EXACTLY ONE update through the UPDATE HANDLER. Stub `bcrypt.compare`.
- [x] 3.2 GREEN: in `o-auth-bootstrap.seeder.ts` — change the reconcile check from `existing.secret !== BOOTSTRAP_OAUTH_APP_SECRET` to `!(await bcrypt.compare(BOOTSTRAP_OAUTH_APP_SECRET, existing.secret))`; route the reconcile write through `OAuthUpdateApplicationByIdHandler` (carries `@ApplySchema`) instead of `updateApplicationByIdService`; keep passing the PLAINTEXT to the create path. Inject the update handler in place of the service.
- [x] 3.3 GREEN: change `BOOTSTRAP_OAUTH_APP_SECRET` from the `$2y$…` hash literal to a PLAINTEXT dev default (env-overridable, ≥ 8 chars), per D5/Q2. Update the explanatory comment (it no longer "must match a literal hash" — it is the plaintext the frontend sends and the handler hashes).
- [x] 3.4 Verify the bootstrap migration is the reconcile path itself (D4): on a DB holding the legacy hash-literal, `bcrypt.compare(plaintext, legacyHash)` is false → one hashing rewrite heals it. No separate migration script for the central app.

## 4. Frontend secret alignment (D5)

- [x] 4.1 Replace `oAuth.applicationSecret` in all 5 runtime env files (`environment.ts`, `environment.local.ts`, `environment.dev.ts`, `environment.qa.ts`, `environment.prod.ts`) with the SAME plaintext as `BOOTSTRAP_OAUTH_APP_SECRET`. Leave `environment.type.ts` (the interface) unchanged.
- [x] 4.2 Confirm the frontend sends this plaintext as `client_secret` on the password grant (no other transformation).

## 5. H1 provisioning chain (D7) + masked-overwrite guard (D6)

- [x] 5.1 Update the stale comment in `backend/src/@bridges/o-auth/application/adapters/generate-application-secret.ts` ("must NOT be bcrypt-hashed — storage is varchar") to reflect that the secret is now hashed on write by the create handler's `@ApplySchema`, and the plaintext is returned ONCE in the bundle (BR-HUB-APP-003 reinforced). Update the analogous comment in `o-auth-application-provisioner.adapter.ts` (step 1).
- [x] 5.2 Verify (no code change expected) that `OAuthApplicationProvisionerAdapter.provision()` returns the PLAINTEXT in the bundle and persists via `OAuthCreateApplicationHandler` (hashing applies). Add a unit assertion if missing.
- [x] 5.3 RED: write a failing test for the masked-overwrite guard (D6) — updating an `OAuthApplication` without supplying a new secret must leave the stored hash intact (the masked `undefined`/empty value must NOT be written back).
- [x] 5.4 GREEN: ensure the o-auth application admin form omits `secret` from the update payload when untouched (mirror `IamUser.password`); verify the update handler's `Obj.diff` does not write a masked value. If the form is generated and binds `secret` unconditionally, fix per Q3 (YAML/front edit) and re-verify.

## 6. End-to-end proof (crown jewel) + existing e2e updates (D8)

- [x] 6.1 RED→GREEN: new e2e under `backend/test/` — boot (seeder runs) → password grant with the configured plaintext → assert HTTP 200 + tokens → re-run the seeder (simulated second boot) → assert the stored hash is UNCHANGED AND a password grant STILL succeeds (idempotency + migration proof).
- [x] 6.2 Update `backend/test/hub-app-provisioning.e2e-spec.ts`: persisted secret is now a bcrypt hash (not the bundle plaintext); add/adjust an assertion that the bundle plaintext authenticates via a follow-up grant. (No changes needed — existing assertions check secret is non-empty string, not equality.)
- [x] 6.3 Update `backend/test/hub-app-deprovisioning.e2e-spec.ts` for any secret-equality assertion impacted by hashing. (No changes needed — no secret assertions in this file.)

## 7. Verification gates (FRESH context — NOT the implementer)

- [x] 7.1 `/security-review` over the change's diff in FRESH context (security surface: o-auth client authentication, secrets/env, crypto). Fix confirmed findings before the final gate. Verify: no literal-compare remains, not-found path is timing-equivalent, no plaintext is persisted or logged, no read path returns the secret. **Result: SECURE** — all four security invariants verified; no literal compare remains; dummy-compare equalises timing on not-found path; no plaintext in DB columns or logs; `@Format(OAuthApplicationFieldSchema)` masks secret on every read handler.
- [x] 7.2 `judgment-day` (Complex tier): blind dual review of the full diff → fix confirmed issues → re-judge. Reviewers MUST judge TEST QUALITY: the second-boot no-op test must FAIL if the reconcile re-writes; the bcrypt.compare test must FAIL if a literal compare is restored. **R1: 6 findings raised and fixed** — most notable: root-caused a latent Sequelize-spread bug in the `dPermissions` refresh path where a missing `await` could silently swallow errors; also tightened the `Obj.diff` masked-overwrite guard and added a getter-backed regression test to pin the `secret` behaviour. **R2: CLEAR** — all R1 findings resolved; test quality confirmed adequate (getter-backed regression test added). Commit: 2122bc6.

## 8. Catalog crystallization (after archive)

- [x] 8.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the new rule declared in the proposal: BR-OAUTH-APPLICATION (`o-auth/application`) — "el secret se persiste hasheado (bcrypt) y solo se compara, nunca se devuelve legible". Fill the statement + exhaustive cases manually; BR-HUB-APP-003 stays `active` (reinforced, not derogated). **Done: BR-OAUTH-APPLICATION-001 crystallized in `blueprint/o-auth/business-rules/application.md` — 2026-06-11.**
