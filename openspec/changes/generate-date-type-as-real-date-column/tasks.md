## 1. Generator — failing tests first (TDD, red)

Runner: `pnpm cli:test` from the repository root (`packages/cli` is not a pnpm workspace member, so
`pnpm --filter` does not reach it). Run `pnpm --dir packages/cli install` once per worktree before
the first run. Scope each run to the file under test.

- [x] 1.1 Rewrite the `date` mapping assertion in `packages/cli/test/generator/domain/property-mappers.test.ts`
      (currently at lines 220–224) to expect `date('birth_date', { mode: 'string' })`, and rename the
      test so it no longer claims Sequelize parity. Verify it FAILS against the current `config.ts`
      with an actual value of `timestamp('birth_date', { mode: 'string', withTimezone: true })`.
- [x] 1.2 In the same file, add an assertion that `dateTime` still maps to a timezone-bearing
      timestamp column, so the two types cannot silently re-collapse. Verify it PASSES today (it is
      the regression guard, not the red test).
- [x] 1.3 Rewrite the `valueDate` assertion in
      `packages/cli/test/codegen/backend/custom-field-value-schema-template.test.ts` (line 115) to
      expect a `date('value_date', { mode: 'string' })` column, and add an assertion that the
      rendered satellite imports the `date` builder from `drizzle-orm/pg-core` and does NOT import
      `timestamp`. Verify both FAIL against the current template.

## 2. Generator — implementation (TDD, green)

- [x] 2.1 Change the `date` entry of the Drizzle column map in
      `packages/cli/src/generator/domain/config.ts` (lines 308–311) to emit
      `date('<col>', { mode: 'string' })`. Leave the `dateTime` entry (lines 312–317) untouched.
      Verify tasks 1.1 and 1.2 now pass.
- [x] 2.2 Rewrite the comment above that entry so it states the present contract — `date` is a
      calendar day, `dateTime` is an instant — with no before/after narrative and no reference to the
      Sequelize incumbent. Verify by reading the diff: the comment describes only the current state.
- [x] 2.3 In
      `packages/cli/src/templates/codegen/backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__-custom-field-value.schema.ts.eta`,
      swap `'timestamp'` for `'date'` in the hard-coded `drizzle-orm/pg-core` import array (line 16).
      Verify task 1.3 now passes.
- [x] 2.4 Run the full generator suite with `pnpm cli:test` and verify no other test regressed — in
      particular the `dateTime`, `timestamp` and column-width suites.
- [x] 2.5 Run `pnpm cli:build` and verify `packages/cli/dist/` is newer than `packages/cli/src/`. The
      global `catalyst` binary runs `dist/`; without this step the regen in group 3 silently reverts
      to the old mapping.

## 3. Regenerate the 11 affected modules

Run one module at a time. `--force` is mandatory: without it the regen skips every diverged file,
printing `[INFO] <file> exist`, and the column change does not propagate.

- [x] 3.1 Regenerate `production-planning/production-order-header` and
      `production-planning/production-order-position` with
      `catalyst generate back module --name=<bc>/<module> --force`. Verify the 6 columns
      (estimatedStartDate, estimatedEndDate, startDate, endDate; startDate, endDate) declare `date`
      in their Drizzle schema files.
- [x] 3.2 Regenerate the 5 `biller` modules (`device`, `charge`, `tariff`, `customer`, `invoice`) the
      same way. Verify the 13 columns declare `date`.
- [x] 3.3 Regenerate the 4 `business-partner-portal` modules (`purchase-invoice-header`,
      `payment-collection-mode`, `sales-invoice-header`, `supplier-document`) the same way. Verify
      the 7 columns declare `date`.
- [x] 3.4 Reconcile every pending `.origin` file ONE AT A TIME with `catalyst origin list --json` and
      `catalyst origin diff <path>`. Adopt only the hunks that exist because of this change (the
      column declaration and the `pg-core` import set); reject template drift. Never run
      `catalyst origin accept` over a directory. Verify `catalyst origin list` returns empty at the
      end.
- [x] 3.5 Inspect the three BC-scope files the regen rewrites with no `.origin` and no warning —
      `backend/src/@app/<bc>/<bc>.seed.ts` and the two frontend BC files (`<bc>.navigation.ts`,
      `<bc>-icons.providers.ts`) — for each of the 3 bounded contexts. Revert any change that does not
      provably belong to this work, and verify no permission `name` is duplicated inside the seed's
      `permissions` array (a duplicate kills the boot with Postgres 21000).
