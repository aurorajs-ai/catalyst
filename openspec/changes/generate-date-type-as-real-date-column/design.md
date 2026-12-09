## Context

See proposal.md — Why. The relevant current state for the approach:

- `packages/cli/src/generator/domain/config.ts` holds a single type-keyed map from Aurora
  `PropertyType` to a Drizzle column expression. The `date` and `dateTime` entries currently produce
  the same string.
- The per-module Drizzle schema template derives its `drizzle-orm/pg-core` import set by reading the
  leading identifier off each rendered column expression, so a new builder name is imported
  automatically. The **custom-field value satellite** template does not: its import list is a
  hard-coded array that names `timestamp` explicitly.
- `packages/core-back/src/modules/type-handlers/handlers/date.type-handler.ts` declares `validate()`,
  which accepts only a real calendar day in `YYYY-MM-DD`, and declares **no** `sanitize()` and **no**
  `format()`: a valid day is persisted as written, and a read passes through whatever the column
  holds. The handler never builds a `Date`, because `Date.parse` rolls a non-existent day over
  (`2026-02-30` becomes `2026-03-02`) and a `Date` is a UTC instant.
- 22 properties declare `type: date`, across 10 schema files, 10 tables and 3 bounded contexts. No
  audit column is among them: `createdAt` / `updatedAt` / `deletedAt` are hand-declared `dateTime` in
  every YAML.
- Two more properties per production-planning module — `production-order-header.startDate`/`endDate`
  and `production-order-position.startDate`/`endDate` — are reclassified from `date` to `dateTime`,
  because the services that write them stamp `new Date().toISOString()` (BR-PROD-HEADER-001/005,
  BR-PROD-POSITION-003/005 all say `NOW()`). `production-order-position` is regenerated for this
  reclassification alone; it owns none of the 22 migrated columns.
- `drizzle-kit` emits a type change as
  `ALTER TABLE ... ALTER COLUMN ... SET DATA TYPE <t> USING "<c>"::<t>;` (precedent:
  `backend/src/database/migrations/drizzle/20260705144001_gap-finder-fixes/migration.sql`).
- This repository does not pin the Postgres session timezone anywhere in its connection
  configuration.

## Goals / Non-Goals

**Goals:**

- One physical type per declared YAML type, so `date` and `dateTime` stop collapsing.
- A conversion of the 22 live columns that moves no row to a different day than the one its users see
  today.
- A regeneration of the 11 modules that adopts the column change and nothing else, plus the
  reclassification of the four production-planning `startDate`/`endDate` properties that turned out
  to be instants, not calendar days.

**Non-Goals:**

- Removing the frontend normalisers. They stay as defence against third-party data; their removal is
  a separate task in milestone m-10 (T-103 acceptance criterion 7).
- Touching the mapping of `dateTime` (303 properties), or any `*.module.yaml` beyond the two files
  that reclassify four properties from `date` to `dateTime`.
- CLI-driven regeneration of the frontend. The wire format and the generated TypeScript do not
  change, and `property-filters.ts` already routes `date` to a date-only picker; the two
  production-planning modules' frontend files are edited by hand for the reclassification (D7).
- Generalising the migration pattern into the `schema-migration-workflow` capability. This change
  converts a known set of columns; a durable rule about timezone-sensitive casts would be a separate
  architectural decision.

## Decisions

### D1 — The mapper changes, not the YAML; the handler only validates the day

The defect is a single entry in the generator's type map. Expressing it in YAML is impossible: the
YAML already says `date`, and the whole point is that the generator did not honour it. Fixing the
read in the handler would be the wrong layer — a `format()` added to strip the time would be a
workaround over a storage defect. `DateTypeHandler` validates that a write is a real calendar day
and passes it through unchanged, so what reaches the `date` column is exactly the day the client
sent.

This lands in `packages/cli` and is therefore **Framework mode** work, per HR-MODES-001: an upstream
generator bug is fixed in the generator, not worked around per handler.

