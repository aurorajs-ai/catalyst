> **Test strategy:** this is a behavior-preserving move, so it is exempt from TDD (design.md D2).
> No new logic is written. The existing suite is the behavior guard: the 13 unit specs, run with
> `pnpm --filter aurora-back test`, and the acceptance suite `state-machine-capability`. A spec
> whose ASSERTION must change to pass is a regression to fix, not an update to make. Only renames
> of imports, identifiers and expected keys are allowed.
>
> **Rename map:** design.md D1. Apply it to every moved file and to nothing else.

## 1. Baseline

- [x] 1.1 Record the green baseline before touching anything. Run `pnpm --filter aurora-back test`
      and note the pass count. Run `pnpm db:query` to count the rows of the six
      `tools_state_machine_*` tables and the `tools.stateMachine%` permissions and role links
      (expected on dev: 1/6/6/6/0/0 and 36/36). Write both into the task notes.
- [x] 1.2 Run `pnpm cli:build`, so the global `catalyst` binary runs the current generator. Verify
      that `dist/` is newer than `packages/cli/src/`.

## 2. YAML: create `blueprint/automation`, empty `blueprint/tools`

- [x] 2.1 `git mv` the five `blueprint/tools/state-machine-*.aurora.yaml` to `blueprint/automation/`.
      Apply the rename map to `boundedContextName`, every `aggregateName`/`modulePath` that points
      at a state-machine module (the `iam/role` targets stay), the pivot's `boundedContextName`,
      the `indexName` (`automation_state_machine_transition_edge`), the `excludedFiles` paths, and
      the `tools` mentions in descriptions. Verify that
      `rg -n "tools" blueprint/automation/*.aurora.yaml` returns nothing.
- [x] 2.2 Delete the 10 `blueprint/tools/.locks/{back,front}/state-machine-*.lock.json`. Verify that
      `git ls-files blueprint/tools | rg state-machine` returns nothing.
- [x] 2.3 Write `blueprint/automation/CONTEXT.md`: its purpose (the workflow capability: the state
      machine now, the rules engine in T-134), the six-module table and the "State machine
      capability" section moved from `blueprint/tools/CONTEXT.md` with automation names, and its
      dependencies (`iam` role through the declarative pivot; used by `fixture`). Remove those rows
      and that section from `blueprint/tools/CONTEXT.md`, together with its `Uses: iam` dependency and
      the state-machine mention in its Purpose. Verify that
      `rg -n -i "state.machine" blueprint/tools/CONTEXT.md` returns nothing.
- [x] 2.4 In `blueprint/fixture/stateful-item.aurora.yaml`, point `stateId` to
      `automation/state-machine-state` / `AutomationStateMachineState`, and update
      `blueprint/fixture/CONTEXT.md` (the three `tools` mentions, including
      `TOOLS_STATE_MACHINE_TRANSITIONER`). Verify with `rg -n "tools" blueprint/fixture`.

## 3. Backend: generate `automation`, overlay the carried code (design D2)

- [x] 3.1 Run `catalyst generate back module --name=automation/<m>` for `state-machine-machine`,
      `-category`, `-state`, `-transition` and `-history`, in that order. The transition run also
      emits the pivot. Verify that `automation.seed.ts` has exactly 36 unique `automation.stateMachine*`
      names, that the regen-review hook reports no duplicate, and that
      `@api/automation/automation.module.ts` exists and is imported by `app.module.ts`.
- [x] 3.2 Overlay: for every generated file under `@app/automation/state-machine-*` and
      `@api/automation/state-machine-*` that has a `tools` counterpart, overwrite it with the
      counterpart passed through the rename map. Review `git diff` against the fresh output file
      by file: keep the carried customizations (guards, `excludedFiles` absences), and record any
      template drift in the notes without adopting it. Verify that each of the 118 + 114 `tools`
      files maps to exactly one `automation` file (a scripted count, written into the notes).