- [x] 3.6 Verify the diff of the regenerated modules contains ONLY the 26 column declarations and the
      `pg-core` import lines: `git diff --stat` plus a read of every non-schema file that changed. Any
      other hunk is drift that slipped through 3.4 and must be reverted.
- [x] 3.7 Verify the count is still 26: `grep -rn "type: date$" blueprint --include="*.module.yaml" | wc -l`.
      A property added since this change was proposed would be missed by the migration in group 4.

## 4. Migration with a UTC-pinned cast

- [x] 4.1 Generate the migration with `pnpm db:generate --name date-columns-to-real-date`. Verify a
      new folder appears under `backend/src/database/migrations/drizzle/` with both `migration.sql`
      and `snapshot.json`, and that the SQL contains 26 `ALTER COLUMN ... SET DATA TYPE date`
      statements.
- [x] 4.2 Rewrite every one of those 26 `USING` clauses from drizzle-kit's `USING "<col>"::date` to
      `USING ("<col>" AT TIME ZONE 'UTC')::date`. Verify by counting:
      `grep -c "AT TIME ZONE 'UTC'" migration.sql` returns 26, and
      `grep -c '"::date' migration.sql` returns 0. Do NOT touch `snapshot.json` — the shape it
      records is unchanged, only the conversion expression differs (design.md D2).
- [x] 4.3 Verify the snapshot is still consistent: `pnpm db:check` exits 0 (no drift, no rename
      hints). A non-zero exit here means the SQL and the snapshot disagree and the migration must be
      regenerated, not patched.
- [x] 4.4 Apply the migration (`pnpm db:migrate`, or boot the backend with the default
      `DATABASE_MIGRATE_ON_BOOT`) and verify with
      `pnpm db:query "SELECT table_name, column_name, data_type FROM information_schema.columns WHERE data_type LIKE 'timestamp%' AND (table_name, column_name) IN (...)"`
      that none of the 26 columns still reports a timestamp type, and a converse query that all 26
      report `date`.
- [x] 4.5 Verify no row changed day: for at least one table with rows near UTC midnight, compare the
      converted value against the UTC calendar day of the pre-migration instant. Record the evidence.
- [x] 4.6 Verify acceptance criterion 5 end to end: with a device whose `deregisteredAt` is set, run a
      billing run through the backend and verify it reaches its final stage without the
      `is not a calendar date in YYYY-MM-DD format` error, and that the value the calculator reads
      is `YYYY-MM-DD`. Record the run id and the final stage as evidence.
      Evidence: billing run 6daa9bd1 (period 202606, cycle C01) reached COMPLETED with 8 customers
      ok, 0 failed and 7 invoices; the pre-migration run on the same cycle had 1 failed customer.

## 5. Documentation — present state only

No before/after narrative and no "previously this was…" in any of these edits.

- [x] 5.1 Rewrite the JSDoc of `frontend/src/@aurora/lib/to-wire-date.ts` so it states that a
      `type: date` lives in a Postgres `date` column and drops the "a real `DATE` column would be the
      deeper fix" sentence. Verify the function bodies and exports are byte-identical to before
      (T-103 acceptance criterion 7): `git diff` shows comment lines only.
- [x] 5.2 Do the same for `frontend/src/@aurora/lib/format-iso-date.ts`. Verify the diff is comment
      lines only.
- [x] 5.3 Apply the same two rewrites to the scaffold twins under
      `packages/cli/src/templates/frontend/application/src/@aurora/lib/to-wire-date.ts` and
      `format-iso-date.ts`. Verify the JSDoc of each twin matches its live counterpart, so a freshly
      scaffolded app does not inherit the old narrative.
