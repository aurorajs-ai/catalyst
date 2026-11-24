## 1. DecimalTypeHandler — failing tests first (TDD, red)

Runner: `pnpm --filter @aurorajs.dev/core-back test decimal` (vitest, scoped to the decimal spec).

- [x] 1.1 Create `packages/core-back/src/modules/type-handlers/handlers/decimal.type-handler.spec.ts`
      with the regression case of design.md D4: schema entry
      `{ name: 'percentage', type: 'decimal', nullable: false, decimals: [5, 2] }` (the
      `fiscalUpdateTaxById` shape), a stored row carrying `percentage: "21.00"`, `formatRecord` over
      it, and its output fed to `sanitizeRecord` with `operation: 'update'`. Assert the formatted value
      is the number `21` and that `sanitizeRecord` does not throw. Verify it FAILS against the current
      handler (the output is still the string and `sanitizeRecord` rejects it with
      `percentage: expected number, got string`).
- [x] 1.2 In the same spec, add the `format` cases of the `schema-pipeline` delta: `"40.4167754"` →
      `40.4167754`; a number passes unchanged; `null` and `undefined` pass unchanged; `"abc"`, `""`,
      `" "`, `"NaN"`, `"Infinity"`, `"0x1A"`, `"1e3"` and an object throw an error naming the field and
      the received value. Verify the conversion and rejection cases FAIL today (no `format` exists).
- [x] 1.3 In the same spec, add the `validate` cases: `123.45` accepted under `[5, 2]`; `1234.5`
      rejected for precision; `1.234` rejected for scale; the string `"21.00"` rejected with
      `expected number, got string`; `null` accepted when nullable and rejected when not. Verify these
      PASS today — they pin the unchanged write side, which has no test at all today.
      DEVIATION (measured, see final report): the current `validate` formula compares
      `integerDigits + decimalDigits` (both as actually typed) against `precision`, not
      `precision - scale` against integer digits, so the design.md illustration `1234.5`/`[5, 2]`
      does NOT throw today (4 + 1 = 5, not > 5) — `validate` stays untouched per D2, so the spec
      uses `12345.6`/`[5, 2]` (6 + 1 = 7 > 5) instead, which pins the same "exceeds precision" branch
      under the actual current formula.

## 2. DecimalTypeHandler — implementation (TDD, green)

- [x] 2.1 Add `format` to `packages/core-back/src/modules/type-handlers/handlers/decimal.type-handler.ts`
      per design.md D2: a string matching the plain Postgres numeric text (optional sign, digits,
      optional fraction) is converted with `Number`; a finite number, `null` and `undefined` pass
      unchanged; anything else throws `<fieldName>: expected a numeric value, got <JSON of the value>`.
      Leave `validate` untouched. Add a JSDoc stating the contract (number on read and write, at most
      15 significant digits, why). Verify `pnpm --filter @aurorajs.dev/core-back test decimal` passes.
- [x] 2.2 Correct the JSDoc of `packages/core-back/src/modules/type-handlers/handlers/float.type-handler.ts`
      so it no longer states that `decimal` has no `format`. Verify by reading the diff: comment lines
      only.
- [x] 2.3 Update `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`: the `decimal` row
      names the string-to-number read conversion, and the document states the contract — number on
      read and write, at most 15 significant digits, and the IEEE 754 reason. Present state only, no
      before/after narrative. Verify the `decimal` row no longer reads `-` in the format column.
- [x] 2.4 Run the whole type-handlers suite and verify nothing else regressed (in particular
      `index.spec.ts`, `decorators.spec.ts`, `format-record.functions.spec.ts`,
      `sanitize-record.function.spec.ts`): `pnpm --filter @aurorajs.dev/core-back test src/modules/type-handlers`.
- [x] 2.5 Build `core-back` so the backend, which compiles against its `dist`, sees the change. Verify
      `pnpm --filter @aurorajs.dev/core-back build` succeeds and
      `packages/core-back/dist/modules/type-handlers/handlers/decimal.type-handler.js` contains `format`.

## 3. CLI precision gate — failing tests first (TDD, red)

Runner: `pnpm cli:test` from the repository root (`packages/cli` is not a pnpm workspace member, so
`pnpm --filter` does not reach it). Run `pnpm --dir packages/cli install` once per worktree before
the first run. Scope a run to one file with
`pnpm --dir packages/cli exec mocha --forbid-only test/generator/domain/schema-loader.test.ts`.