**Alternative considered and rejected:** widening the biller calendar arithmetic to accept a
timestamp. That is the defensive-workaround shape HR-MODES-001 names, and it would leave the other
21 properties carrying the same latent defect.

### D2 — The cast is pinned to UTC, by hand, on the generated migration

`drizzle-kit` will emit `USING "<col>"::date`. A bare `::date` cast truncates in the Postgres
**session** timezone, which this repository does not pin. A row whose stored instant sits near local
midnight would therefore land on the neighbouring day, and which day it lands on would depend on the
connection that happened to apply the migration.

The cast is rewritten to `USING ("<col>" AT TIME ZONE 'UTC')::date` for all 22 columns. UTC is the
frame the frontend already reads these fields in (`utcDatePrefix`, used by both `toWireDate` and
`formatIsoDate`), so the conversion preserves the exact day users see today.

**Why hand-editing this `migration.sql` is safe.** The known failure mode is a hand-edited
`migration.sql` whose **shape** no longer matches its `snapshot.json`, which makes every subsequent
`drizzle-kit generate` produce phantom rename hints for the whole team. Here the shape is identical
either way: the snapshot records the target column type (`date`), and the `USING` clause is not part
of what the snapshot describes. Only the conversion expression changes, so the snapshot stays
accurate. This is verified, not assumed: `pnpm db:check` must exit 0 after the edit.

**Alternative considered and rejected:** a `--custom` migration written from scratch. It would avoid
touching generated SQL, but it would leave the snapshot out of step with the regenerated
`*.schema.ts` files, which is exactly the drift `db:check` exists to catch.

### D3 — Regeneration is per module, with `--force`, reconciled one file at a time

The 11 modules are regenerated individually with
`catalyst generate back module --name=<bc>/<module> --force`. Three measured hazards shape this:

- **Without `--force` the regen is a silent no-op** on every file whose hash diverged — it prints
  `[INFO] <file> exist` and skips. On modules anyone has ever touched, that is most of them, so the
  column change would simply not propagate.
- **`--force` turns every diverged file into an `.origin` pair.** Reconciliation is per file and per
  hunk, relevance first: adopt only the hunks that exist *because of* this change (the column
  declaration and the `pg-core` import set), reject template drift. `catalyst origin accept` over a
  directory is never used — a bulk accept previously adopted a barrel-import refactor that closed a
  require cycle and broke NestJS DI at boot while `tsc` compiled clean. The PostToolUse hook blocks
  that form. This is the HR-CODEGEN-001 path: generated files are edited in place and reconciled, not
  shadowed.
- **Three BC-scope files are rewritten with no `.origin` and no warning**, because the integrity lock
  is per module: `backend/src/@app/<bc>/<bc>.seed.ts` and the two frontend BC files. They appear only
  in `git status`. They are reverted unless a change in them provably belongs to this work; duplicate
  permission names in a seed kill the boot with Postgres 21000.

The regenerated `*.field-schema.ts` files keep their declarative cross-BC relation targets exactly as
emitted — named exception E1 of HR-BRIDGES-002; nothing about this change adds a behavioural cross-BC
dependency.

**Alternative considered and rejected:** hand-editing the 22 column declarations in the 10
`*.schema.ts` files that own them. It is a smaller, safer diff, but it makes the generated files
diverge from what the generator emits, so the next regen of any of those modules produces an
`.origin` for a change that was already applied. T-103 acceptance criterion 3 also asks for
regenerated modules.

### D7 — Two production-planning `startDate`/`endDate` pairs are reclassified, not migrated

`production-order-header.startDate`/`endDate` and `production-order-position.startDate`/`endDate`
were declared `type: date` before this change, so the regen in D3 would have converted them like the
other 22. Reading the services that write them shows they stamp `new Date().toISOString()` —
BR-PROD-HEADER-001 and BR-PROD-HEADER-005 stamp `header.startDate`/`endDate` with `NOW()`,
BR-PROD-POSITION-003 and BR-PROD-POSITION-005 do the same for `position.startDate`/`endDate` — so
these four hold an instant a service wrote, not a calendar day a user entered. Declaring them `date`
would silently truncate that instant on the next write.