- [x] 3.3 `git mv` plus the rename map for the hand-written files with no generated counterpart:
      the 5 handler specs, the 6 `domain/index.ts`,
      `@app/tools/shared/functions/tools-state-machine-bad-request.function{,.spec}.ts` into
      `@app/automation/shared/functions/` (two barrels, `functions/index.ts` and `shared/index.ts`),
      the 20 files of `@bridges/tools/state-machine/` into `@bridges/automation/state-machine/`,
      and the 3 bridge providers into `@bridges/providers/automation-state-machine-*.bridge.ts`.
      Update `@bridges/providers/index.ts`. Verify that `rg -n "tools" backend/src/@bridges/automation`
      returns nothing.
- [x] 3.4 Wire zero-leak (design D4). Register and export the three
      `AutomationStateMachine*Adapter` in `AutomationModule`, and remove them from `ToolsModule`.
      In `bridges.module.ts`, import `AutomationModule`, the renamed bridges and the
      `AUTOMATION_STATE_MACHINE_*` tokens from `@bridges/automation/state-machine/index.js`.
      Verify with `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json`.
- [x] 3.5 Move the 11 backend error keys from `i18n/{en,es}/tools.json` to the new
      `i18n/{en,es}/automation.json` under `error.stateMachine*`. Verify that every
      `automation.error.stateMachine*` string in `backend/src` has a key in both files, and that
      `tools.json` holds no `stateMachine` key.
- [x] 3.6 Delete the `tools` side: `@app/tools/state-machine-*`, `@api/tools/state-machine-*`,
      `@bridges/tools/state-machine/`, the old bridge providers, the state-machine blocks of
      `tools.seed.ts` (36 entries), `tools.relations.ts`, the `@app/tools/index.ts` barrel,
      `@app/tools/shared/functions/index.ts`, and the controllers, resolvers and imports in
      `tools.module.ts`. Verify that
      `rg -n -i "statemachine|state-machine" backend/src/@app/tools backend/src/@api/tools backend/src/@bridges/tools`
      returns nothing.
- [x] 3.7 Clean up the assembly points the CLI does not prune. In
      `@config/drizzle/aurora-drizzle-schema.ts`, remove the `toolsStateMachine*` entries from
      `crossBcRelations` and from the override blocks, and keep the generated
      `automationStateMachine*` ones. Do the same in `@config/drizzle/aurora-field-schemas.ts`.
      Hidden step 2: add `automationSchema` to `perBcSchemas`, and re-key the three
      `CROSS_BC_INVENTORY` entries in `aurora-drizzle-schema.spec.ts` and the field-schema spec.
      Verify that `pnpm --filter aurora-back test -- aurora-drizzle-schema aurora-field-schemas`
      passes and that `CROSS_BC_INVENTORY` still has 22 entries.

## 4. Backend: re-point the `fixture` consumer

- [x] 4.1 Run `catalyst generate back module --name=fixture/stateful-item --force`. Reconcile each
      `.origin` file by file, with `catalyst origin diff <path>` and then `accept` or `reject`
      (never a directory). Adopt only the `tools`→`automation` hunks, and keep the create and
      transition handlers' customizations. Revert any change to `fixture.seed.ts`,
      `fixture.navigation.ts` or `fixture-icons.providers.ts` that does not belong to the move.
      Verify with `catalyst origin list backend/` (empty).
- [x] 4.2 Apply the rename map to the six fixture files that import the port: the registration
      provider, the create and transition handlers, and their specs. Verify that
      `rg -n "@bridges/tools|TOOLS_STATE_MACHINE|IToolsStateMachine" backend/src` returns nothing.
- [x] 4.3 Regenerate the GraphQL typings (`pnpm back:graphql:types`). Verify that `@api/graphql.ts`
      carries `AutomationStateMachine*` and no `ToolsStateMachine*`.
- [x] 4.4 Backend gate. Run `pnpm --filter aurora-back test`: the pass count must equal the 1.1
      baseline, and the only spec diffs allowed are renames. Run `pnpm back:lint` (the HR-BRIDGES-002
      boundaries must be clean). Verify with
      `rg -n -i "tools.?state.?machine|tools_state_machine|tools\.stateMachine" backend/src backend/test`
      (no hits outside `database/migrations/drizzle/`).

