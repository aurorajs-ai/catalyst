# Tasks

Order matters throughout. Two sequencing rules that are not obvious and are easy to get wrong:

- The **navigation entry goes before the icons aggregator** — `biller-icons.providers.ts` is a full
  rewrite derived from `biller.navigation.ts`, so editing it first is undone by the next regen
  (design D5).
- The **seed constant is edited after the regen**, because its type
  (`BillerCreateTariffInput` from `@api/graphql`) only gains `code` when `tariff` is regenerated.

Scope every backend test run by an **anchored file-name pattern**, never by the word `biller`: this
worktree's path contains `biller`, so a `biller` pattern matches the whole repository path and runs
the entire backend suite (design D9).

Use the worktree's own CLI, never the `catalyst` on `PATH` (that is the published npm package):
`pnpm cli:build`, then `node packages/cli/bin/run.js generate …`.

## 1. Schemas (`blueprint/biller/`)

- [x] 1.1 Add `code` to `tariff.aurora.yaml` — `type: varchar`, `maxLength: 16`, `index: unique`, `nullable: false`, placed after `rowId` — and verify the generated index name `biller_tariff_code` is under 63 characters and the description is ONE logical line with no internal reference (a `description: |` block gets its lines joined without a space and reaches the GraphQL SDL and Swagger fused).
- [x] 1.2 Add `isActive` to `tariff.aurora.yaml` — `type: boolean`, `nullable: false`, `defaultValue: true`, placed after `validTo` — and verify the description states that clearing it deactivates the plan without deleting it or detaching its devices.
- [x] 1.3 Rewrite `tariff.aurora.yaml`'s module `description` so it states the tariff-is-the-plan semantics (a named, coded, priced plan several devices may share; discount already included in the price) while keeping the existing seeding sentence, and verify it is a single logical line.
- [x] 1.4 In `device.aurora.yaml`, set `tariffId` to `nullable: false`, rewrite its description to drop the "a device may carry no tariff" clause, and verify `type: date` is still used for every calendar date in the file (never `dateTime`).
- [x] 1.5 Remove the `promotions` relationship property from `device.aurora.yaml` and verify no property of any biller YAML still references `BillerPromotion` or `biller/promotion` (`grep -rn "Promotion\|promotion" blueprint/biller/*.aurora.yaml` returns nothing).
- [x] 1.6 Delete `blueprint/biller/promotion.aurora.yaml`, `blueprint/biller/.locks/back/promotion.lock.json` and `blueprint/biller/.locks/front/promotion.lock.json`, and verify the six remaining YAMLs and their twelve lock files are the only ones left.
- [x] 1.7 Validate the two edited YAMLs against the published Aurora JSON schema (`aurora-1.3.json` or later, per `catalyst-cli` → `references/schema-versioning.md`) and verify both pass with no warnings.

## 2. Delete the promotion module by hand