- [x] 3.1 In `packages/cli/test/generator/domain/schema-loader.test.ts`, add the cases of the
      `field-schema-generator` delta: `decimals: [16, 14]` is rejected by `loadSchema` with an error
      naming the `<bc>/<module>.<property>` path, the declared precision, the maximum of 15, the
      reason and the remedy; `decimals: [16, 2]` inside a many-to-many pivot is rejected with the
      pivot's own bc/module path; `decimals: [15, 2]` loads; a `decimal` with no `decimals` loads.
      Verify the two rejection cases FAIL against the current loader and the two load cases PASS.

## 4. CLI precision gate — implementation (TDD, green)

- [x] 4.1 Add the gate to `packages/cli/src/generator/domain/schema-loader.ts` per design.md D3: a
      check inside `validatePropertyTypes` (the `validateSchema` load-time pass), so the same walk
      covers pivot properties, not inside `validateAndNormalizePropertyFlags`. Verify task 3.1
      passes.
- [x] 4.2 Run the full generator suite and verify nothing regressed: `pnpm cli:test`.
- [x] 4.3 Build the CLI so the `catalyst` binary (`node packages/cli/bin/run.js`, which runs `dist/`)
      carries the gate: `pnpm cli:build`. Verify `packages/cli/dist/` is newer than
      `packages/cli/src/`, and that `node packages/cli/bin/run.js generate back module
      --name=common/country --force` now FAILS with the new error naming
      `common/country.latitude` (proof of the gate end to end, before the YAMLs are fixed). Revert any
      file that run touched: `git status` must show no change under `backend/` or `frontend/`.

## 5. Re-declare the coordinates

- [x] 5.1 In `blueprint/common/country.aurora.yaml`, `administrative-area-level-1.aurora.yaml`,
      `administrative-area-level-2.aurora.yaml`, `administrative-area-level-3.aurora.yaml` and
      `blueprint/business-partner-portal/partner-address.aurora.yaml`, set `latitude` to
      `decimals: [9, 7]` and `longitude` to `decimals: [10, 7]`, and rewrite each description that
      promises "14 decimal places" so it states 7 decimals (about 1.1 cm). Verify
      `grep -rn -A1 'decimals:' blueprint --include='*.aurora.yaml'` shows no precision above 15, and
      `grep -rn '14 decimal' blueprint` returns nothing.

## 6. Regenerate the 4 common modules

Run one module at a time. `--force` is mandatory: without it the regen skips every diverged file,
printing `[INFO] <file> exist`, and the precision does not propagate.

- [x] 6.1 Regenerate the backend of `common/country`, `common/administrative-area-level-1`,
      `common/administrative-area-level-2` and `common/administrative-area-level-3` with
      `node packages/cli/bin/run.js generate back module --name=common/<module> --force`. Verify each
      Drizzle schema declares `numeric('latitude', { precision: 9, scale: 7 })` and
      `numeric('longitude', { precision: 10, scale: 7 })`, and each field schema declares
      `decimals: [9, 7]` / `[10, 7]`.
- [x] 6.2 Regenerate the frontend of the same 4 modules with
      `node packages/cli/bin/run.js generate front module --name=common/<module> --force`. Verify each
      form component places `latitude` and `longitude` in `col-2` (design.md D5).
      DEVIATION (measured, see final report): design.md D5's column-width claim describes the OLD
      `calculateFormGroupCol` table in `packages/cli/src/generator/domain/property-mappers.ts`, which
      maps `decimals[0] < 11` to `col-2`. That function is DEAD CODE — it is only referenced from
      `packages/cli/src/templates/codegen/partials/inputs/*.eta`, and no `.eta` template anywhere
      includes that `partials/inputs/` directory (grepped, zero hits). The actual live path is SPEC-14
      (`packages/cli/src/generator/domain/property-width.ts`, consumed by
      `partials/form/form-body.eta`): `getDefaultSpan` gives every `decimal` property a fixed span of
      4 regardless of `decimals`, honoring `widget.span` only as an explicit override. Regenerating all
      4 modules confirms this: `latitude`/`longitude` stay `col-span-12 md:col-span-4` before and
      after, byte-identical (`git status --porcelain -- frontend/` empty post-regen). The delta spec
      (`specs/common-bc-modules/spec.md`) does not require a column-width change — only design.md's
      prose does — so no functional requirement is unmet; this is a stale implementation detail in the
      design, not a defect to fix here (YAGNI — no incident, no code change).