## 5. Database migrations (design D3, D5)

- [x] 5.1 Generate the rename migration: run `pnpm db:generate --name move-state-machine-to-automation < /dev/null`
      to print the expected hints, then repeat it with `--hints` answering `"type":"rename"` for the
      six table pairs (and for any index pair it asks about). Verify that the SQL has six
      `ALTER TABLE … RENAME TO` statements and no `DROP TABLE` or `CREATE TABLE`.
- [x] 5.2 Append six `ALTER SEQUENCE IF EXISTS "tools_state_machine_<t>_row_id_seq" RENAME TO "automation_state_machine_<t>_row_id_seq"`
      statements to that `migration.sql` (the pivot has no sequence). Verify with `pnpm db:check`
      (no drift).
- [x] 5.3 Generate the purge migration: `pnpm db:generate --name purge-tools-state-machine-permissions --custom`.
      Write the SQL following `20260929083952_purge-bpp-sales-invoice-rows`: `iam_permission_role`
      first, then `iam_permission` `LIKE 'tools.stateMachine%'`, with a comment recording the
      measured counts. Verify with `pnpm db:check`.
- [x] 5.4 Apply and measure: run `pnpm db:migrate`, then use `pnpm db:query`. Verify that the six
      `automation_state_machine_*` tables hold the 1.1 counts, that no `tools_state_machine_*`
      table and no `tools_state_machine_*_row_id_seq` sequence exists, and that 0 `tools.stateMachine%`
      permissions and 0 links remain. Record the numbers in the notes.

## 6. Frontend

- [x] 6.1 Run `catalyst generate front module --name=automation/<m>` for the five modules. Verify
      that `admin/routes.ts`, `navigation-data.ts` and `nav-main.ts` carry `automation`, and that
      `automation.navigation.ts` has 5 entries with `automation.stateMachine*.access` permissions.
- [x] 6.2 Overlay, as in 3.2: for each of the 63 `apps/tools/state-machine-*` files, overwrite its
      generated `apps/automation/state-machine-*` counterpart with the renamed version, so the T-221
      hand removals come along (no `/new` route, "new" button or create mutation for machine,
      category and history). Verify that
      `rg -n "state-machine-.*/new" frontend/src/app/domains/admin/apps/automation/automation.routes.ts`
      lists only `state-machine-state/new` and `state-machine-transition/new`, as `tools.routes.ts`
      does today, and review the diff file by file.
- [x] 6.3 Move the i18n. The five module blocks and the 13 `error.stateMachine*` keys go from
      `public/i18n/tools/{en,es}.json` to `public/i18n/automation/{en,es}.json`. Add the BC title
      key (`Automation`) to `public/i18n/navigation/{en,es}.json`. Hidden step 1: add the 7
      relation-column keys listed in design.md Context, plus `fixture.stateful-item.StateMachineState`.
      Verify that every `translate('automation.…')` and `translate('fixture.stateful-item.…')` key in
      the `*.columns.ts` files exists in both languages (a scripted check, written into the notes).
- [x] 6.4 Run `catalyst generate front module --name=fixture/stateful-item --force` and reconcile
      its `.origin` files one by one, as in 4.1.
- [x] 6.5 Delete `apps/tools/state-machine-*`, and remove the five state-machine entries from
      `tools.routes.ts`, `tools.navigation.ts` and `tools-icons.providers.ts` (keep the icons
      another tools module still uses). Regenerate `aurora.types.ts` (`pnpm front:graphql:types`).
      Verify that `rg -n -i "statemachine|state-machine" frontend/src/app/domains/admin/apps/tools frontend/public/i18n/tools`
      returns nothing.
- [x] 6.6 Frontend gate: `pnpm front:build` and `pnpm front:test` pass.

## 7. Business rules (design D7)