The fix is a YAML reclassification to `dateTime`, not a migration: `dateTime` already emits the
timezone-bearing `timestamp` column these four columns already have (the same defect this whole
change fixes for the other 22 masked the distinction), so there is no live-column conversion to
generate for them. `production-order-header` still regenerates for its two genuinely-`date`
properties (`estimatedStartDate`, `estimatedEndDate`); `production-order-position` regenerates for
the reclassification alone and ends up with no `date`-typed column.

The frontend is not covered by any codegen for a type change on a hand-authored form or column
definition, so the picker (`au-date-picker` → `au-datetime-picker`), the wire helper (`toWireDate` →
`toWireDateTime`) and the table cell (`DateCell` `kind: 'dateTime'`, width 165) are edited by hand in
both modules' `-form.component.ts` (plus `production-order-position-form-embed.component.ts`) and
`.columns.ts` files.

**Alternative considered and rejected:** leaving the four properties `date` and accepting the
truncation. It would silently discard the time-of-day these services write on purpose, which is the
same class of defect this change exists to fix, just introduced by this change instead of found by
it.

### D4 — The custom-field satellite template's import list is fixed in the same change

`custom-field-value.ts` declares `valueDate` as `type: 'date'`, so the satellite template starts
rendering a `date` column. That template's `drizzle-orm/pg-core` import list is hard-coded and names
`timestamp`, which is there for `valueDate` alone. Left untouched, the emitted satellite schema would
reference an unimported `date` builder and import an unused `timestamp` — a broken file. The list
swaps `timestamp` for `date`.

No live `*_custom_field_value` table exists in this repository today (the only one,
`iam_tag_custom_field_value`, was dropped by migration
`20260728173835_drop-iam-tag-custom-field-value`), so this is a generator-correctness fix with no
data to migrate.

### D5 — Test strategy and runner

TDD is mandatory for this change (Complex tier). The runner for the generator work is
**`pnpm cli:test`** — `packages/cli` is deliberately not a pnpm workspace member, so
`pnpm --filter` does not reach it. Scope runs to the file under test where the harness allows it.

The failing tests come first, in this order:

1. `packages/cli/test/generator/domain/property-mappers.test.ts` — the `date` mapping assertion.
   Rewritten to expect the `date` column; it fails against the current `config.ts`.
2. `packages/cli/test/codegen/backend/custom-field-value-schema-template.test.ts` — the `valueDate`
   column assertion, plus an assertion that the rendered satellite imports `date` and not
   `timestamp`. It fails against the current template.

Only then does `config.ts` change. The regenerated module files and the migration SQL are **not**
TDD'd: they are CLI-generated output and hand-written DDL respectively, and the objective exemption
for `@aurora-catalyst-generated` files applies — the logic under test is the generator's, and that is
what tests 1 and 2 cover.

Behaviour at the database level is verified by evidence rather than by a unit test:
`pnpm db:query` against `information_schema.columns` for the 22 columns, and a billing run that
reaches the end (T-103 acceptance criterion 5).

### D6 — Documentation states the present state only

Four places currently assert the old storage. They are rewritten to describe the new one, with no
before/after narrative and no "previously this was…" — a documentation convention of this project:

- the `date` mapper comment in `config.ts` (today it justifies the timestamp as Sequelize parity);
- `frontend/src/@aurora/lib/to-wire-date.ts` and `format-iso-date.ts`, whose JSDoc names the
  `timestamptz` column and, in `to-wire-date.ts`, names a real `DATE` column as the pending deeper
  fix. **Prose only** — the functions and their behaviour are unchanged (acceptance criterion 7);
- the two `.eta` form templates that describe the defect as live, and the scaffold twins of the two
  frontend lib files under `packages/cli/src/templates/frontend/application/src/@aurora/lib/`, which
  carry the same JSDoc text and would otherwise drift from the live copies;