- [x] 6.3 Reconcile every pending `.origin` file ONE AT A TIME with `catalyst origin list --json` and
      `catalyst origin diff <path>`. Adopt only the hunks that exist because of this change (the
      precision, the `decimals` entry, the rewritten descriptions, the column width); reject template
      drift. Never run `catalyst origin accept` over a directory. Verify `catalyst origin list` returns
      empty at the end.
- [x] 6.4 Inspect the BC-scope files the regen rewrites with no `.origin` and no warning —
      `backend/src/@app/common/common.seed.ts`, the `common` frontend `*.navigation.ts` and
      `*-icons.providers.ts` — and revert any change that does not provably belong to this work. Verify
      no permission `name` is duplicated inside the seed's `permissions` array (a duplicate kills the
      boot with Postgres 21000).
- [x] 6.5 Verify the diff of the regenerated modules contains ONLY precision, `decimals`, description
      and column-width hunks: `git diff --stat` plus a read of every changed non-schema file. Any other
      hunk is drift that slipped through 6.3 and must be reverted.
- [x] 6.6 Verify both apps still compile against the change: `pnpm --filter aurora-back build` and
      `pnpm --filter aurora-front build` succeed.

## 6b. Fix `number-field.eta`'s hardcoded `step` (owner-approved, 2026-09-29)

Measured in the running app: editing Andorra's `latitude` (`42.550331`, `decimals: [9, 7]`) left Save
disabled — the browser reported "the two nearest valid values are 42.55 and 42.56", because
`number-field.eta:2` hardcoded `step="0.01"` for every `decimal`/`float`, and `<input type="number">`
only accepts values that are exact multiples of `step`. See design.md D5 and the
`frontend-module-generator` delta spec.

Runner: `pnpm --dir packages/cli exec mocha --forbid-only <file>` scoped; `pnpm cli:test` for the full
suite.

- [x] 6b.1 Add failing tests first (TDD, red): unit cases for a new `getNumberInputStep` helper in
      `packages/cli/test/generator/domain/property-mappers.test.ts`, and template-output cases for
      `partials/fields/number-field.eta` in a new
      `packages/cli/test/codegen/frontend/number-field-step.test.ts`. Cases: `decimals: [9, 7]` →
      `step="0.0000001"`; `decimals: [10, 4]` → `0.0001`; `decimals: [5, 2]` → `0.01`; `decimal` with
      no `decimals` → `0.01`; `float` → `0.01`; `int` → `1`. Verify both files fail (missing export /
      no matching `step`).
- [x] 6b.2 Implement `getNumberInputStep(property)` in
      `packages/cli/src/generator/domain/property-mappers.ts` per design.md D5: for `type: 'decimal'`
      with `decimals: [p, s]`, return `10^-s` as a plain decimal string built without exponent
      notation (`s === 0 ? '1' : '0.' + '0'.repeat(s - 1) + '1'`); a `decimal` without `decimals` and
      every `float` return `'0.01'`; everything else returns `'1'`. Wire
      `partials/fields/number-field.eta` to call `it.mappers.getNumberInputStep(it.property)` instead
      of the inline ternary. Verify 6b.1 passes.
- [x] 6b.3 Run `pnpm cli:test` (full suite) and verify nothing else regressed.
- [x] 6b.4 Run `pnpm cli:build`. Verify `packages/cli/dist/` carries the change
      (`dist/generator/domain/property-mappers.js` contains `getNumberInputStep`, and
      `dist/templates/codegen/partials/fields/number-field.eta` calls it).
- [x] 6b.5 Regenerate the FRONTEND ONLY of the 4 `common` modules with
      `node packages/cli/bin/run.js generate front module --name=common/<module> --force`. Reconcile
      every `.origin` ONE AT A TIME per `catalyst-cli/origin-conciliation.md`: adopt only the `step`
      hunks on `latitude`/`longitude`, reject everything else (in particular the recurring
      `itemLabelOf(this.countryOptions, '{name}')` drift already rejected earlier in this change).
      Verify `catalyst origin list` is empty and `git diff` on each of the 4 form components touches
      ONLY the `step` attribute of `latitude`/`longitude`.