- [x] 7.1 `git mv blueprint/tools/business-rules/state-machine.md blueprint/automation/business-rules/state-machine.md`.
      Update the frontmatter (`bounded_contexts: [automation]`, `aggregates: automation/…`,
      `paths` pointing at `blueprint/automation/`, `@app/automation/` and `@bridges/automation/`),
      every `Implementa`/`Tests` path and line, and the quoted identifiers (error keys, tokens,
      port path, interfaces). Re-identify the rules as `BR-AUTOMATION-STATE-MACHINE-001..007`,
      including their cross-references, and add the former id plus T-224 to each `Origen` row.
      Verify with `pnpm br:generate && pnpm br:validate` (exit 0).
- [x] 7.2 Verify that `pnpm br:validate:citations` is clean and that
      `rg -n "BR-TOOLS-STATE-MACHINE" -- ':!openspec/changes/archive'` has no hits outside the
      generated index.

## 8. Docs, skills and specs

- [x] 8.1 Update the state-machine section and the description of
      `backend/.claude/skills/catalyst-tools/SKILL.md` to the automation tokens, paths and BC
      (design D8). Then invoke `catalyst-update-skill-registry`, and verify that `REGISTRY.md`
      changes only in the `catalyst-tools` line.
- [x] 8.2 Update the `## Purpose` of `openspec/specs/state-machine-consumer/spec.md` (it names
      `tools`). Verify that `rg -n "tools" openspec/specs/state-machine*/spec.md` returns only the
      `BR-TOOLS-CUSTOM-FIELD-004` citation.

## 9. Packager (design D9)

- [x] 9.1 In `scripts/packager/backend/application.mjs`, add `'!src/@bridges/automation'` and
      strip `AutomationModule` from `app.module.ts` and `bridges.module.ts` (`removeImport` plus
      `removeDecoratorProperty`), together with the three state-machine bridges and tokens.
      Remove the `@bridges/tools/state-machine/index.js` entry from `KNOWN_UNRESOLVABLE`. Verify
      that `pnpm test:packager` passes.

## 10. Verification gates

- [x] 10.1 The owner runs the acceptance suite by hand, because the shared database blocks
      sub-agents: `pnpm --filter aurora-back test:e2e -- state-machine-capability`. The result goes
      in the notes, and it must be the same scenarios green as before, with no assertion change.
- [x] 10.2 SPEC CONFORMITY, in FRESH context, by a READ-ONLY verifier that is not the implementer.
      Walk every requirement and scenario of `specs/state-machine/spec.md` and
      `specs/state-machine-consumer/spec.md`, classify each as implemented, partial or missing
      with evidence (file:line plus the covering test or `db:query` output), and send every
      partial or missing one back to implementation before 10.3.
- [x] 10.3 `/security-review` over the change's diff, in FRESH context, not by the implementer.
      It covers the renamed `@Auth` permission wiring, the moved public endpoints and the raw SQL
      purge. Fix the confirmed findings before 10.4.
- [x] 10.4 `judgment-day` (two blind judges, then orchestrator-verified findings, a fix, and one
      scoped re-judge), plus `/code-review high`, because the diff touches `packages/` (the
      mirror) and `scripts/packager/`. Checklist: the four acceptance criteria of T-224 and "no
      assertion changed in any moved spec".
- [x] 10.5 Last step before the push. Run `node scripts/packager/publish.mjs`, check that
      `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo`
      shows only the expected changes, then run `pnpm test:packager` and `pnpm cli:test`, and
      commit the mirror in the same step as the push. Re-run this after ANY later write, including
      a pre-commit `br:generate`.
- [x] 10.6 PR note (Spanish): after deploy, `automation.access` and the `automation.stateMachine*`
      permissions (37 in all) must be granted by hand to the roles that held the `tools` ones (dev:
      `Administrator`, 36 links purged). Without `automation.access` the Automation menu stays hidden.

## Notes

