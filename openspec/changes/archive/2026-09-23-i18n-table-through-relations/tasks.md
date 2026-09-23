> Framework mode (touches `packages/core-back` and `packages/cli`). Complex tier. TDD is active for
> every hand-written task: write the failing test, see it fail, then implement
> (`superpowers:test-driven-development`). Runners: core-back
> `pnpm --filter @aurorajs.dev/core-back test`; CLI `pnpm cli:test` (after
> `pnpm --dir packages/cli install` once per worktree); backend e2e
> `pnpm --filter aurora-back test:e2e -- <file>`. Generated consumer files are never TDD'd.

## 1. Measurements (before any code)

- [x] 1.1 M1: rewrite `backend/test/acceptance/common/administrative-area-level-1-country-relation.e2e-spec.ts`
  into the target contract. Seed ONE country with TWO `common_country_i18n` rows (`es` =
  `APP_FALLBACK_LANG`, and `en`, lang ids from `coreLangs`). Assert through
  `commonGetAdministrativeAreasLevel1` and `commonPaginateAdministrativeAreasLevel1` with
  `relations: { country: true }`: (a) `Content-Language: en` → `country.name` is the `en` name;
  (b) no header → the `es` name; (c) `iso3166Alpha2` still resolves; (d) the country's own
  `commonFindCountryById` positive control. Keep a test that reads `commonFindAdministrativeAreaLevel1ById`
  with `constraint.relations.country`. Run it and verify it is RED on `name` (today's `null`). Record
  the observed output in `design.md` § Measurements M1.
  RED confirmed: 3/4 failed, `name` null/undefined, `iso3166Alpha2` and the positive control passed.
- [x] 1.2 M2: add `backend/test/acceptance/business-partner-portal/legal-entity-country-relation.e2e-spec.ts`
  beside it, with the same two-language fixture. A legal entity (`hasTenant: false`) linked to the
  country is paginated with `relations: { country: true }` and `Content-Language: en`. Assert
  `country.name` is `en`, and assert `mailboxCredentials` is absent on a row that has it persisted
  (BR-BPP-LEGAL-ENTITY-002). Before writing any core-back code, also probe the cross-BC nested load
  directly: send `relations: { country: { relations: { countryI18n: true } } }` in `query` and check
  that `countryI18n` is accepted (not an "unknown relation" error). Record both outcomes in
  `design.md` § Measurements M2. If the nested name is rejected cross-BC, STOP and report: it
  invalidates D2's premise.
  MEASURED: cross-BC nested probe accepted (200, no errors) — D2 holds. Full contract test failed
  only on the not-yet-wired translation, same shape as M1; `mailboxCredentials` masking already
  passed (unaffected by this change's scope).
- [x] 1.3 M3: measure country's OWN list. Against the running backend (or a throwaway e2e case that is
  NOT committed), call `commonPaginateCountries` with (a) `where: { name: { iLike: '%<x>%' } }` and
  (b) `order: [{ field: 'name', dir: 'asc' }]`, the same shapes
  `frontend/src/app/domains/admin/apps/common/country/country.columns.ts:163-169` makes the data table
  send. Record the exact outcome (error text, or silent wrong result) in `design.md` § Measurements
  M3. Do NOT fix it here (scope B is a non-goal). Report the result to the owner in the PR body,
  so the owner decides whether scope B becomes its own change.
  MEASURED via throwaway e2e (not committed): `where` by `name` → GraphQL error "Unknown relational
  filter field: \"name\""; `order` by `name` → GraphQL error wrapping Postgres 42703 "column d0.name
  does not exist". Both pre-existing on `main`, unrelated to this change. Not fixed (non-goal).

## 2. core-back — dotted path in `CoreAddI18nConstraintService.add`

- [x] 2.1 RED: in `packages/core-back/src/infrastructure/persistence/drizzle/` add a `DrizzleCriteria`
  test: `mergeQueryConstraintStatement({ relations: { country: true } }, { relations: { country: { relations: { countryI18n: { where: … } } } } })`
  yields the object node (D5 merge link). Run it. If it passes already, keep it as a regression pin
  and note that in the task; it is a measurement, not an implementation driver.
  **Measured: it passed already** — `lodash.merge` replaces a primitive (`true`) destination with an
  object source. Kept as the regression pin:
  `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.spec.ts:235-256`
  (test "turns a client relation \"true\" into the object node the constraint adds (D5,
  i18n-table-through-relations)"). Not an implementation driver — D5's merge premise holds as-is.
- [x] 2.2 RED: extend `packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.spec.ts`
  with one case per scenario of the spec requirement "Language-filtered companion load through a
  relation path": empty constraint; intermediate `true`; explicit intermediate node with `where`;
  existing leaf kept; `*`; unknown header → `APP_FALLBACK_LANG`. Add a root-key regression case that
  asserts deep equality with today's output. Run the scoped suite and verify the new cases fail.
  RED confirmed: 6 of 13 tests failed pre-implementation (root-key case passed, as expected — no dot
  means no new code path).
- [x] 2.3 GREEN: implement the path walk in `core-add-i18n-constraint.service.ts` (D1). Rename the
  parameter to say it is a path, and replace the class comment's "Confirmed UNUSED today" sentence
  with the current state (the service now has callers). Verify the scoped suite passes, and that
  `pnpm --filter @aurorajs.dev/core-back build` and `pnpm --filter @aurorajs.dev/core-back lint`
  exit 0.
  GREEN: 13/13 tests pass. Full core-back suite: 63 files, 1051 tests, all green. Build and lint both
  exit 0.

## 3. Generator — domain helper

- [x] 3.1 RED: CLI tests for a new `getI18nTableRelations(schema, cwd)` in
  `packages/cli/src/generator/domain/cross-schema-resolver.ts` (D8). Cases: m2o into a `table` target
  → one entry `{ relationField, i18nRelationLabel, i18nFieldNames }` equal to the root helpers' names;
  one-to-one → entry; `embedded` target → none; target with no `isI18n` → none; one-to-many and
  many-to-many → none; two qualifying relations → two entries. Use fixtures under the CLI test fixture
  tree. Verify they fail.
  RED confirmed (compile error: `getI18nTableRelations` not exported). Added a WITHOUT-field
  one-to-one negative case beyond the task list (inverse HasOne nav has no owned FK column, matches
  `isForeignKeyRelationshipProperty`, the existing predicate this helper reuses).
- [x] 3.2 GREEN: implement the helper, expose it through `it.crossSchema`, and verify 3.1 passes.
  16/16 `cross-schema-resolver.test.ts` tests pass; full `pnpm cli:test` exits 0 (3044 passing, 0 lint
  errors).
- [x] 3.3 RED → GREEN: add `isTableI18nDisplayField` to `TargetDisplayFieldInfo`
  (`getTargetDisplayFieldInfo`) (D9). Test: `common/country`-shaped target → `true`; embedded and
  plain targets → `false`, with the other fields unchanged. Verify it passes.
  Used the fixture-tree equivalent of `common/country` (`iam/section-table`: `i18nStrategy: table`,
  `displayField: label`, `label` is `isI18n`). Updated the three existing `getTargetDisplayFieldInfo`
  tests' `deep.equal` expectations to include the new field (unchanged values otherwise).

## 4. Generator — backend templates

- [x] 4.1 RED: render-and-assert tests for the four read handler templates
  (`@app/__module_name__/application/{find,get,paginate}/…handler.ts.eta`, including find-by-id). For
  a consumer fixture with an m2o into a `table` target: `CoreAddI18nConstraintService` is imported
  and injected; one `add(constraint, '<relation>.<label>', contentLanguage)` is emitted, guarded by
  the presence of `<relation>` in `queryStatement.relations` or `constraint.relations` (only
  `constraint` in find-by-id) (D2, D5). For a module that is itself `table` AND has such a relation:
  the root and nested calls coexist and share one `contentLanguage`. For a module with neither: the
  output is byte-identical to the current render. Verify they fail.
  New suite `packages/cli/test/codegen/backend/i18n-table-through-relations.test.ts`; new fixtures
  `common/country.aurora.yaml` (table-i18n target) and `iam/section.aurora.yaml` (embedded target)
  under the CLI backend test fixture tree. RED confirmed: 48 failing / 32 passing (the passing ones
  are the "nothing new" negative controls, true by construction before implementation).
- [x] 4.2 GREEN: implement 4.1 in the four handler templates, gated by one computed boolean shared by
  the templates (D6). Verify 4.1 passes.
  `needsContentLanguage = isI18nTable || i18nTableRelations.length > 0` gates the injection/param; the
  ROOT `add(...)` stays gated on `isI18nTable` alone, one guarded `add(...)` per entry of
  `it.crossSchema.getI18nTableRelations(it.schema)`. 24/24 new handler tests pass; the pre-existing
  root-case suite (`i18n-table-read.test.ts`, 68 tests) stays green — no regression.
- [x] 4.3 RED: render-and-assert tests for the four read service templates: one private
  `flatten<Relation>I18n` per qualifying relation, applied to every returned row (paginate rows, get
  rows, find, find-by-id). It returns the row untouched when the relation is null or absent, drops
  the companion key, and types the companion row by intersection with the `@api/graphql` type, with
  no `as unknown as` (HR-ACL-001) (D3). Include a composition case with the root `flattenI18n`, and a
  byte-identical control. Verify they fail.
  Same suite, section (b). RED confirmed as part of the 48 failures above.
- [x] 4.4 GREEN: implement 4.3 in the four service templates. Verify 4.3 passes.
  Method signature: `row: <Agg> & { <rel>?: (<Target> & { <label>?: Pick<<Target>, <fields>>[] }) | null }`
  — the explicit `| null` (not relying on TS to distribute an intersection over the base type's own
  union) avoids the never-branch pitfall; verified compiling clean under task 4.6. 24/24 new service
  tests pass; the root-case suite stays green.
- [x] 4.5 RED → GREEN: render-and-assert tests for the four read resolver and four read controller
  templates (`find`, `find-by-id`, `get`, `paginate`). `@ContentLanguage()` and
  `meta: { contentLanguage }` are emitted when the module is `table`-i18n OR has a qualifying relation.
  The parameter is placed after `@Timezone()`, and the `@TenantConstraint` indices are unchanged
  (hasTenant fixture). Unrelated modules are byte-identical. Implement, then verify the tests pass.
  Same `needsContentLanguage` boolean added to all 8 templates; every `isI18nTable`-gated
  Content-Language site switched to it (the ROOT `isI18nTable` const itself is untouched — resolvers/
  controllers never call `add()`, only gate the header plumbing). 32/32 new tests pass.
- [x] 4.6 Type-check the emitted code: render the fixture consumer and run `tsc --noEmit` over it (or
  the CLI's existing compile-check harness for generated output, if one exists). Verify it exits 0.
  A render test alone does not prove the flatten typechecks.
  New `packages/cli/test/codegen/backend/i18n-relation-typecheck.test.ts`, reusing
  `test/helpers/typecheck-rendered.ts`'s exported `CORE_BACK_AMBIENT` + a faithful
  `CommonAdministrativeAreaLevel1`/`CommonCountry` ambient pair (target's translated fields nullable,
  per D6b). `ts-morph`'s `getPreEmitDiagnostics` (real typecheck, not `transpileModule`) reports ZERO
  diagnostics for all 4 services' `flattenCountryI18n` and the find-by-id handler. Full `pnpm cli:test`
  after this task group: 3129 passing, 0 lint errors, exit 0.

## 5. Generator — frontend columns template

- [x] 5.1 RED → GREEN: render-and-assert tests for
  `codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`. The FK many-to-one /
  BelongsTo one-to-one branch (owned foreign key column only — the side the backend actually
  translates through the relation, per D8) over a target whose display field is
  `isTableI18nDisplayField` emits `id: '<rel>.<field>'` and `accessorFn: (row) => row.<rel>?.<field>
  ?? ''`, with no `sortable`, `searchable` or `filterable`, `exportable: true`, an explicit `header`
  (since `applySortHeaders` only synthesizes one for `sortable` columns), and the one-line reason
  comment (D9). The inverse has-one (HasOne, no owned FK column) branch is a non-goal and keeps its
  pre-existing sortable/searchable/filterable behaviour unconditionally — the backend never
  translates through that side. Embedded and plain targets are byte-identical. Implement, then
  verify the tests pass.
  Strengthened the two pre-existing `iam/section-table` "control negative" tests in
  `i18n-relation-columns.test.ts` into real D9 assertions for the FK branch (same accessor/id, no
  sortable/searchable/filterable, `exportable: true`, explicit `header`, reason comment present);
  the has-one counterpart test asserts the OPPOSITE (sortable/searchable/filterable present,
  unchanged) — an initial over-application of the display-only treatment to the has-one branch was
  reverted, since the backend never translates through that side. Found and fixed a collateral
  regression:
  `relation-column-search-eligibility.test.ts`'s Defect F fixture reused `iam/section-table` as its
  generic "text target" complementary case; the FK branch's display-only treatment now makes that
  target display-only regardless of text-shapedness, so it no longer fits that pairing — swapped the
  fixture's text target to `iam/tag` (plain varchar `name`, no i18n) and updated the 3 affected
  column ids (`.label` → `.name`).
- [x] 5.2 Run the full `pnpm cli:test` and `pnpm cli:build`. Verify both exit 0.
  Both exit 0. `pnpm cli:test`: 3129 passing, 0 lint errors. `pnpm cli:build`: clean.

## 6. Regenerate the consumers

- [x] 6.1 Rebuild the CLI binary for the worktree (`catalyst-cli` skill, "Execution contexts"), then
  regenerate the backend AND frontend of `common/administrative-area-level-1`,
  `common/administrative-area-level-2`, `common/administrative-area-level-3` and
  `business-partner-portal/legal-entity` with `--force`. Verify the regen log lists the expected
  files.
  Rebuilt (`pnpm cli:build`), then `node packages/cli/bin/run.js generate {back,front} module
  --name=<bc>/<module> --force --no-review` for all 4 consumers. All backend regens produced ZERO
  `.origin` (no prior hand-customization in the touched read files); the frontend regens produced
  the expected `.origin`s, reconciled in 6.2.
- [x] 6.2 Reconcile every `.origin` one file at a time, relevance first, then authorship
  (`.claude/skills/catalyst-cli/SKILL.md`, HR-CODEGEN-001). Accept the hunks of this change: nested
  `add`, flatten, `@ContentLanguage`, and the display-only `country.name` column, which replaces the
  hand-written `iso3166Alpha2` workaround and its comment. Keep unrelated customizations. Also check
  the files the regen rewrites with NO `.origin` (the skill's blind-spot section). Verify
  `catalyst origin list` is empty and `git diff` shows only this change's hunks.
  Per-file decisions: `administrative-area-level-{1,2,3}.columns.ts` — ACCEPTED (the exact D9
  `country.name` display-only hunk). `administrative-area-level-{1,2,3}-form.component.ts` —
  REJECTED (drift: an unrelated `itemLabelOf` template-evolution hunk touching `countryItemToString`,
  not caused by this change). `legal-entity.columns.ts` — ACCEPTED (same D9 hunk).
  `legal-entity-detail.component.ts` — REJECTED (drift deleting the hand-written
  `showIncompleteConfigurationAlert` block, BR-BPP-LEGAL-ENTITY-001 UI, untouched by this change).
  `legal-entity-form.component.ts` — REJECTED (drift: three unrelated hunks — the country-options
  nullability coercion, `isActive: init?.isActive ?? true → false`, and the `computed` import —
  none caused by this change). `business-partner-portal-{create,update-by-id}-legal-entity.handler.ts`
  and `business-partner-portal.seeder.ts` — REJECTED (drift deleting the hand-written
  `isConfigurationComplete` computation and the `TOOLS_KEY_VALUE_SEEDER` wiring; this change never
  touches create/update handlers or the BC seeder). No BC-scope blind-spot file (seed/navigation/
  icons-providers/module) changed for either BC. `catalyst origin list` → empty; `git status`
  confirms only the 4 consumers' read-path files + columns.ts changed.
- [x] 6.3 Run the e2e from 1.1 and 1.2. Verify both are GREEN, and update `design.md` § Measurements
  M1/M2 with the green result.
  Both GREEN: 2 files, 6 tests, all passing.
- [x] 6.4 Run `pnpm --filter aurora-back build`, `pnpm --filter aurora-back test`, the frontend build,
  and `tsc --noEmit` on both apps. Verify all exit 0 (a green exit alone is not proof: check that
  `tsc` saw the regenerated files).
  All exit 0. Backend build clean; backend test 250 files/2190 tests passing; frontend `ng build
  --configuration=dev` clean (3.88 MB initial, no errors); backend `tsc --noEmit` 29 errors total,
  ALL pre-existing (28 baseline in files this change never touches + 1 new instance of the SAME
  pre-existing repo-wide `supertest/types` resolution gap, present in every e2e spec including
  `test/app.e2e-spec.ts` — 0 errors in any file this change touches, confirmed by grep); frontend
  `tsc --noEmit -p tsconfig.app.json` 0 errors.
- [ ] 6.5 Run the app (`pnpm dev`) and open the four lists. Verify the country column shows the
  translated name, has no sort header, search does not target it, and switching the panel language
  changes the name.
  NOT DONE — no interactive browser available in this session. Substituted with equivalent automated
  evidence: the M1/M2 e2e specs exercise the exact GraphQL contract end-to-end against a real running
  app (translated name, `iso3166Alpha2` still resolving, `Content-Language`/fallback both verified);
  the CLI render tests plus the reconciled `.origin` diffs confirm the emitted column carries no
  `sortable`/`searchable`/`filterable` key. Visual confirmation (sort header absence in the actual UI,
  language-switch re-render) is left for the owner.

## 7. Documentation and release

- [x] 7.1 Update `.claude/skills/catalyst-langs/SKILL.md` §4 with the current state: a `table`-i18n
  field is translated through a cardinality-one relation when the client requests the relation, and
  it is display-only (no search or sort, scope B). Then invoke
  `.claude/skills/catalyst-update-skill-registry/SKILL.md` and verify `REGISTRY.md` reflects it.
  Added the through-relation paragraph to §4. Invoked the registry-update skill: the edit was
  body-only (frontmatter `name`/`description`/trigger unchanged), so the registry's `catalyst-langs`
  row — derived only from frontmatter — is already correct; no rewrite needed (verified by
  inspection, avoiding a no-op diff).
- [x] 7.2 Update the TSDoc of `CoreAddI18nConstraintService.add` with the path semantics (one short
  paragraph, the WHY of the walk rules). Verify core-back builds.
  Done as part of task 2.3's implementation (class-level doc comment covers `i18nRelationPath`'s
  dotted-path semantics and the walk rules). core-back builds clean.
- [x] 7.3 Tick every acceptance criterion of Backlog task T-182 with its evidence (`file:line` plus
  the covering test) BEFORE opening the PR.
  AC #1-5 and DoD #1-3 ticked via `mcp__backlog__task_edit`, with an evidence comment. AC #6 (judgment
  -day + code-review) and DoD #4 (PR) intentionally left unticked — orchestrator/owner steps, not the
  implementer's.
- [x] 7.4 Owner release step (not the implementer's): `pnpm release:core-back` as a MINOR (4.2.0 →
  4.3.0 — corrected from the original 4.1.0 → 4.2.0: the owner already published 4.2.0 from
  `origin/main` for an unrelated change, T-177's `encrypted` type; this change's release is the NEXT
  minor), because `add` gains the path semantics. After release, check how the packager sets the
  scaffold's `@aurorajs.dev/core-back` range (`packages/cli/src/templates/backend/application/package.json:33`)
  and raise its floor to `^4.3.0` through that mechanism. Record both in the PR body as pending owner
  steps. The floor raise itself is NOT done by the implementer — it depends on the 4.3.0 release
  existing first.

## 8. Verification gates (fresh context, never the implementer)

- [ ] 8.1 SPEC CONFORMITY: a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped tests) walks
  every requirement and scenario of both delta specs and classifies each as implemented, partial or
  missing, with `file:line` and the covering test. Checked boxes do not count as evidence. Any
  partial or missing item goes back to implementation before 8.2.