- [x] 6b.6 Verify acceptance criterion 1 in the running app (supersedes 8.1's original blocker): boot
      the backend and frontend in this worktree (`pnpm dev`), open the edit form of `common/country`
      Andorra (stored `latitude: 42.550331`), and save without touching any field. Verify Save is
      enabled and the update succeeds with the stored `latitude` unchanged.

## 6c. Remove the frontend's now-false `valueNumber` string tolerance (owner-approved, 2026-09-29)

D1 (`DecimalTypeHandler.format`) makes `valueNumber` a JS number on every read, including the
`fixture` custom-field modules' unconstrained `numeric` column (Context, D5 note). The frontend
still carried string-tolerant branches and JSDoc claiming the wire value is a numeric STRING — a
safety net over a problem this change fixes at its source (golden rule: "no safety net over a
visible problem"). Scope confirmed by grepping `valueNumber` and `numeric string`/`STRING` under
`frontend/src`: three production files and two of their specs matched; `resolve-custom-field-filter
.spec.ts` and `custom-field-column.spec.ts` use `valueNumber`/`'valueNumber'` for unrelated cases
(a filter column name, an already-number encrypted-type guard row) and needed no change.

- [x] 6c.1 `frontend/src/@aurora/components/data-table/lib/custom-field-column.ts`: narrow
      `CustomFieldValueRow.valueNumber` from `number | string | null` to `number | null` and
      correct its JSDoc (was: "the driver returns `numeric` as a STRING… the wire value is a
      numeric string"; now: the backend's `decimal` type-handler formats it to a JS number on
      read). Verified: no other reader of this type assumed a string beyond the two files below.
- [x] 6c.2 `frontend/src/@aurora/components/custom-field-capture-form/lib/build-custom-field-capture-model.ts`:
      remove the `typeof picked === 'string' ? Number(picked) : ...` branch; seed the model with
      `picked` directly. Removed its matching spec case (`build-custom-field-capture-model.spec.ts`,
      "seeds a real JS number when the wire delivers valueNumber as a numeric STRING") — it tested
      the removed net. The number-typed case in "picks the typed value from a matching row per
      definition type" (`valueNumber: 42.5` → `42.5`) still covers the read path.
- [x] 6c.3 `frontend/src/@aurora/components/data-table/lib/merge-custom-field-columns.ts`
      (`formatCustomFieldCellValue`): remove the numeric-string branch; `case 'number'` is now
      `typeof value === 'number' ? String(value) : ''`. Removed the matching spec case
      (`merge-custom-field-columns.spec.ts`, "renders valueNumber when the wire delivers a numeric
      STRING"). Kept and renamed the defensive non-number case ("renders empty string for a
      non-number valueNumber") — it still holds under the simplified branch.
- [x] 6c.4 Mutation check: temporarily replaced `case 'number': return typeof value === 'number' ?
      String(value) : '';` with `return '';` — `merge-custom-field-columns.spec.ts`'s "renders
      valueNumber as a string" failed (`expected '' to be '33.33'`), proving the remaining test
      still fails when the logic breaks. Reverted; suite green again.
- [x] 6c.5 Verify: `cd frontend && npx ng test --include='src/@aurora/components/data-table/**/*.spec.ts' --watch=false`
      → 11 files, 100 tests passed. `npx ng test --include='src/@aurora/components/custom-field-capture-form/**/*.spec.ts' --watch=false`
      → 9 files, 80 tests passed. `npx tsc --noEmit -p tsconfig.app.json` → exit 0, no output.
- [x] 6c.6 Scaffold twins under `packages/cli/src/templates/frontend/application/` are NOT hand-edited
      here — they follow through the packager mirror at task 10.3, per HR-CODEGEN-001.

## 7. Migration

- [x] 7.1 Generate the migration with `pnpm db:generate --name narrow-coordinate-precision`. Verify a
      new folder under `backend/src/database/migrations/drizzle/` holds `migration.sql` and
      `snapshot.json`, and that the SQL contains exactly 8 `ALTER COLUMN` statements — 4 to
      `numeric(9, 7)` on `latitude` and 4 to `numeric(10, 7)` on `longitude` — and nothing else.
- [x] 7.2 Verify the snapshot is consistent: `pnpm db:check` exits 0.
- [x] 7.3 Apply the migration (`pnpm db:migrate`, or boot the backend with the default
      `DATABASE_MIGRATE_ON_BOOT`) and verify with `pnpm db:query` over
      `information_schema.columns` (`numeric_precision`, `numeric_scale`) that the 8 columns report
      `9,7` and `10,7`.
- [x] 7.4 Verify seeded coordinates survived unchanged: pick at least 3 seeded rows (one country, one
      administrative area of each level present in the seed) and compare their `latitude`/`longitude`
      read with `pnpm db:query` against the values in `common.seed.ts`. Record the evidence.
      Evidence (2026-09-28): `pnpm db:migrate` applied `20260929055941_narrow-coordinate-precision`;
      `information_schema.columns` reports `9,7` / `10,7` on the 8 columns. The dev database holds 44
      countries with coordinates and no administrative area with coordinates; all 44 match
      `common.seed.ts` exactly (e.g. AD `42.5503310, 1.5808550`).

## 8. End-to-end acceptance

- [x] 8.1 Verify acceptance criterion 1 in the running app: boot the backend and frontend in this
      worktree (`pnpm dev`), open the edit form of an administrative area level 1 that has a stored
      `latitude`, and save without touching any field. Verify the update succeeds (no
      `expected number, got string`) and the stored `latitude` is unchanged. Record the record id and
      the response as evidence.
      Evidence (2026-09-29): no administrative area holds coordinates in the dev database, so the
      check ran on country Andorra (`f080cbfe-ea18-41e9-b399-ac07c7aed14e`, same `decimal` fields).
      The first attempt found the form `step` defect fixed in group 6b. After 6b: an unrelated field
      edited, Save succeeded ("Guardado correctamente"), the field restored and saved again; the row
      reads `latitude 42.5503310`, `longitude 1.5808550`, `updated_at` 2026-09-29 00:35:10.

- [x] 8.2 Verify acceptance criterion 4: for each of the 7 decimal modules that are not regenerated
      (`business-partner-portal`: `supplier-document`, `purchase-invoice-header`,
      `purchase-invoice-position`, `sales-invoice-header`, `sales-invoice-position`; `fixture`:
      `custom-field-parent`, `custom-field-child`), confirm every declared precision is at most 15 and
      that its read handlers carry `@Format` / `@ApplySchema` with the module's field schema. Write the
      full list — 4 regenerated `common` modules, 7 checked modules, and `partner-address` (YAML
      re-declared, not generated) — into the PR description.

## 9. Documentation

- [x] 9.1 Update `backend/.claude/skills/catalyst-field-schema/SKILL.md` per the `catalyst-field-schema`
      delta: a `decimal` field is a `number` on read and write, the read converts the Postgres numeric
      string and fails loudly on a non-numeric value, the write accepts a `number` within
      `decimals: [precision, scale]`, and the CLI rejects a precision above 15 because a JS number
      round-trips at most 15 significant digits. Present state only. Verify a reader looking for
      what `type: 'decimal'` does at runtime finds it without opening another file.
- [x] 9.2 Regenerate the skill registry by invoking `.claude/skills/catalyst-update-skill-registry/SKILL.md`
      (mandatory after any `SKILL.md` edit). Verify `.claude/skills/REGISTRY.md` reflects the change
      and was not hand-edited.

## 10. Verification gates (fresh context, not the implementer)

- [x] 10.1 SPEC CONFORMITY — a read-only verifier in fresh context (Read/Grep/Glob plus Bash for
      scoped tests; it never edits code) walks EVERY requirement and scenario of the four delta specs
      (`schema-pipeline`, `field-schema-generator`, `common-bc-modules`, `catalyst-field-schema`) and
      classifies each as implemented, partial or missing, citing file:line and the covering test.
      Checked boxes in this file do not count as evidence. Any partial or missing item goes back to
      implementation before 10.2.
- [x] 10.2 `judgment-day` (Complex): two blind judges over the full diff, the orchestrator verifies
      every severe finding against the code, fixes, then one scoped re-judge. Add `/code-review high`
      because the diff touches `packages/`. The judges MUST check test quality: each new test must
      fail if the logic it covers were broken (in particular 1.1 must fail with `format` removed).
- [x] 10.3 Before every push: regenerate the packager mirror with `node scripts/packager/publish.mjs`,
      verify `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo`
      shows only the mirrored copies of this change (the skill, the regenerated `common` modules), and
      run `pnpm test:packager`.
