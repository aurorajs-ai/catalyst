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

- [x] 0.1 Edit `cliter/tools/migration.aurora.yaml`: **DELETE the `version` property** (`varchar(16)`) and its `index: index`. This triggers regeneration. Final model: `id`, `rowId`, `name`, `executionOrder`, `isActive`, `isExecuted`, `upScript`, `downScript`, `executedAt`, `createdAt`, `updatedAt`, `deletedAt`. (catalyst-schema)
- [x] 0.2 Confirm `front.detailMode: view` is set on the module config (read-only detail). Add it if absent.
- [x] 0.3 Sanity-check the rest of the schema against the legacy (only `timestamp`→`dateTime` should differ, like key-value/procedure); leave the three `additionalApis` (up-script/down-script/run-scripts) and `excludedOperations` as declared. Confirm there is NO `check-script`, no `hash`/`isUpdated`/`checkedAt`/`type` field (migration ≠ procedure — D1).

## 1. CLI generate backend (TDD-EXEMPT — generated artifacts)

- [x] 1.1 Run `catalyst generate back module --name=tools/migration` to scaffold `@api/tools/migration` (controllers/resolvers/dto/graphql) + `@app/tools/migration` (application handlers+services, domain field-schema, infrastructure/sequelize) and the 3 `additionalApis` stubs (up-script/down-script/run-scripts). (catalyst-cli)
- [x] 1.2 Reconcile any `.origin` files; verify `migration` is registered by barrel-and-spread in the generated `@api/tools/tools.module.ts` (HR-MODULES-001 — no shadow module).
- [x] 1.3 Run `pnpm --filter aurora-back build` to confirm the generated module compiles.

## 2. SQL file layout + boot seeder (TDD)

- [x] 2.1 [TEST] Spec the delimiter parser FIRST (red): given file content with `-- @up` / `-- @down`, `toolsParseMigrationSql` returns `{ upScript, downScript }`; malformed (missing delimiter, empty section) throws naming the file. NOTE: unlike procedure's parser, it does NOT derive a `type` (no `type` field on migration).
- [x] 2.2 [IMPL] Implement the `.sql` delimiter parser `toolsParseMigrationSql` under `@app/tools/migration/shared/functions/`; define the FLAT layout `backend/src/database/migrations/<NNN>_<slug>.sql` (inside src; copied to dist via nest-cli assets config); add at least one seed migration file as the migrated reference. Wire the two barrels (`shared/functions/index.ts`, `shared/index.ts`) per HR-BARRELS.
- [x] 2.3 [TEST] Spec the boot seeder `ToolsLoadMigrationsService` (red): on `onApplicationBootstrap` it derives `executionOrder` from the `<NNN>` prefix and `name` from the `<slug>`, and upserts one `ToolsMigration` row per file with conflict key = NATURAL key `name` (idempotent across two runs); a malformed file fails fast at boot naming the file.
- [x] 2.4 [IMPL] Implement the seeder under `@app/tools/migration/shared/services/` (`OnApplicationBootstrap`); upsert via `bulkCreate` with `conflictAttributes: ['name']` (NOT the legacy hardcoded UUID), `updateOnDuplicate` including `upScript`/`downScript`/`executionOrder`/`updatedAt`. Register it by barrel-and-spread in the generated `@api/tools/tools.module.ts` (HR-MODULES-001). Seeder registers rows with `isActive: false`, `isExecuted: false` (D6).

## 3. Custom backend lifecycle logic (TDD)

- [x] 3.1 [TEST] Spec the transactional raw-SQL execution service `ToolsExecuteMigrationService` FIRST (red): executes DDL with `QueryTypes.RAW` inside one transaction; on failure rolls back the flag updates; on success updates flags within the SAME `t`; can join an external transaction (for run-scripts batch). NOTE: NO live-definition hash, NO catalog introspection, NO `type` branch (D1/D4).
- [x] 3.2 [IMPL] Implement `ToolsExecuteMigrationService` under `@app/tools/migration/shared/services/` (transaction open or join external → DDL `QueryTypes.RAW` → update flags, all in the same `t`; on error log raw message server-side only and throw normalized `HttpException` with a translation key). NOT the legacy `QueryTypes.SELECT` loop. (catalyst-handler-composer)
- [x] 3.3 [TEST] Spec the `up-script` handler (red): applies `upScript` in a transaction, sets `isExecuted=true`/`executedAt=now()`, does NOT touch `isActive`, surfaces execution errors. [IMPL] Fill the scaffolded handler (catalyst-handler-composer + catalyst-field-schema).
- [x] 3.4 [TEST] Spec the `down-script` handler (red): applies `downScript` in a transaction, sets `isExecuted=false`/`executedAt=null`, does NOT touch `isActive`, surfaces errors. [IMPL] Fill the handler.
- [x] 3.5 [TEST] Spec the `run-scripts` handler (red): selects `WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC` using the canonical `Operator` enum (NEVER a raw `{id:[...]}` object), applies all in ONE all-or-nothing transaction, sets `isExecuted=true`/`executedAt=now()` per migration; the legacy gate "version <= app package.json version" and the `SUBSTRING(version FROM 2)` expression are GONE. [IMPL] Fill the handler. (catalyst-field-schema for the QueryStatement)
- [x] 3.6 Wire execution-error normalization through the Aurora error pipeline (HttpException + translation key + params) so failures reach the UI; do not just log; never leak the raw Postgres error to the client. Add backend i18n keys for the new errors.
- [x] 3.7 Run `pnpm --filter aurora-back build` + the scoped specs green.

