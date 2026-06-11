## 1. Port contract — `deprovision()` on the cross-BC write port

- [x] 1.1 Add `deprovision(applicationId: string, options: RepositoryOptions): Promise<void>` to the
  `IOAuthApplicationProvisioner` interface in
  `backend/src/@bridges/o-auth/application/ports/o-auth-application-provisioner.port.ts`, with a JSDoc
  block mirroring `provision()`'s (transaction threading via `options.transaction`, single-owner per
  BR-HUB-APP / HR-BRIDGES-001). No new token/bridge/module wiring (the adapter is already registered +
  exported zero-leak in `OAuthModule`). [generated-config edit — no TDD; contract only]

## 2. Adapter — implement `deprovision()` (TDD, hand-written logic)

- [x] 2.1 RED: write `deprovision` unit tests in
  `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.spec.ts`
  (extend the existing spec). Mock the four o-auth repositories as object literals
  (`OAuthSequelizeApplicationClientRepository`, `OAuthSequelizeAccessTokenRepository`,
  `OAuthSequelizeRefreshTokenRepository`, `OAuthSequelizeClientRepository`,
  `OAuthSequelizeApplicationRepository`) exposing `get` and `repository.destroy`. Assert: (a) resolves
  `clientIds` via pivot `get({ where: { applicationId } })`; (b) resolves `accessTokenIds` via access-
  token `get({ where: { clientId: { [Op.in]: clientIds } } })`; (c) hard-deletes refresh tokens with
  `repository.destroy({ where: { accessTokenId: { [Op.in]: accessTokenIds } }, force: true,
  transaction })` using the SAME transaction from `options`; (d) hard-deletes pivot, then client(s),
  then application, each with `force: true` + threaded transaction; (e) does NOT call any
  access-token delete; (f) no-ops cleanly when there are no clients and when there are clients but no
  access tokens. Each test must FAIL if its delete is removed. Runner:
  `pnpm --filter aurora-back test --filter o-auth-application-provisioner.adapter` (scope to the file).
- [x] 2.2 GREEN: implement `deprovision()` in
  `backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts`. Inject
  the four repositories (already provided by `...OAuthRepositories` in `OAuthModule`; intra-BC DI).
  Follow design D3/D4: resolve all id lists BEFORE any delete; delete order tokens → pivot → client(s)
  → application; use `repo.repository.destroy({ where, force: true, transaction })` mirroring
  `TokenRetentionService`. Use `@api/graphql` types / typed `where`; no `as unknown as` (HR-ACL-001).
- [x] 2.3 REFACTOR: extract the client/access-token/refresh-token resolution into small private
  helpers if it clarifies the cascade; keep tests green.

## 3. HUB delete handler — open the transaction, call deprovision (TDD, hand-edited generated file)

- [x] 3.1 RED: write/extend
  `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.spec.ts`. Provide
  `EventEmitter2` mock (decorator-fires-in-TestingModule), mock `Sequelize.transaction` to run the
  callback and capture commit/rollback, mock the port via the `OAUTH_APPLICATION_PROVISIONER` token,
  mock `HubFindAppByIdService` + `HubDeleteAppByIdService`. Assert: (a) success reads the app, calls
  `provisioner.deprovision(app.applicationId, { ...repoOptions, transaction })` then the delete
  service in ONE transaction; (b) a `deprovision` throw rejects and the delete service is NOT committed
  (rollback); (c) `NotFoundException` thrown BEFORE opening the transaction when the app is missing.
  Test the HANDLER directly, NOT the @Auth resolver/controller (Jest+@Auth ESM limitation). Runner:
  `pnpm --filter aurora-back test --filter hub-delete-app-by-id.handler`.
- [x] 3.2 GREEN: hand-edit `backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts`
  (generated file, editable per HR-CODEGEN-001 — mark a MANUALLY MAINTAINED block, mirror the create
  handler): inject `Sequelize` + `OAUTH_APPLICATION_PROVISIONER`; read the app first (NotFound before
  TX); `sequelize.transaction(async t => { await deprovision(app.applicationId, {...,transaction:t});
  await deleteByIdService.main(id, constraint, {...meta, repositoryOptions:{...,transaction:t}}); })`;
  return the app. Keep `@EmitEvent('hub.app.deleted')` + `@Format`.
- [x] 3.3 Adjust `hub-delete-app-by-id.service.ts` only if it must thread the transaction (verify it
  forwards `handlerMeta.repositoryOptions` into `deleteById` — it already does). Add `@rule`
  citation(s) to the new HUB rule IDs in JSDoc once `/business-rules:promote` assigns them (optional).
- [x] 3.4 Run `catalyst origin diff` on the edited generated handler/service; reconcile `.origin`.

## 4. Frontend — delete-confirmation warning copy