- [x] 2.1 Delete `backend/src/@api/biller/promotion/` and `backend/src/@app/biller/promotion/` and verify `find backend/src -path "*biller/promotion*"` returns nothing.
- [x] 2.2 Delete `frontend/src/app/domains/admin/apps/biller/promotion/` and verify `find frontend/src -path "*biller/promotion*"` returns nothing.
- [x] 2.3 Remove the `./promotion` import and the three `...BillerPromotion*` spreads from `backend/src/@app/biller/index.ts`, and verify the three exported arrays now list six modules each.
- [x] 2.4 Remove the `billerPromotionTable` import, its `billerSchema` key and its relations block from `backend/src/@app/biller/biller.relations.ts`, and verify no relation of another aggregate still points at it.
- [x] 2.5 Remove the whole `/* #region biller.promotion */ … /* #endregion biller.promotion */` block from `backend/src/@app/biller/biller.seed.ts`, and verify no permission `name` in the file appears twice (two rows sharing a `name` in the single `INSERT … ON CONFLICT` kills the boot with Postgres `21000`) — scope the check to the `permissions` array, not a bare `grep 'name:'`.
- [x] 2.6 Remove the `./promotion` import and its controller/resolver spreads from `backend/src/@api/biller/biller.module.ts`, keeping the hand-added `BillerTariffSeeder` provider and its comment untouched, and verify the module still lists six controller groups and six resolver groups.
- [x] 2.7 Remove the `BillerPromotionFieldSchema` import and its `BillerPromotion` registry entry from `backend/src/@config/drizzle/aurora-field-schemas.ts`, and verify the registry's own spec (`aurora-field-schemas.spec.ts`) still passes — the registry is hand-maintained and the generator's patcher is additive only, so nothing else removes this entry.
- [x] 2.8 Remove the `Promotions` `NavItem` from `frontend/src/app/domains/admin/apps/biller/biller.navigation.ts` and verify the `items` array now holds six entries.
- [x] 2.9 Remove the promotion resolver import and the three promotion routes from `frontend/src/app/domains/admin/apps/biller/biller.routes.ts`, and verify no route still lazy-loads a deleted component.
- [x] 2.10 Remove `lucidePercent` from `frontend/src/app/domains/admin/apps/biller/biller-icons.providers.ts` (both the import and the object key) and verify every remaining icon is still referenced by `biller.navigation.ts` — this file is regenerated from the navigation file, so run it AFTER 2.8.
- [x] 2.11 Remove the `promotion` key block from `frontend/public/i18n/biller/es.json` and `en.json`, and the `Promotions` key from `frontend/public/i18n/navigation/es.json` and `en.json`, and verify both bundle pairs stay valid JSON with matching key sets.

## 3. Regenerate the six surviving modules

- [x] 3.1 Run `pnpm cli:build` and verify it exits 0 — the `catalyst` on `PATH` is a symlink that runs `packages/cli/dist/`, and "dist exists" is not "dist is current"; a stale `dist` silently reverts recent generator features.
- [x] 3.2 Regenerate the backend for all six modules with `node packages/cli/bin/run.js generate back module --name=biller/<module> --force` (customer, tariff, device, transit, service, charge), in one session, and verify the closing line's `.origin` count is recorded before moving on.
- [x] 3.3 Regenerate the frontend for the same six modules with `node packages/cli/bin/run.js generate front module --name=biller/<module> --force`, in the same session, and verify the `.origin` count is recorded.
- [x] 3.4 Reconcile the `.graphql` `.origin` files FIRST, one file at a time, and verify `pnpm back:graphql:types` then succeeds — a pending `.origin.graphql` is read by the NestJS type loader as a duplicate schema and fails type generation with an error that names the duplicated type, not the file.
- [x] 3.5 Reconcile every remaining `.origin` file with `catalyst origin list --json` → `catalyst origin diff <path>` → decide per hunk (relevance before authorship, per `catalyst-cli` → `references/origin-conciliation.md`), and verify `catalyst origin list` is empty at the end. Never run `catalyst origin accept` over a directory — the PostToolUse hook blocks it, because a bulk accept once adopted a barrel-import rewrite that broke NestJS DI at boot while `tsc` stayed green.

## 4. Audit the bounded-context-scoped files

- [x] 4.1 Read `git diff` over `@app/biller/index.ts`, `@app/biller/biller.relations.ts`, `@app/biller/biller.seed.ts`, `@api/biller/biller.module.ts`, `@api/biller/biller.seeder.ts`, `@config/drizzle/aurora-field-schemas.ts`, `biller.navigation.ts`, `biller.routes.ts`, `biller-icons.providers.ts`, `apps/biller/index.ts` and the four i18n bundles, and verify that every change belongs to this work — the AST patchers write in place, with no `.origin` and no warning, whether or not a lock covers the file.
- [x] 4.2 Verify specifically that the regen did NOT revive the `Promotions` navigation entry, re-add `lucidePercent`, re-append a `biller.promotion.*` permission block, or drop the hand-added `BillerTariffSeeder` provider from `biller.module.ts`. For any revived line, check `git log -S '<the added line>'` before accepting it.
- [x] 4.3 Verify `backend/src/@api/graphql.ts` no longer declares any `BillerPromotion*` type, input or enum (`grep -c "BillerPromotion" backend/src/@api/graphql.ts` returns 0).