- `.claude/skills/catalyst-schema/SKILL.md`, which must state how `date` and `dateTime` now differ,
  so the next author picks the right type deliberately.

Editing a `SKILL.md` obliges a regeneration of `.claude/skills/REGISTRY.md` via the
`catalyst-update-skill-registry` skill.

## Risks / Trade-offs

- **The session-timezone cast silently moves rows to the neighbouring day** → the cast is pinned to
  UTC (D2), and the migration is reviewed as its own task with its own verification: all 22 `USING`
  clauses carry `AT TIME ZONE 'UTC'` before it is applied anywhere.
- **The regen adopts unrelated template drift as a rider** → per-file, per-hunk reconciliation;
  `catalyst origin accept` over a directory is never used (D3).
- **The regen silently rewrites the three BC-scope files** → they are inspected in `git status` and
  reverted unless the change provably belongs to this work; the seed is checked for duplicate
  permission names, which break the boot (D3).
- **Time-of-day data is destroyed and the migration is not reversible** → accepted deliberately for the
  22 migrated properties: they are calendar dates, and a time component in any of them is an artefact
  of the defect, not data anyone entered. This does NOT hold for the four production-planning
  `startDate`/`endDate` properties (D7): their time component is written on purpose by
  BR-PROD-HEADER-001/005 and BR-PROD-POSITION-003/005, which is exactly why they are reclassified to
  `dateTime` instead of migrated. Rollback of the 22-column migration is a redeploy of the previous
  build plus a `date` → `timestamptz` conversion that restores the type but not the discarded time, so
  the practical rollback is forward: fix and re-apply.
- **A worktree boot applies this migration to the shared dev database** → `DATABASE_MIGRATE_ON_BOOT`
  defaults to `true`, so booting the backend from this branch converts the shared dev columns before
  anyone has reviewed the migration. Do not boot the backend from this worktree until the cast has
  been reviewed.
- **The shared dev database still reflects the migration folder this change replaced** → an earlier
  attempt applied a 26-column migration (including the four now-reclassified properties) to the
  shared dev database, then that migration folder was deleted and replaced by the 22-column one. The
  dev database's `information_schema.columns` still reports the four reclassified columns as `date`,
  and its migration-history table still records the deleted folder's name. Reverting those four
  columns to `timestamp` there and reconciling the migration history remains a pending step (tasks.md
  5c).
- **Another `date` property is added between the regen and the merge** → the migration would miss it.
  Re-count `type: date` across `blueprint/**/*.module.yaml` immediately before opening the PR; the
  expected count is 22.

## Migration Plan

1. Generator change and its two tests land first; `pnpm cli:build` makes the change reachable by the
   `catalyst` binary (the global binary runs `packages/cli/dist/`, so "dist exists" is not "dist is
   current").
2. The 11 modules are regenerated one at a time and reconciled; two of them
   (`production-order-header`, `production-order-position`) also carry the YAML reclassification of
   `startDate`/`endDate` to `dateTime` (D7), with their frontend picker/wire-helper/column edits
   applied by hand.
3. `pnpm db:generate --name <name>` produces the migration from the regenerated `*.schema.ts` files.
4. The 22 `USING` clauses are rewritten to `("<col>" AT TIME ZONE 'UTC')::date`; `pnpm db:check` must
   exit 0 afterwards.
5. The migration is applied (boot with `DATABASE_MIGRATE_ON_BOOT` at its default, or `pnpm db:migrate`),
   and the 22 columns are read back from `information_schema.columns` with `pnpm db:query`. The
   shared dev database additionally needs the four reclassified columns reverted to `timestamp` and
   its migration history reconciled (pending, tasks.md 5c).
6. A billing run is exercised end to end to confirm acceptance criterion 5.

Rollback: revert the branch and redeploy. The column type is restored by a converse migration; the
discarded time-of-day component is not recoverable, which is why step 4 is reviewed before step 5.