- 1.1 Baseline (2026-09-30, before any change): `pnpm --filter aurora-back test` = 301 test files
  passed, 2726 tests passed. Dev DB rows: machine 1, category 6, state 6, transition 6,
  transition_role 0, history 0; `tools.stateMachine%` permissions 36, role links 36.
- 1.2 `pnpm --dir packages/cli install` then `pnpm cli:build`. `packages/cli/dist` mtime
  (1790800116) is newer than `packages/cli/src` (1790791530). The generator is run from this
  worktree with `node packages/cli/bin/run.js` (version 2.0.0).
- 2.2 `git ls-files blueprint/tools | rg state-machine` lists only `blueprint/tools/business-rules/state-machine.md`,
  which belongs to group 7 (no YAML or lock remains). 2.4: `rg -n "tools" blueprint/fixture` leaves only the
  custom-field port line in `blueprint/fixture/CONTEXT.md` (it names `tools` legitimately); the
  state-machine mentions were more than three and all moved to `automation`.
- 3.1 `automation.seed.ts` holds 36 unique `automation.stateMachine*` permission names, no duplicate.
  `@api/automation/automation.module.ts` exists and `AutomationModule` is imported in `app.module.ts`.
  Generator run with `--noGraphQLTypes`; typings regenerated once in 4.3.
- 3.2 File-mapping count: 118 `@app/tools/state-machine-*` files map 1:1 to 118 distinct
  `@app/automation/...` paths (113 have a generated counterpart and were overlaid; the other 5 are the
  hand-written handler specs, created by the same rename). 114 `@api/tools/state-machine-*` files map
  1:1 to 114 generated `@api/automation/...` files (all overlaid). Scripted with the rename map of
  design D1 (paths and content). Generated `automation` files NOT mapped from `tools`: the five
  BC-scope files (`index.ts`, `automation.seed.ts`, `automation.relations.ts`, `automation.module.ts`,
  `automation.seeder.ts`).
  Template drift: none. After the rename, 201 of the 227 overlaid generated files were byte-identical
  to the fresh output. The other 26 differed only by (a) Prettier line wrapping caused by the longer
  names (formatting, not drift), (b) import order (Prettier organize-imports), and (c) the five carried
  guard handlers (state create/update/delete, transition create/update) plus `automation.module.ts`
  (zero-leak wiring, 3.4). Two files whose only difference was wrapping (the transition repository, the
  state `.graphql`) were replaced by the generator output. No hunk adopted from the templates.
- 3.3 Moved by `git mv` plus the rename map: 20 bridges files, 3 bridge providers, the
  `automation-state-machine-bad-request` function and its spec. New barrels
  `@app/automation/shared/{index,functions/index}.ts`; `@app/tools/shared/functions/index.ts` deleted
  (empty), `@app/tools/shared/index.ts` keeps only `types`. The function's `translation` prefix and its
  spec test title were renamed by hand (`tools.error.${key}` is outside the regex of the map).
- 3.5 11 keys moved to `i18n/{en,es}/automation.json`. Scripted check: every `stateMachine*` key used
  by `automationStateMachineBadRequest` or `automation.error.*` exists in both files; `tools.json` has
  no `stateMachine` key.
- 3.7 `CROSS_BC_INVENTORY` keeps 22 entries (re-keyed). `automationSchema` added to `perBcSchemas`.
- 4.1 Regen of `fixture/stateful-item --force` produced 9 `.origin` files. All 9 rejected one by one:
  every hunk was either a hand customization (`CurrentAccount`, the transition DTO/input, the port
  injection) or unrelated drift. Generator overwrote 2 untouched files (dto, field-schema) with the
  renamed import. The `tools`→`automation` hunks were hand-applied to the registration provider, the
  create and transition handlers, their specs, the `.graphql` and the acceptance suite (names only).
  `catalyst origin list backend/` is empty. `fixture.seed.ts`, `fixture.navigation.ts` and
  `fixture-icons.providers.ts` were not touched.