## 5. Database migration

- [x] 5.1 Run `pnpm db:generate --name simplify-biller-tariff-model` and verify exactly one migration folder is created with both `migration.sql` and `snapshot.json`. If it exits 2 with hints, feed the printed JSON back through `--hints` and never answer "create" where a rename preserves data; the exit is not an interactive prompt.
- [x] 5.2 Read `migration.sql` end to end and verify it contains exactly the intended DDL — `DROP TABLE biller_promotion`, `ADD COLUMN` for `biller_tariff.code` and `.is_active` with a unique index on `code`, and `ALTER COLUMN tariff_id SET NOT NULL` on `biller_device` — with no unexpected table, no unexpected index rename, and no index name over 63 characters or colliding with an existing one (Postgres index names are unique per schema, not per table).
- [x] 5.3 Hand-add a leading `DELETE FROM "biller_tariff";` statement to `migration.sql`, with a comment explaining why (design D7): `ADD COLUMN … NOT NULL` with no default and `SET NOT NULL` are both rejected by Postgres on a populated table, and the table holds only disposable seeded demo rows with no `code` to backfill. This is DML — it changes no schema, so `snapshot.json` needs no regeneration. Verify the statement runs first (before the `DROP TABLE`/`ADD COLUMN` lines) so it empties the table before the `NOT NULL` columns are added, and that `BillerTariffSeeder` (group 6) recreates both defaults immediately after boot — the deletion is safe only because of that.
- [x] 5.4 Apply with `pnpm db:migrate` (or let the boot runner apply it) and verify it exits 0 and the migration is recorded in `drizzle.__drizzle_migrations`. Verified: row `id=35`, `name=20260904195613_simplify-biller-tariff-model`, `applied_at=2026-09-04T20:16:58.722Z`. Know that worktrees share the dev database and `DATABASE_MIGRATE_ON_BOOT` defaults to `true`, so this migration reached the shared database as soon as this worktree booted the branch.
- [x] 5.5 Run `pnpm db:check` and verify it exits 0 (no drift, no ambiguity) — this is what `schema-drift-check` runs on the PR. Verified: `[db:check] Sin drift: *.schema.ts está alineado con el snapshot.`, exit 0.

## 6. Default tariff seed (TDD — test first)

- [x] 6.1 TDD RED — add to `backend/src/@app/biller/shared/services/biller-tariff.seeder.spec.ts` the assertions that the seeded `ANNUAL` default carries `feeAmount` `15.00`, the `PAY_PER_USE` default carries `2.00`, and the two defaults carry distinct non-empty `code` values. Verify the new assertions FAIL against the current seed (`120.00`, no `code`) with `pnpm --filter aurora-back test -- --testPathPatterns 'biller-tariff\.seeder\.spec\.ts$'` before writing any implementation. The existing spec asserts only the seeder's mechanism and never an amount, so without this step the change is invisible to the suite.
- [x] 6.2 TDD GREEN — change `BILLER_DEFAULT_TARIFFS` in `biller-tariff.seed.ts`: annual `15.00`, pay-per-use `2.00`, one distinct `code` each, `isActive: true`, keeping both fixed ids unchanged, and update the constant's JSDoc to state where the figures come from. Verify the scoped spec now passes in full (all previous mechanism tests included).
- [x] 6.3 Verify `BillerTariffSeeder` itself is unchanged — presence still decided per default against the fixed id, existing rows never overwritten, log-and-continue on failure (the contract BR-BILLER-004 documents, which this change keeps).
- [x] 6.4 Document in the task notes how a developer refreshes a database that still holds the old `120.00` row: delete that tariff row so the next boot re-creates it at `15.00`, or edit the amount from the tariff panel. Verify the change contains no code that rewrites an existing row.