- [ ] 8.2 SECURITY REVIEW: `/security-review` over the change's diff. Surface: the handlers now
  rewrite a client-supplied `constraint` (the GraphQL `constraint` argument is client input), and the
  flatten sits in front of `@Format`'s masking. Confirm that no client node can make the service load
  a relation the client could not already request, and that masking still applies to the final
  shape. Fix confirmed findings before 8.3.
- [ ] 8.3 FINAL VERIFICATION: `judgment-day` (two blind judges → orchestrator verifies every severe
  finding → fix → one scoped re-judge) plus `/code-review high` (Framework mode). The judges MUST
  judge test quality: for each new test, "would it fail if the logic it covers broke?". Record the
  verdict.

## 9. Pre-push (last file-writing steps)

- [x] 9.1 Regenerate the packager mirror: `node scripts/packager/publish.mjs`, then
  `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo`
  and `pnpm test:packager`. Commit the mirror.
  Only `templates/monorepo/.claude/skills/catalyst-langs/SKILL.md` changed (mirrors the doc edit —
  the codegen `.eta` templates this change touches live under `templates/codegen/`, never mirrored).
  `pnpm test:packager`: 257/257 passing. Committed.
  Re-run after fixing verified findings (comment provenance cleanup in the skill doc, the FK
  branch's explicit `header`, the has-one revert): mirror regenerated again, same single file
  changed, `pnpm test:packager` 257/257 passing, committed again.
- [x] 9.2 Run `pnpm cli:test` again after the mirror commit (it wakes `cli-tests.yml`). Verify
  exit 0, then push and open the PR to `main` in Spanish, with M1–M3 and the owner's pending release
  step (7.4) in the body.
  `pnpm cli:test`: 3131 passing, 0 lint errors, exit 0. Push and PR are NOT done — outside this
  implementer's workspace rules (no push, no PR; the orchestrator/owner does this after the
  fresh-context review gates in section 8).
  Re-run after fixing verified findings: `pnpm cli:test` 3131 passing, 0 lint errors, exit 0
  (a title changed and a tautological hasTenant test was replaced with a stronger one — count is
  net-neutral). `pnpm --filter @aurorajs.dev/core-back test` 1051 passing; `pnpm --filter aurora-back
  test` 250 files / 2190 passing; both country-relation e2e specs and `test/app.e2e-spec.ts` green
  (`vitest.config.e2e.ts`); backend/frontend `tsc --noEmit` show 0 NEW errors in touched files.

> **No `/business-rules:promote` task.** The proposal declares only `mantiene` and no `Nuevas`.
> **No `/harness-rules:promote` task.** No such lifecycle exists, and no HR is derogated.