- 4.3 `@api/graphql.ts`: 48 `AutomationStateMachine*` hits, 0 `ToolsStateMachine*`.
- 4.4 `pnpm --filter aurora-back test`: 301 files / 2726 tests passed, equal to the 1.1 baseline. One
  earlier run of the same suite (scoped invocation, which runs everything) had a single unrelated
  failure in `storage-account-azure-sdk-isolation.spec.ts` that did not reproduce. No spec assertion
  changed; only imports, identifiers, SQL table names and expected keys were renamed.
  `tsc --noEmit -p tsconfig.build.json` exits clean. `tsc -p tsconfig.json` reports 42 errors, all in
  files this change does not touch (`supertest/types`, `useFactory`, vitest mock typings,
  custom-field-group specs). `pnpm back:lint` reports 59 errors, all unused-parameter errors in
  business-partner-portal and iam handlers this change does not touch; none in `automation`, `fixture`,
  `bridges`, `@config` or `tools`, and no boundaries (HR-BRIDGES-002) error.
  `rg -n -i "tools.?state.?machine|tools_state_machine|tools\.stateMachine" backend/src backend/test`
  has no hits outside `database/migrations/drizzle/`.
- 5.1 First run with the six table hints asked 11 more index renames (hint `from` uses the NEW table
  name and the OLD index name). Final migration `20260930203947_move-state-machine-to-automation`:
  6 `ALTER TABLE ... RENAME TO`, 11 `ALTER INDEX ... RENAME TO`, 0 `DROP TABLE`, 0 `CREATE TABLE`, no FK
  statements. PK and FK constraint names keep the `tools_` prefix in the database and in the snapshot
  (drizzle-kit carries them over on a table rename), so they stay consistent.
- 5.2 Deviation from tasks.md: FIVE `ALTER SEQUENCE IF EXISTS ... RENAME TO` statements were appended,
  not six. `db:query` on `pg_class` shows 5 sequences (`category`, `history`, `machine`, `state`,
  `transition`); the pivot has none and the six modules include it. `pnpm db:check`: no drift.
- 5.3 Purge migration `20260930204014_purge-tools-state-machine-permissions` (`--custom`): deletes from
  `iam_permission_role` the links of `iam_permission` rows `LIKE 'tools.stateMachine%'`, then the
  permissions; its comment records the measured 36 / 36. `pnpm db:check`: no drift.
- Not done in this batch, by instruction: 5.4 (`db:migrate`) and every task from group 6 on. Only
  read-only `db:query` SELECTs touched the database.
- 5.4 Applied on the shared dev database (owner decision 2026-09-30: option B, main is broken until merge). `__drizzle_migrations` ids 83 and 84. Rows after: machine 1 / category 6 / state 6 / transition 6 / transition_role 0 / history 0 (equal to 1.1). `tools.stateMachine%`: 0 permissions, 0 role links. 5 `automation_state_machine_*` sequences, 0 `tools_state_machine_*` sequences or tables. Residual: the 6 PK and 9 FK constraint names (and the 6 `_pkey` indexes) keep the `tools_state_machine_` prefix; drizzle-kit does not rename constraints and the snapshot records the same names, so `db:check` shows no drift. Left as is: internal names, no reader.
- 6.1 Generator ran for the five modules (`frontend` scope). `admin/routes.ts`, `navigation-data.ts` and
  `nav-main.ts` carry `automation`. `automation.navigation.ts` has 5 entries, each with its
  `automation.stateMachine*.access` permission. The `navigation.Automation` title key was NOT added by
  the generator; it was added in 6.3.
- 6.2 Overlay: the 63 `apps/tools/state-machine-*` files map 1:1 to 63 generated
  `apps/automation/state-machine-*` files (scripted). Renamed content: 47 identical to the fresh output,
  16 differed, 13 of which only by Prettier line wrapping (replaced by the generator output) and 3 that
  the same rename fixed after a regex gap (`'/tools/state-machine` paths). No hand customization differs
  from the generator: the generator already honours the YAML `excludedFiles`, so no `/new` route,
  button or create mutation exists for machine, category and history. `automation.routes.ts` lists
  only `state-machine-state/new` and `state-machine-transition/new`, as `tools.routes.ts` did.
  Template drift: none.
