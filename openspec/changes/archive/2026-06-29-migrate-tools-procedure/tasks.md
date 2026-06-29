<!--
TDD IS ACTIVE for this change (Complex tier). Follow superpowers:test-driven-development
(red → green → refactor): write the FAILING test first, see it fail, THEN the implementation.
TDD applies to ALL hand-written code. Files carrying the `@aurora-catalyst-generated` header
are TDD-EXEMPT (the next `catalyst generate` overwrites them; if the logic belongs in the
generator, switch to framework mode and test the .eta template instead).
Test runners (scope them, do NOT run the whole suite):
  backend:  pnpm --filter aurora-back test -- <file under test>
  frontend: pnpm --filter aurora-front test -- <file under test>
Gates (fresh context, before commit/PR):
  - /security-review — REQUIRED: this change executes SQL/DDL (high security surface).
  - judgment-day — Complex-tier dual review.
-->

## 0. Schema polish

- [x] 0.1 Edit `cliter/tools/procedure.aurora.yaml`: change `version` from `varchar(16)`/semver to a per-procedure correlative integer (type + description: "Per-procedure correlative revision number, not semver; highest version is the desired state"). Drop `maxLength`. (catalyst-schema)
- [x] 0.2 Confirm `front.detailMode: view` is set on the module config (read-only detail). Add it if absent.
- [x] 0.3 Sanity-check the rest of the schema against the legacy (only `timestamp`→`dateTime` should differ, like key-value); leave the four `additionalApis` and `excludedOperations` as declared.

## 1. CLI generate backend (TDD-EXEMPT — generated artifacts)

- [x] 1.1 Run `catalyst generate back module --name=tools/procedure` to scaffold `@api/tools/procedure` (controllers/resolvers/dto/graphql) + `@app/tools/procedure` (application handlers+services, domain field-schema, infrastructure/sequelize) and the 4 `additionalApis` stubs (up-script/down-script/check-script/run-scripts). (catalyst-cli)
- [x] 1.2 Reconcile any `.origin` files; verify `procedure` is registered by barrel-and-spread in the generated `@api/tools/tools.module.ts` (HR-MODULES-001 — no shadow module).
- [x] 1.3 Run `pnpm --filter aurora-back build` to confirm the generated module compiles.

## 2. SQL file layout + boot seeder (TDD)

- [x] 2.1 [TEST] Spec the delimiter parser FIRST (red): given file content with `-- @up` / `-- @down`, it returns `{ upScript, downScript }`; malformed (missing delimiter, empty section) throws naming the file.
- [x] 2.2 [IMPL] Implement the `.sql` delimiter parser + define the layout `backend/src/database/procedures/<name>/<N>.sql` (inside src; copied to dist via nest-cli assets config); add at least one seed procedure file as the migrated reference.
- [x] 2.3 [TEST] Spec the boot seeder `ToolsLoadProceduresService` (red): on `onApplicationBootstrap` it upserts one `ToolsProcedure` row per procedure+version (idempotent across two runs); a malformed file fails fast at boot.
- [x] 2.4 [IMPL] Implement the seeder under `@app/tools/procedure/shared/services/`; register it by barrel-and-spread in the generated `@api/tools/tools.module.ts` (HR-MODULES-001).

## 3. Custom backend lifecycle logic (TDD)