## 4. CLI generate frontend (TDD-EXEMPT — generated artifacts)

- [x] 4.1 Run `catalyst generate front module --name=tools/migration` to scaffold list + detail (`view`) under `frontend/src/app/domains/admin/bounded-contexts/tools/migration` (data-access + features). (catalyst-cli)
- [x] 4.2 Reconcile `.origin` files; register nav/routes/i18n for the new module (the `tools` BC already exists from key-value).
- [x] 4.3 Run `pnpm --filter aurora-front build` to confirm the generated module compiles.

## 5. Custom frontend (TDD)

- [x] 5.1 [TEST] Spec the read-only script viewer component (red): renders up/down scripts read-only (no editing affordance). [IMPL] Implement using a `<pre>` read-only viewer (same pattern as procedure — consistent, no Monaco dependency).
- [x] 5.2 [TEST] Spec the 3 action buttons (red): install/uninstall fire a confirmation dialog before mutating; run-scripts global with confirmation; on error a toast is shown. [IMPL] Wire the buttons to the GraphQL mutations (catalyst-data-layer) + confirmation dialogs. (NOTE: only 3 actions — no per-row check.)
- [x] 5.3 [TEST] Spec the status badges (red): `isExecuted` and `isActive` render as badges in list and detail; NO drift/`isUpdated` badge. [IMPL] Implement badges (catalyst-data-table-management for the list column, detail badges in the view).
- [x] 5.4 Add i18n keys (Transloco, `tools` scope) for actions, badges, confirmations, and error messages; verify error feedback uses the Aurora error pipeline (GRAPHQL_ERROR_HANDLER toast).
- [x] 5.5 Run `pnpm --filter aurora-front build` + the scoped specs green.

## 6. Final CLI generate + reconcile

- [ ] 6.1 Re-run `catalyst generate back module --name=tools/migration` and `catalyst generate front module --name=tools/migration`; reconcile any `.origin` (accept template improvements, keep custom logic — catalyst-cli three-way merge). Confirm both builds green.

## 7. Security review (MANDATORY — fresh context)

- [ ] 7.1 Run `/security-review` in fresh context — this change EXECUTES SQL/DDL (high security surface). Fix confirmed findings: DDL sourced only from git-tracked files (not user input), `Operator` canonical filters (no raw `{id:[...]}`), no sensitive SQL leaked in logs/errors to the client, all-or-nothing transactional deploy.

## 8. Judgment-day (Complex — fresh context)

- [ ] 8.1 Run `judgment-day` (dual review) in fresh context. The review MUST judge test quality, not just presence: each new test must FAIL if its logic breaks (transactional rollback, seeder idempotency + natural-key upsert, executionOrder derivation, run-scripts ordering, `Operator` canonical filter). It MUST also verify NO drift machinery was copied from procedure (no `hash`/`isUpdated`/`checkedAt`/`type`/catalog introspection — D1). Fix confirmed findings.

## 9. Validate + tests

- [ ] 9.1 Run `openspec validate --change "migrate-tools-migration" --strict` (requirements have SHALL/MUST on the first body line; each requirement has ≥1 WHEN/THEN scenario).
- [ ] 9.2 Run the scoped backend and frontend test suites green; run both builds.

## 10. Archive (final, OPTIONAL — not per-section yet)

- [ ] 10.1 After full apply + gates pass, archive the change (`/opsx:archive`). NOTE: the user is NOT archiving per-section yet — leave this as the final optional task.

## 11. Security hardening SR-1.1 (post security-review finding 1.1)

- [x] 11.1 [MIGRATION] Add `readonly: true` to `upScript` and `downScript` in `cliter/tools/migration.aurora.yaml`. Regenerated with `--force`; accepted DTO/GraphQL .origin files (fields removed from `ToolsCreateMigrationInput`, `ToolsUpdateMigrationByIdInput`, `ToolsUpdateMigrationsInput`); rejected handler .origin files (custom implementations kept); rejected seeder .origin (custom seed data kept). tools.module.ts wiring verified: ToolsLoadMigrationsService + ToolsExecuteMigrationService still registered.
- [x] 11.2 [PROCEDURE — parity] Add `readonly: true` to `upScript` and `downScript` in `cliter/tools/procedure.aurora.yaml`. Regenerated with `--force`; accepted GraphQL + index barrel .origin files; rejected update-service (allow-list), model (custom unique index), all 4 lifecycle handlers, seeder .origin files. Restored create handler/service exports to `@app/tools/procedure/index.ts` barrel (orphaned create files still compile). Updated `tools-create-procedure.service.ts` and `tools-create-procedures.service.ts` to remove now-redundant application-layer stripping (fields excluded at schema level). Updated `tools-create-procedure.service.spec.ts` to reflect schema-level enforcement.
- [x] 11.3 Build: `pnpm --filter aurora-back build` — green.
- [x] 11.4 Tests: migration 6 suites / 38 tests green; procedure 10 suites / 43 tests green.