- 6.3 i18n: the five module blocks moved from `public/i18n/tools/{en,es}.json` (the curated tools
  versions, not the generated English scaffolding, for es) to `public/i18n/automation/{en,es}.json`,
  with the `error.stateMachine*` keys. Deviation: there are 11 such keys, not 13 (the other two
  `error` keys are `customField*` and stay in `tools`). Added `navigation.Automation`
  (en "Automation", es "Automatizacion" with accent) and the 8 missing relation-column keys
  (`state-machine-category.StateMachineMachine`, `state-machine-history.StateMachineMachine`/`.StateMachineState`,
  `state-machine-state.StateMachineCategory`/`.StateMachineMachine`,
  `state-machine-transition.StateMachineMachine`/`.StateMachineState`, and
  `fixture.stateful-item.StateMachineState`), values Machine/State/Category and es Maquina/Estado/Categoria
  (with accents). Scripted check over every `automation.*` and `fixture.stateful-item.*` literal in the
  automation and fixture-stateful-item sources: 168 checked across en and es, 0 missing (the only two
  non-keys are the `automation.access` permission).
- 6.4 `fixture/stateful-item --force`: 1 `.origin` (`stateful-item.graphql.ts`). It carried no
  `tools`->`automation` hunk (only the transition mutation customization), so it was rejected and the
  file is unchanged. `catalyst origin list frontend/` is empty. The fixture frontend needed no
  source edits.
- 6.5 `apps/tools/state-machine-*` deleted; the five entries removed from `tools.routes.ts` and
  `tools.navigation.ts`; five icons no longer used by tools (ArrowRightLeft, CircleDot, History, Tags,
  Workflow) removed from `tools-icons.providers.ts`. `aurora.types.ts` regenerated: 100
  `AutomationStateMachine*` hits, 0 `ToolsStateMachine*`. `rg` for state-machine under
  `apps/tools` and `public/i18n/tools` returns nothing.
- 6.6 `pnpm front:build` exit 0; `pnpm front:test` 189 files / 2230 tests passed (no pre-change
  frontend baseline was recorded).
- 7.1 `git mv` to `blueprint/automation/business-rules/state-machine.md`. Frontmatter (`bounded_contexts`,
  `aggregates`, `paths`), every `Implementa`/`Tests` path and the quoted identifiers updated; rules
  re-identified as `BR-AUTOMATION-STATE-MACHINE-001..007` (cross-references included); each `Origen`
  row keeps the archive change and adds "antes `BR-TOOLS-STATE-MACHINE-NNN`, movida a `automation` por
  T-224"; `last_updated` 2026-09-30. Cited line numbers were re-mapped by scripting (old line text
  through the rename map, matched in the moved file): 48 citations moved, and the prose "(linea 55-61)"
  became 58-64 by hand. `i18n` citation now `automation.json:10-12`. Verified by script: every cited
  path exists and every cited test name sits on its cited line. Prose "no en `tools`" became
  `automation` in rule 007. `pnpm br:generate && pnpm br:validate`: 118 rules, 0 errors, 0 warnings
  (exit 0). The `BR-TOOLS-CUSTOM-FIELD-004` citation stays.
- 7.2 `pnpm br:validate:citations` exits 0. It lists 6 orphan citations (BR-REPORT, BR-OAUTH-APPLICATION,
  BR-PROD in files this change does not touch) and the informational zombie-rule list. `rg
  "BR-TOOLS-STATE-MACHINE"` outside `openspec/changes/` hits only the seven `Origen` rows (the former
  ids, on purpose) and the packager mirror under `packages/cli/src/templates/` (regenerated in 10.5).