- [x] 3.1 [TEST] Spec the transactional raw-SQL execution service FIRST (red): executes DDL with `QueryTypes.RAW` inside one transaction; on failure rolls back the flag updates; captures the live normalized definition hash (SHA-256) after a successful apply.
- [x] 3.2 [IMPL] Implement the raw-SQL execution service under `@app/tools/procedure/shared/services/` (transaction open → DDL `QueryTypes.RAW` → capture `pg_get_*def` hash → update flags, all in the same `t`). NOT the legacy `SequelizeRepository.rawSQL` (hardcoded `QueryTypes.SELECT`).
- [x] 3.3 [TEST] Spec the `up-script` handler (red): deploys the highest version in a transaction, sets `isExecuted`/`isActive`/`executedAt`/`hash`, parameterized catalog lookup, surfaces execution errors. [IMPL] Fill the scaffolded handler (catalyst-handler-composer + catalyst-field-schema).
- [x] 3.4 [TEST] Spec the `down-script` handler (red): drops the object in a transaction, clears `isActive`/`isExecuted`, parameterized lookup, surfaces errors. [IMPL] Fill the handler.
- [x] 3.5 [TEST] Spec the `check-script` handler (red): recomputes the live-definition hash, compares to stored `hash`, sets `isUpdated`/`checkedAt`, branches by `type` (function vs trigger), parameterized lookup. [IMPL] Fill the handler; protect it with a WRITE permission (`@Auth('tools.procedure.update')` or the dedicated write permission — NOT a read permission). (catalyst-nestjs-primitives)
- [x] 3.6 [TEST] Spec the `run-scripts` handler (red): deploys the latest version of every pending procedure in ONE all-or-nothing transaction; the new gating is "highest version per procedure" (NOT "version <= app package.json version"). [IMPL] Fill the handler.
- [x] 3.7 Wire execution-error normalization through the Aurora error pipeline (HttpException + translation key + params) so failures reach the UI; do not just log. Add backend i18n keys for the new errors.
- [x] 3.8 Run `pnpm --filter aurora-back build` + the scoped specs green.

## 4. CLI generate frontend (TDD-EXEMPT — generated artifacts)

- [x] 4.1 Run `catalyst generate front module --name=tools/procedure` to scaffold list + detail (`view`) under `frontend/src/app/domains/admin/bounded-contexts/tools/procedure` (data-access + features). (catalyst-cli)
- [x] 4.2 Reconcile `.origin` files; register nav/routes/i18n for the new module (the `tools` BC already exists from key-value).
- [x] 4.3 Run `pnpm --filter aurora-front build` to confirm the generated module compiles.

## 5. Custom frontend (TDD)

- [x] 5.1 [TEST] Spec the read-only script viewer component (red): renders up/down scripts read-only (no editing affordance). [IMPL] Implement using a code viewer from the component catalog (Monaco read-only or lighter viewer — decide per catalyst-component-catalog).
- [x] 5.2 [TEST] Spec the 4 action buttons (red): install/uninstall fire a confirmation dialog before mutating; check per row; run-scripts global with confirmation; on error a toast is shown. [IMPL] Wire the buttons to the GraphQL mutations (catalyst-data-layer) + confirmation dialogs.
- [x] 5.3 [TEST] Spec the status badges (red): `isUpdated`/`isExecuted`/`isActive` render as badges in list and detail. [IMPL] Implement badges (catalyst-data-table-management for the list column, detail badges in the view).
- [x] 5.4 Add i18n keys (Transloco, `tools` scope) for actions, badges, confirmations, and error messages; verify error feedback uses the Aurora error pipeline (GRAPHQL_ERROR_HANDLER toast).
- [x] 5.5 Run `pnpm --filter aurora-front build` + the scoped specs green.

## 6. Final CLI generate + reconcile

- [x] 6.1 Re-run `catalyst generate back module --name=tools/procedure` and `catalyst generate front module --name=tools/procedure`; reconcile any `.origin` (accept template improvements, keep custom logic — catalyst-cli three-way merge). Confirm both builds green.

## 7. Security review (MANDATORY — fresh context)

- [x] 7.1 Run `/security-review` in fresh context — this change EXECUTES SQL/DDL (high security surface). Fix confirmed findings: parameterized catalog lookups (no name interpolation), correct per-endpoint permissions (check-script = write), no sensitive SQL leaked in logs/errors, DDL sourced only from git-tracked files.

## 8. Judgment-day (Complex — fresh context)

- [x] 8.1 Run `judgment-day` (dual review) in fresh context. The review MUST judge test quality, not just presence: each new test must FAIL if its logic breaks (transactional rollback, drift hash comparison, seeder idempotency, parameterization). Fix confirmed findings.

## 9. Validate + tests

- [x] 9.1 Run `openspec validate --change "migrate-tools-procedure" --strict` (requirements have SHALL/MUST on the first body line; each requirement has ≥1 WHEN/THEN scenario).
- [x] 9.2 Run the scoped backend and frontend test suites green; run both builds.

## 10. Archive (final, OPTIONAL — not per-section yet)

- [x] 10.1 After full apply + gates pass, archive the change (`/opsx:archive`). NOTE: the user is NOT archiving per-section yet — leave this as the final optional task.
