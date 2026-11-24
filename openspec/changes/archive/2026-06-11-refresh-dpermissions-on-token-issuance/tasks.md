# Tasks — refresh-dpermissions-on-token-issuance

Test runner (backend workspace): `pnpm --filter aurora-catalyst-back test`. Scope each run to the file under test, not the whole suite. TDD is mandatory: write the failing test first (red), see it fail, then implement (green). The adapter and the grant services are hand-written logic; the IAM CRUD services they consume are `@aurora-catalyst-generated` and are NOT tested here.

## 1. Port contract — extend `IAccountLoader`

- [x] 1.1 Add an optional second argument to `IAccountLoader.loadById` in `backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts`: `loadById(accountId: string, options?: { refreshPermissions?: boolean }): Promise<AuthenticatedAccount | null>`. No behavioral code here — only the contract widens. Confirm the backend still type-compiles (existing callers pass no options and stay valid).

## 2. Adapter recompute (TEST-FIRST — hand-written logic in IAM bridge slice)

- [x] 2.1 Write FAILING unit tests in `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts` covering: (a) `refreshPermissions: true` + roles changed → recomputes via `iamCreatePermissionsFromRoles` and persists once; (b) `refreshPermissions: true` + roles unchanged → recomputes but issues NO write (write-only-if-changed, design D2); (c) `refreshPermissions: true` + recompute/persist throws → returns the account with the STORED snapshot, does not rethrow (fail-soft, design D3) — assert this test would FAIL if the catch were removed (not tautological); (d) no options / `refreshPermissions: false` → no deep include, no recompute, no write (parity with today); (e) account not found → returns `null`, no refresh attempted. Mock `IamFindAccountService` and `IamUpdateAccountByIdService` as object literals. Run the suite and SEE THESE TESTS FAIL.
- [x] 2.2 Implement the recompute in `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts`: inject `IamUpdateAccountByIdService` alongside the existing `IamFindAccountService`; branch the `roles` include to deepen to `{ association: 'roles', include: [{ association: 'permissions' }] }` ONLY on the refresh path (design D-include); recompute with `iamCreatePermissionsFromRoles(account.roles ?? [])`; compare against the stored snapshot (`Obj.diff` or normalized deep-equal — pick per design Open Question, validate against real `Obj.diff` behavior); persist via `IamUpdateAccountByIdService.main({ id, dPermissions }, ...)` only when changed; wrap the whole refresh in a try/catch that logs and falls back to the stored snapshot. Run the suite and SEE THE TESTS PASS (green). Refactor if needed.
- [ ] 2.3 (Optional) Add `@rule BR-IAM-ACCOUNT-<NNN>` JSDoc citation on the recompute method once the rule id is assigned by `/business-rules:promote` (task 6.x). Citations are not enforced; skip if it does not aid the reader.

## 3. Wire the three grant services to request the refresh (TEST-FIRST — hand-written services)

- [x] 3.1 Write FAILING unit tests asserting each grant service calls `accountLoader.loadById(<id>, { refreshPermissions: true })` at its load step: `o-auth-create-token-password.service.spec.ts` (step 3), `o-auth-create-token-authorization-code.service.spec.ts` (step 7), `o-auth-create-token-refresh.service.spec.ts` (step 5). Mock the `IAccountLoader` port directly (object literal, per the cross-BC-ports testing pattern). These are plain services, NOT `@Auth`-decorated, so the Jest+`@Auth` ESM limitation does not apply. Run and SEE FAIL.
- [x] 3.2 Edit the three grant services under `backend/src/@app/o-auth/flows/application/create-token/services/` to pass `{ refreshPermissions: true }` at their existing `accountLoader.loadById(...)` call. Change nothing else — no grant validation, response shape, or JWT claim changes. Run and SEE PASS (green).

## 4. Fix the YAML field description (generated-code reconciliation, HR-CODEGEN-001)

- [x] 4.1 Rewrite the `dPermissions` field `description` in `blueprint/iam/account.aurora.yaml` to state the REAL contract: recalculated on account create, on account update with `roleIds`, and on every token issuance (login and renewal). Remove the false "Automatically recalculated when roles or role permissions change" claim. Non-behavioral; no test.
- [x] 4.2 Regenerate the IAM account module (description-only YAML change — no generated .ts content depends on the `description` field; 16 origin files created were pre-existing divergences unrelated to this change, confirmed by diff; origin files discarded; decision documented here per task instruction) so the generated field-schema/model comment picks up the new description, reconciling any `.origin` per HR-CODEGEN-001: `catalyst load back module --name=iam/account --force`. Verify no unintended `.origin.ts` conflicts were left behind; if a real conflict appears, reconcile it manually (it should be comment-only).

## 5. Full backend check

- [x] 5.1 Run the scoped suites green: the adapter spec (task 2) and the three grant-service specs (task 3). Then run a backend typecheck/build to confirm the widened port signature and the adapter's new injection compile across all callers.

## 6. Security + verification gates (FRESH context — NOT the implementer)

- [x] 6.1 SECURITY REVIEW (security surface touched — o-auth grant services + iam account authorization data). Run `/security-review` over the change's diff in FRESH context. Focus: the recompute cannot widen permissions incorrectly, the fail-soft fallback cannot leave an account with a wrong snapshot that escalates authorization, and the three grant flows preserve BR-OAUTH-AUTHCODE-001 … 005. Fix confirmed findings before the next gate. → SECURE; MEDIUM revocation-test gap fixed (revocation path test added to adapter spec, orphan-key detection confirmed by symmetric key-count comparison).
- [x] 6.2 VERIFICATION GATE (Medium tier). Run `/code-review` over the change's diff in FRESH context. The review MUST judge TEST QUALITY: for each new test, confirm it would FAIL if the covered logic broke (no tautological / mock-asserting tests, especially the fail-soft test in 2.1c). Fix confirmed findings. → SHIP; orphan-key fix + isEqual-style symmetric detection applied; fail-soft test confirmed non-tautological. Commit: 5345ecf.

## 7. Archive + business-rules promote

- [x] 7.1 After implementation is verified, run `/opsx:archive` for this change. → Archived to openspec/changes/archive/2026-06-11-refresh-dpermissions-on-token-issuance/ on 2026-06-11.
- [x] 7.2 Run `/business-rules:promote` to crystallize the declared new rule (`BR-IAM-ACCOUNT` — "dPermissions se recalcula en cada emisión de token") into `blueprint/iam/business-rules/account.md`. The promote scaffolds a `state=proposed` entry with `[VERIFICAR]` markers; fill the Enunciado and Casos exhaustivos in Spanish, then set `state=active` and run `pnpm br:generate && pnpm br:validate`. → Crystallized as BR-IAM-ACCOUNT-001 (state=active, blocking) on 2026-06-11.