- 8.1 `catalyst-tools/SKILL.md`: description, decision tables, tokens, paths and BC renamed; a note says
  the machine lives in `automation` and that the section stays here until T-134. The stale sentence
  about `tools` having a persistence dependency on `iam` was removed (it is now an `automation` fact).
  `REGISTRY.md` (`catalyst-update-skill-registry` procedure): only the `catalyst-tools` line changed
  (1 insertion, 1 deletion); skill count unchanged at 40 (18 monorepo, 11 frontend, 10 backend, 1 cli
  by the Step 5 scan).
- 8.2 Only the `## Purpose` of `openspec/specs/state-machine-consumer/spec.md` was edited. Deviation:
  `rg -n "tools" openspec/specs/state-machine*/spec.md` still returns 7 hits in requirement bodies
  (state-machine lines 13 and 145, consumer lines 14, 49, 50, 69, 70) besides the
  `BR-TOOLS-CUSTOM-FIELD-004` citation. They are inside requirements that this change's delta specs
  MODIFY, so they are rewritten when the deltas sync at archive; editing them now would fork the main
  specs from the deltas.
- 9.1 `scripts/packager/backend/application.mjs`: `'!src/@bridges/automation'` added to the copy
  exclusions; `AutomationModule` stripped from `app.module.ts` and from `bridges.module.ts` (import and
  `imports`), plus the `@bridges/automation/state-machine/index.js` import, the three
  `automationStateMachine*Bridge` providers and the three `AUTOMATION_STATE_MACHINE_*` exports.
  `KNOWN_UNRESOLVABLE` lost its `@bridges/tools/state-machine/index.js` entry. `node --check` passes.
  `pnpm test:packager`: 264 of 265 pass. The one failure is
  `bridges.module.ts -> @bridges/tools/state-machine/index.js resolves inside the template`, expected:
  the test reads the committed mirror under `packages/cli/src/templates/`, which still holds the old
  file until `node scripts/packager/publish.mjs` runs in 10.5. The verification of 9.1 closes there.
- Baseline vs branch for the PR note (measured with a detached worktree at `origin/main` dbc054f3c):
  `pnpm back:lint` 59 errors / 7 warnings on both; `tsc --noEmit -p tsconfig.json` 42 errors on both;
  the sorted error lists (line numbers stripped) are identical, so all of them pre-exist.
- 10.1 Run by the owner on 2026-09-30 23:43 against the migrated shared dev database. The `--` made vitest run the whole e2e suite: 29 files passed, 1 skipped (`reporting/reporting-execute-report-pipeline`, `describe.skip`, unrelated), 358 tests passed, 3 skipped. `fixture/state-machine-capability.e2e-spec.ts` has no skip marker, so it ran and passed.
- 10.2 Fresh read-only verifier: 17/17 scenarios implemented (3 without a covering test: admin API query name, same code in two machines — gap already on main, state relation type), criteria 1/2/4 met, 3 met after 10.1; no assertion changed in any moved spec. One defect fixed: retired BR-TOOLS-STATE-MACHINE ids in specs/state-machine/spec.md:12 and proposal.md Business rules affected.
- 10.3 Fresh security reviewer: no confirmed findings. 76/76 endpoints keep the same `@Auth` after the rename map; the 17 used permissions are seeded; the purge LIKE matched only state-machine names (98 other `tools.*` permissions intact); the rename migration holds only RENAME statements.
- 10.4 judgment-day: judge A clean; judge B one WARNING (real), verified and fixed (post-deploy grant instructions now include `automation.access`, 37 permissions in all); scoped re-judge clean → APPROVED. `/code-review high`: mirror not regenerated (closed by 10.5), purge without remap (owner decision D6), PK/FK names keep `tools_` (recorded deviation, no incident), rolling-restart window (theoretical), un-awaited `seedAll` (pre-existing, generator template) — none acted on.
- 10.5 After the rebase onto origin/main (63cd26f6a): backend 2726/2726, front:build exit 0; `publish.mjs` changed 9 mirror files plus the 2 new migrations, all from this move; `test:packager` 264 pass / 0 fail; `cli:test` 3549 passing. 10.6 The note is in the PR body.