- [x] 4.1 Add warning copy to the existing delete confirmation dialog in
  `frontend/src/app/domains/admin/bounded-contexts/hub/app/features/app-list.component.ts` (the
  `HlmAlertDialog` already exists) stating that credentials and SSO are revoked immediately and
  irreversibly. Add the i18n key(s) in both es and en JSON (mirror the existing `DeleteConfirmation`
  key). [copy/i18n — Minor, no TDD]

## 5. E2E — real-DB atomic deprovisioning proof

- [x] 5.1 RED→GREEN: add `backend/test/hub-app-deprovisioning.e2e-spec.ts` mirroring
  `hub-app-provisioning.e2e-spec.ts` (bootstrap `AppModule`, pull `HubCreateAppHandler` +
  `HubDeleteAppByIdHandler` from DI, raw-SQL assertions, mock the jwks-rsa ESM adapter). Provision a
  HubApp, seed a refresh+access token for its client (raw SQL or via the issuance flow — see design
  Open Question), then delete via the handler and assert: (a) HubApp gone; (b) `OAuthApplication`,
  `OAuthClient`(s), pivot physically gone; (c) refresh tokens gone; (d) ACCESS tokens still present;
  (e) the freed `code` can be re-registered. Add a rollback case forcing a mid-teardown failure and
  assert NOTHING was deleted. Cleanup all rows in `afterAll`.
  NOTE: 5.1b implements a REAL mid-cascade rollback via spy on
  OAuthSequelizeApplicationRepository.repository.destroy (Step 7, the last delete) — all prior
  steps run inside the TX before the throw triggers PostgreSQL rollback. All rows asserted to
  survive: hub_app, o_auth_application, o_auth_client, pivot, refresh tokens.
  Access-token preservation + code reuse in 5.1a. Raw SQL seeding documented in spec.
  Round-1 review finding 1 fix: replaced the relabeled happy-path with a real DB rollback test.

## 6. Documentation — CONTEXT.md sync

- [x] 6.1 Update the "Soft delete" bullet in `cliter/hub/CONTEXT.md` (line ~235): deprovision-on-delete
  is now built atomically (no longer a separate manual step "antes del soft delete"); note the
  asymmetry and the freed-`code` consequence. [docs — Minor]

## 7. Security review (FRESH context, NOT the implementer — destructive auth surface)

- [x] 7.1 Run `/security-review` over the change's diff in fresh context. Focus: refresh-token deletion
  is strictly scoped by `applicationId` (no cross-app contamination), access tokens are NOT deleted,
  the hard-delete `where` clauses cannot be widened by malformed input, the transaction truly rolls
  back on partial failure, and no o-auth internals leak outside the zero-leak adapter. Fix confirmed
  findings BEFORE the verification gate.
  **Result: SECURE. MEDIUM severity finding (shared-client blast-radius guard) was implemented and
  verified: `filterOwnedClients()` in the adapter excludes clients referenced by other applications
  from deletion and token collection; their tokens are untouched. All other checks passed.**

## 8. Verification gate (FRESH context, NOT the implementer)

- [x] 8.1 Run `judgment-day` (blind dual review → fix → re-judge) over the full diff. The destructive
  cross-BC cascade + token revocation + rule derogation justify dual scrutiny over a single
  `/code-review` pass. The review MUST judge TEST QUALITY: each new test must FAIL if its target
  delete/rollback logic is broken (no tautological assertions). Fix confirmed findings and re-judge
  until clean.
  **Result: Round 1 — 5 confirmed findings fixed, including replacement of relabeled happy-path
  with a REAL mid-cascade DB rollback test (spy on `OAuthSequelizeApplicationRepository.repository.destroy`
  at Step 7 inside the transaction). Round 2 — both judges returned CLEAR → APPROVED.**

## 9. Archive and crystallize rules

- [x] 9.1 Commit (conventional commit) → run `/opsx:archive` for `add-hub-app-deprovisioning`.
  **Commit: 7b44725**
- [x] 9.2 Run `/business-rules:promote` to crystallize the declared rule changes: DEROGATE
  BR-HUB-APP-002 (provisioning-only single-owner) and create the 3 new HUB rules (two-directional
  single ownership; atomic deprovision + refresh revocation; deliberate delete asymmetry + freed code +
  dangling applicationId). Fill the scaffolded bodies (statement + exhaustive cases) and set state to
  `active`; then `pnpm br:generate && pnpm br:validate`.
  **Result: BR-HUB-APP-002 derogated → BR-HUB-APP-006 (bidireccional single owner), BR-HUB-APP-007
  (atomic deprovisioning + refresh revocation), BR-HUB-APP-008 (deliberate delete asymmetry) all
  active. `pnpm br:generate && pnpm br:validate` passed.**