- [x] 5.4 Rewrite the date-normaliser comment (lines 230–233) in
      `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
      and in its `-form-embed` twin, so it no longer describes the raw-timestamptz read as the reason
      the normalisers are wired in. Verify the templates still render: `pnpm cli:test` passes.
- [x] 5.5 Update `.claude/skills/catalyst-schema/SKILL.md` so it states how `date` and `dateTime` now
      differ — `date` is a calendar day in a Postgres `date` column, `dateTime` is an instant in a
      timezone-bearing timestamp column — and which one to pick. Verify the `*Date` / `*At` naming
      table is consistent with the new statement.
- [x] 5.6 Regenerate the skill registry by invoking `.claude/skills/catalyst-update-skill-registry/SKILL.md`
      (mandatory after any `SKILL.md` edit). Verify `.claude/skills/REGISTRY.md` reflects the change
      and was not hand-edited.

## 5b. DateTypeHandler — calendar-day validation (TDD)

- [x] 5b.1 Write `packages/core-back/src/modules/type-handlers/handlers/date.type-handler.spec.ts`
      first and see it fail against the current handler: real day accepted; `2026-02-30`,
      `2026-02-31`, `2026-02-29`, `1900-02-29`, month 13, month 00, day 00 and year 0000 rejected;
      `2024-02-29` and `2000-02-29` accepted; a datetime string and a non-string rejected; nullable
      null accepted, non-nullable null rejected; no `sanitize()`, and `sanitizeRecord` persists every
      valid day as written and rejects `2026-02-30` with its original value. Verify: 8 of 25 tests
      fail before the implementation.
- [x] 5b.2 Rewrite `date.type-handler.ts`: `validate()` checks the day by arithmetic (no `Date`, no
      `Date.parse`) and keeps the existing error message; `sanitize()` is removed (optional in
      `TypeHandler`, guarded in `sanitizeRecord`, called nowhere else). Update the `date` row of
      `TYPE-HANDLERS.md`. Verify: `pnpm --filter @aurorajs.dev/core-back test -- date.type-handler`
      passes 25 of 25.
- [x] 5b.3 Run the whole type-handlers suite, including `decorators.spec.ts` and `index.spec.ts`.
      Verify: `pnpm --filter @aurorajs.dev/core-back test -- src/modules/type-handlers` passes.
- [x] 5b.4 Build core-back so the backend, which compiles against its `dist`, sees the change.
      Verify: `pnpm --filter @aurorajs.dev/core-back build` succeeds and
      `dist/modules/type-handlers/handlers/date.type-handler.js` contains `isCalendarDay` and no
      `sanitize` method.

## 5c. Reclassify production-planning start/end as dateTime

- [x] 5c.1 Reclassify `production-order-header.startDate`/`endDate` and
      `production-order-position.startDate`/`endDate` from `type: date` to `type: dateTime` in
      `blueprint/production-planning/production-order-header.module.yaml` and
      `production-order-position.module.yaml`. BR-PROD-HEADER-001/005 and BR-PROD-POSITION-003/005
      all stamp these fields with `new Date().toISOString()` (`NOW()`), so they hold an instant a
      service wrote, not a calendar day a user entered; keeping them `date` would silently truncate
      that instant on the next write. Rewrite each description to "Actual date and time…". Verify:
      neither file lists `startDate`/`endDate` under `type: date` any more.
- [x] 5c.2 Regenerate `production-planning/production-order-header` and
      `production-planning/production-order-position` with
      `catalyst generate back module --name=<bc>/<module> --force` to pick up the reclassification.
      Verify: both modules' Drizzle schema files declare `startDate`/`endDate` as
      `timestamp(..., { mode: 'string', withTimezone: true })`, and both field-schema files declare
      `type: 'dateTime'` for both fields; `production-order-position`'s schema file no longer imports
      `date` from `drizzle-orm/pg-core` (no column in that module uses it any more).
- [x] 5c.3 Hand-apply the frontend consequence of the reclassification — a type change on a
      hand-authored form and column definition is not covered by any codegen: in both modules'
      `features/*-form.component.ts` (plus `production-order-position-form-embed.component.ts`),
      replace `au-date-picker` / `toWireDate` with `au-datetime-picker` / `toWireDateTime` for
      `startDate`/`endDate`; in both modules' `.columns.ts`, render `DateCell` with
      `kind: 'dateTime'` at width 165 (was 200) for those two columns. Verify by reading the diff of
      each file: only these fields' picker, wire helper and cell/width change.
- [x] 5c.4 Regenerate the migration so it excludes the four reclassified columns: delete the
      26-column migration folder `20260916212829_date-columns-to-real-date` and generate its
      replacement with `pnpm db:generate --name date-columns-to-real-date`. Verify the new folder
      `20260916230702_date-columns-to-real-date` contains exactly 22 `ALTER COLUMN ... SET DATA TYPE
      date` statements and none of them touch
      `production_planning_production_order_header.start_date` / `end_date` or any
      `production_planning_production_order_position` column. Rewrite its 22 `USING` clauses to
      `("<col>" AT TIME ZONE 'UTC')::date` (design.md D2) and verify `pnpm db:check` exits 0.
- [x] 5c.5 Apply the reclassification to the shared dev database: revert the four columns
      (`production_planning_production_order_header.start_date` / `end_date`,
      `production_planning_production_order_position.start_date` / `end_date`) from `date` back to a
      timezone-bearing `timestamp`, and reconcile the migration-history table so it no longer records
      the deleted `20260916212829_date-columns-to-real-date` folder. Verified: the four columns report
      `timestamp with time zone` and the two `estimated_` columns report `date`; the history table
      records `20260916230702_date-columns-to-real-date`; `db:migrate` reports the database is up to
      date and `db:check` reports no drift.

## 5d. Regression test for acceptance criterion 5

- [x] 5d.1 Add `backend/test/acceptance/biller/biller-device-date-columns.e2e-spec.ts`, the only
      automated guard for acceptance criterion 5. Every unit fixture under `billing-run` hands the
      calculators a bare day it wrote itself (`deliveredAt: '2020-03-01'` in
      `biller-build-pay-per-use-fee-concept.function.spec.ts`), so the suite passed while production
      was broken and would pass again if the column regressed; only a read through the real database
      distinguishes the two. The spec writes a device through `BillerCreateDeviceHandler`, reads it
      back through `BillerFindDeviceByIdHandler`, and asserts `deliveredAt`/`deregisteredAt` match
      `/^\d{4}-\d{2}-\d{2}$/` and equal what was written, that `createdAt` — a `timestamptz` in the
      same row, read through the same pipeline — does NOT, and that the value read back goes into
      `billerCountWholeMonths` (the caller whose `parseDate` threw
      `is not a calendar date in YYYY-MM-DD format`) without throwing. Verify:
      `pnpm --filter aurora-back test:e2e --testPathPatterns biller-device-date-columns` reports
      `Tests: 2 passed, 2 total`.
- [x] 5d.2 Prove the test discriminates, and record what it actually pins. Pointing its first
      assertion at `createdAt` (a real `timestamptz` column read through the same handler) fails with
      `Expected pattern: /^\d{4}-\d{2}-\d{2}$/ / Received string: "2026-09-17 07:22:59.777+00"` —
      the shape of the production defect. What the spec pins is the COLUMN type, not the drizzle
      declaration: with the column already `date`, flipping only `deliveredAt`/`deregisteredAt` in
      `biller-drizzle-device.schema.ts` back to `timestamp(..., { mode: 'string', withTimezone: true })`
      leaves the suite green (measured: `Tests: 2 passed, 2 total`), because `PgDateString` and
      `PgTimestampString` both map to and from the driver by identity and
      `drizzle-orm/node-postgres/session.js` parses DATE, TIMESTAMP and TIMESTAMPTZ with `noop`. The
      declaration reaches the assertion only through the migration it generates, which is the link
      that broke production. Corroborated read-only against the live column:
      `SELECT delivered_at::text, (delivered_at::timestamptz)::text` returns `2016-05-05` and
      `2016-05-05 00:00:00+00`.

## 6. Spec conformity (FRESH context, read-only verifier — NOT the implementer)

- [x] 6.1 Walk EVERY requirement and scenario in
      `openspec/changes/generate-date-type-as-real-date-column/specs/date-property-type/spec.md` and
      `specs/drizzle-codegen-schema/spec.md` and classify each as implemented, partial, or missing,
      citing evidence as `file:line` plus the covering test or command output. The verifier uses
      Read/Grep/Glob plus Bash for scoped tests only and never edits code. Checked boxes in this file
      are self-reported and do NOT count as evidence. Any partial or missing requirement goes back to
      implementation BEFORE group 7 runs.
- [x] 6.2 In the same pass, confirm each of the 7 acceptance criteria recorded in `proposal.md`
      against the diff, and verify criterion 7 specifically: `toWireDate` and `formatIsoDate` are
      present and their executable lines unchanged.

## 7. Final verification (FRESH context — NOT the implementer)

- [ ] 7.1 Run `judgment-day` per `.claude/skills/judgment-day/SKILL.md`: two blind judges over the
      diff, the orchestrator verifies every severe finding against the code, fixes are applied, then
      one scoped re-judge of the fixed hunks. Verify each severe finding is either fixed or recorded
      as a verified non-issue with evidence. Judges must assess TEST QUALITY: would tasks 1.1 and 1.3
      fail if the `date` mapping were broken again?
- [ ] 7.2 Run `/code-review high` over the diff (this change is Framework mode — it edits
      `packages/cli/`). Fix the confirmed findings. Verify the review reports no outstanding
      correctness or spec-conformity finding.
- [ ] 7.3 Verify the closing state before the PR: `pnpm cli:test` passes, `pnpm db:check` exits 0,
      `catalyst origin list` is empty, prettier and the barrels lint pass on the diff, and every
      acceptance criterion in T-103 is ticked with its evidence.