## 7. Build, boot and sweep

- [x] 7.1 Run `pnpm --filter aurora-back build` and verify it exits 0 with no unresolved reference to the deleted module.
- [x] 7.2 Run `pnpm --filter aurora-back test` (full backend suite once) and verify it is green — a scoped run cannot prove the deletion left no broken import elsewhere.
- [x] 7.3 Boot the backend and verify the NestJS DI graph resolves: no `Nest can't resolve dependencies`, no Postgres `21000` from duplicated permissions, and the tariff seeder logs its two defaults on a fresh database. A green `nest build` does not detect a DI cycle — only a boot does. Verified: `BillerModule dependencies initialized` logged, no `undefined` paramtype anywhere in the log, no `promotion` mention anywhere, `BillerTariffSeeder` logged both `"Tarifa anual"` (`ANNUAL-STD`, `15.00`) and `"Tarifa por uso"` (`PAY-PER-USE-STD`, `2.00`) on the table the migration's `DELETE` left empty. A second boot immediately after logged nothing from `BillerTariffSeeder` and the row count stayed at exactly 2 — no duplication.
- [x] 7.4 Run `pnpm --filter aurora-front build` and verify it exits 0. Do NOT use `tsc --noEmit` as the gate: it compiles zero files in this frontend and reports success regardless.
- [x] 7.5 Verify `frontend/src/app/aurora.types.ts` (regenerated by the `prebuild` `graphql:types` step) declares no `BillerPromotion*` type.
- [x] 7.6 Sweep for orphans across the whole repository with `grep -rin --hidden "promotion" blueprint backend/src frontend/src frontend/public` and verify every remaining hit belongs to another bounded context (`business-partner-portal` invoice fields) or to the derogated business-rule file — `rg`/`grep` skip dot-directories without `--hidden`, and `blueprint/biller/.locks/` is one.
- [ ] 7.7 Open the panel and verify the `Facturador` section lists six entries, the device form requires a tariff, the tariff form offers code and active flag, and no raw `biller.*` or `navigation.*` translation key renders on screen.

## 8. Documentation and mirrors

- [x] 8.1 Update `blueprint/biller/CONTEXT.md`: six modules in the table, the `promotion` row removed, the `tariff` row rewritten to the plan semantics, the `device` row's "optional tariff assignment" corrected, the "seven aggregates" wording in Purpose corrected, and the Key Design Decisions section marking archived D2 as superseded by this change's D1/D2 and D10's promotion example removed. Verify no sentence still describes a promotion aggregate.
- [x] 8.2 Regenerate the CLI scaffold mirror with `node scripts/packager/publish.mjs` and commit the result. Verify `git status` shows changes only under `packages/cli/src/templates/{backend,frontend,monorepo}` (never under `templates/codegen/`, which is hand-written CLI source), and that `scripts/packager/backend/application.mjs` needed no edit — it already strips `BillerModule` at lines 152-154, verified.
- [x] 8.3 Verify the mirror's `@config/drizzle/aurora-field-schemas.ts` lost its `BillerPromotion` entry and the mirror carries the new migration folder, so `cli-template-drift-check` would pass.

## 9. Verification gates (run in FRESH context, not by the implementer)

- [x] 9.1 SPEC CONFORMITY — a read-only verifier (Read/Grep/Glob plus Bash for scoped tests; it never edits code) walks EVERY requirement and scenario in `specs/biller-master-data/spec.md` and `specs/biller-crm-panel/spec.md` and classifies each as implemented, partial or missing, citing evidence as `file:line` plus the covering test. Checked boxes in this file are self-reported and are NOT evidence. Any partial or missing requirement goes back to implementation BEFORE the defect-review gate runs.
- [x] 9.2 FINAL VERIFICATION — `judgment-day` (blind dual review → fix → re-judge), invoked by the orchestrator in fresh context, never by the implementer. This is a Complex change (an aggregate removed, a mandatory foreign key, a destructive migration, and edits across two stacks plus the tooling mirror). The review must judge TEST QUALITY, not just presence: for the new seed assertions, ask "would this fail if the amount were wrong?".
- [x] 9.3 No `/security-review` task is scheduled, and that is deliberate: the diff touches no authentication or authorization path, no guard, no `@Auth`/permission wiring semantics, no secret or SOPS configuration, no new public endpoint, no upload, no raw query and no crypto/token/session handling. Permissions change only by one generated block leaving a seed array. Verify this still holds against the final diff before closing the gate; if it does not, run `/security-review` in fresh context BEFORE 9.2.

## 10. After `/opsx:archive`

- [x] 10.0 Hand-correct the two main-spec `## Purpose` preambles — `openspec archive` (and the
      `openspec-sync-specs` skill it uses) leaves a main spec's existing `## Purpose` alone even
      when a delta spec would say otherwise, so neither delta spec in this change carries a
      `## Purpose` block and the sync will not touch these sentences on its own.
  - In `openspec/specs/biller-master-data/spec.md`, replace:
    "Defines the master data model of the `biller` bounded context: the seven aggregates that hold the
    customers, devices, transits, one-off services, tariffs, promotions and one-off charges of the
    Bip&Drive invoicing proof of concept, together with the invariants that the later import, billing
    and invoicing changes rely on."
    with:
    "Defines the master data model of the `biller` bounded context: the six aggregates that hold the
    customers, devices, transits, one-off services, tariffs and one-off charges of the
    Bip&Drive invoicing proof of concept, together with the invariants that the later import, billing
    and invoicing changes rely on."
  - In `openspec/specs/biller-crm-panel/spec.md`, replace:
    "Defines the simulated CRM face of the biller panel: the screens an operator uses to keep the
    master data that feeds the invoicing cycle — customers, devices, tariffs, promotions and one-off
    charges — plus read access to the transits and services loaded from the source file."
    with:
    "Defines the simulated CRM face of the biller panel: the screens an operator uses to keep the
    master data that feeds the invoicing cycle — customers, devices, tariffs and one-off
    charges — plus read access to the transits and services loaded from the source file."
  - Verify neither file's Purpose still mentions "seven" or "promotions" afterward.

- [x] 10.1 Run `/business-rules:promote` and verify it derogates BR-BILLER-002 in `blueprint/biller/business-rules/promotion.md` (state → `derogated`, `Origen` naming the replacement, a `### Derogación` section appended, the file kept and the identifier never reused) and scaffolds the two rules declared in the proposal on `biller/tariff` and `biller/device` with `state: proposed` and `[VERIFICAR]` markers.
- [x] 10.2 Write the Spanish bodies of the two scaffolded rules (Enunciado, Casos exhaustivos, Implementa, Tests), ask the user to confirm each, then flip `state: proposed` → `active`. Verify no `[VERIFICAR]` marker is left in a section header.
- [x] 10.3 Refresh the in-place, non-semantic edits owed on the two `mantiene` rules: `last_updated` on BR-BILLER-001 and BR-BILLER-004, and their `### Reglas relacionadas` pointers to BR-BILLER-002 (now derogated, replaced by the new tariff rule). Verify neither rule's `Enunciado` nor any row of its case table is edited — a semantic edit would require derogation instead.
- [x] 10.4 Run `pnpm br:generate && pnpm br:validate` and verify both exit 0 before committing. Do not add a `/harness-rules:promote` task — no such lifecycle exists; this change records COMPLY against the existing harness catalog and derogates no harness rule.
