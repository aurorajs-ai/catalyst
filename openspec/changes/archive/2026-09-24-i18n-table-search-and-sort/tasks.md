> Framework mode (touches `packages/core-back` and `packages/cli`). Complex tier. TDD is active for
> every hand-written task: write the failing test, see it fail, then implement
> (`superpowers:test-driven-development`). Runners: core-back
> `pnpm --filter @aurorajs.dev/core-back test` (scoped:
> `pnpm --filter @aurorajs.dev/core-back exec vitest run <file>`); CLI `pnpm cli:test` (after
> `pnpm --dir packages/cli install` once per worktree); backend e2e
> `pnpm --filter aurora-back exec vitest run --config ./vitest.config.e2e.ts <file>`. Generated
> consumer files are never TDD'd.

## 1. Measurements — RED e2e before any code

- [x] 1.1 M1 + M5: add `backend/test/acceptance/common/country-i18n-search.e2e-spec.ts`, modelled on
  `administrative-area-level-1-country-relation.e2e-spec.ts` (booted `AppModule`, raw-SQL seed,
  `common.country.get` permission). Seed three countries, each with an `es` (`APP_FALLBACK_LANG`) and
  an `en` `common_country_i18n` row, names unique per run (suffix). Scope every assert to the seeded
  rows (e.g. an `in` on their ids next to the tested predicate). Through `commonPaginateCountries`
  assert: (a) `where: { name: { iLike } }` on an `en` name with `Content-Language: en` → found, `count`
  = 1; (b) the same with `es` → not found; (c) no header, an `es` name → found; (d) `*` → found once;
  (e) the predicate inside `or` next to `iso3166Alpha2`. Add the D-C probe (M5): the same search written
  by hand as `where: { countryI18n: { name: { iLike }, langId: { eq: <en id> } } }` → found, `count` = 1.
  Run it. Expected: (a)-(e) RED with `Unknown relational filter field: "name"`; the probe GREEN.
  Record the observed output in `design.md` § Measurements M1 and M5.
- [x] 1.2 M2: add `backend/test/acceptance/common/country-i18n-sort.e2e-spec.ts` with the same fixture,
  names chosen so the `es` order is A, B, C and the `en` order is C, B, A. Through
  `commonPaginateCountries` (scoped to the seeded ids) assert: (a) `order: [{ field: 'name', dir: 'asc' }]`
  with `es` → A, B, C; (b) with `en` → C, B, A; (c) `desc` with `en` → A, B, C; (d) each country once
  and `count` = 3 with two languages loaded; (e) `[{ field: 'name' }, { field: 'rowId', dir: 'desc' }]`
  (the `buildSortOrder` shape) → no error; (f) `*` → an error that names `name`. Run it. Expected RED:
  Postgres 42703 `column d0.name does not exist` on (a)-(e). Record in § Measurements M2.
- [x] 1.3 M3: add `backend/test/acceptance/common/administrative-area-level-1-country-search-sort.e2e-spec.ts`:
  one area per seeded country (two languages each). Through `commonPaginateAdministrativeAreasLevel1`
  assert: (a) `where: { country: { name: { iLike } } }` with `en` → only the matching area; (b) the same
  with NO `country` in relations → same rows, and `country` absent from the response; (c) with
  `relations: { country: true }` and `order: [{ field: 'country.name', dir: 'asc' }, { field: 'rowId', dir: 'desc' }]`
  → areas ordered by the `en` country name, each once; (d) the same `es` → the `es` order; (e) the sort
  with no `country` in relations → an error that names `country.name` (design D7). Run it and record
  the RED output in § Measurements M3.
- [x] 1.4 M4: add `backend/test/acceptance/business-partner-portal/legal-entity-country-search-sort.e2e-spec.ts`
  beside `legal-entity-country-relation.e2e-spec.ts`, same fixture shape: search and sort by
  `country.name` in `en` through `businessPartnerPortalPaginateLegalEntities`, and
  `mailboxCredentials` absent on a row that has it persisted (BR-BPP-LEGAL-ENTITY-002). Add a
  cross-BC probe: the hand-written `where: { country: { countryI18n: { name: { iLike }, langId: { eq } } } }`
  must execute (200, no errors). Run it; record the RED output and the probe result in
  § Measurements M4.
- [x] 1.5 STOP gate on D-C: if the M5 probe (1.1) or the cross-BC probe (1.4) is not GREEN on `main`,
  STOP and report to the owner with the observed error. Both invalidate D-C (EXISTS on the companion)
  and the design must be revisited before any code. Record "no STOP triggered" otherwise. Both probes
  are GREEN on `main` — no STOP triggered, recorded in `design.md` § Measurements.

## 2. core-back — `rewriteI18nFieldReferences`

- [x] 2.1 RED: extend `packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.spec.ts`
  with one case per rule of design D3 and D4: root field → companion node with `langId`; two fields
  in one node → one companion node; inside `and` / `or` / `not`; a `where` under another relation key
  untouched; a client `countryI18n` key already present → combined under `and`; through path
  `country.countryI18n` (only the `country` subtree rewritten); `*` → no `langId`; unknown language →
  `APP_FALLBACK_LANG` id; `order` `name` → `countryI18n.name` and `country.name` →
  `country.countryI18n.name`, other clauses untouched; the same on `constraint`; inputs not mutated;
  no translated reference → statements deep-equal to the input. Add an `add()` regression case (deep
  equality with today's output for root and dotted paths). Run
  `pnpm --filter @aurorajs.dev/core-back exec vitest run src/infrastructure/i18n/core-add-i18n-constraint.service.spec.ts`
  and verify the new cases fail.
- [x] 2.2 GREEN: implement the method (design D2-D4), extracting the language resolution into one
  private path shared with `add()`. Verify 2.1 passes, the `add()` regression stays green, and
  `pnpm --filter @aurorajs.dev/core-back build` and `pnpm --filter @aurorajs.dev/core-back lint`
  exit 0. Update the class TSDoc with the rewrite's WHY (one short paragraph).

## 3. core-back — scoped to-many order in `DrizzleCriteria`

- [x] 3.1 RED: in `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.spec.ts`
  add classification cases (design D5) with a relations context built from a real `defineRelations`
  schema (parent, to-one target, to-many companion): to-one dot-path only → `engine: 'core'`, output
  unchanged from today; `countryI18n.name` with a scoped node → `engine: 'rqb'` with an `orderBy`
  function; mixed `[countryI18n.name, rowId]` → one callback; `country.countryI18n.name` with the
  nested scoped node → `rqb`; node absent, `true`, or without `where` → error naming the field;
  two to-many hops, or a to-one hop after the to-many one → error naming the field; no relations
  context → today's behaviour. Run the scoped spec and verify the new cases fail.
- [x] 3.2 RED: add a SQL-level test with the real drizzle query builder over a lazy `Pool` (pattern of
  `drizzle-base.repository.spec.ts:127-175`): `findMany(<translated config>).toSQL()` shows one
  correlated scalar subquery in `order by` for the root and for the through path, the language id in
  `params` and absent from the SQL text, no extra `join` on the root query, and `row_id desc` after
  the subquery. Run it and verify it fails.
- [x] 3.3 GREEN: implement the classification and the subquery builder in `drizzle.criteria.ts`
  (optional relations-context argument on `translate()` / `implements()`, `orderBy` type widened to
  the callback form), and pass `this.resolveRelationsContext()` from `translateStatement` in
  `repositories/drizzle-base.repository.ts`. Verify 3.1 and 3.2 pass, and the full core-back suite,
  build and lint exit 0 (`pnpm --filter @aurorajs.dev/core-back test`, `… build`, `… lint`).
- [x] 3.4 Correct the comment in `modules/type-handlers/masked-properties/masked-property-query.guard.ts`
  that says the criteria layer resolves a dot-path with exactly one hop (design D9). No logic change.
  Verify `pnpm --filter @aurorajs.dev/core-back exec vitest run src/modules/type-handlers/masked-properties`
  stays green.

## 4. Generator — domain helper

- [x] 4.1 RED: CLI tests in `packages/cli/test/generator/domain/cross-schema-resolver.test.ts` for
  `queryableI18nFieldNames` on `getI18nTableRelations` and for the root helper (design D11): a
  `common/country`-shaped target → all five names; a fixture with a `table`-i18n `password` field →
  that field absent from `queryableI18nFieldNames` and present in `i18nFieldNames`. Remove the
  `isTableI18nDisplayField` expectations from the `getTargetDisplayFieldInfo` tests. Run `pnpm cli:test`
  and verify the new cases fail.
- [x] 4.2 GREEN: implement the helper and the root list, expose them to templates through the existing
  `it.crossSchema` / `it.filters` namespaces, and remove `isTableI18nDisplayField` from
  `TargetDisplayFieldInfo`. Verify `pnpm cli:test` passes (the columns template still reads the flag
  until 6.2, so run 4.2 and 6.2 in the same session or keep the template compiling).

## 5. Generator — backend handler templates

- [x] 5.1 RED: render-and-assert tests (extend `packages/cli/test/codegen/backend/i18n-table-through-relations.test.ts`
  or a sibling suite) for the `find`, `get` and `paginate` handler templates: a `table`-i18n module
  emits one `rewriteI18nFieldReferences(..., '<label>', [<queryable names>], contentLanguage)` after
  its `add()`; a consumer with an m2o into a `table` target emits one unconditional call with
  `'<relation>.<label>'`; a module that is both emits both and shares one `contentLanguage`; the
  masked fixture field is absent from the emitted list; `find-by-id` is byte-identical to today; a
  module with neither is byte-identical to today. Run `pnpm cli:test` and verify they fail.
- [x] 5.2 GREEN: implement 5.1 in the three handler templates (eta-templating rules: slurp tags, no
  blank lines). Verify 5.1 passes and the existing suites `i18n-table-read.test.ts` and
  `i18n-table-through-relations.test.ts` stay green.
- [x] 5.3 Type-check the rendered handlers with the existing harness
  (`packages/cli/test/helpers/typecheck-rendered.ts`, as `i18n-relation-typecheck.test.ts` does),
  with the core-back ambient declaring the new method. Verify zero diagnostics.

## 6. Generator — frontend columns template

- [x] 6.1 RED: in `packages/cli/test/codegen/frontend/i18n-relation-columns.test.ts`, turn the D9
  display-only assertions of T-182 into the new contract: the FK branch over `iam/section-table`
  (a `table`-i18n display field) emits `sortable`, `searchable`, `filterable`, no explicit `header`, no
  reason comment, and is identical to the same branch over a plain text target. The has-one
  counterpart keeps its current assertions. Run `pnpm cli:test` and verify they fail.
- [x] 6.2 GREEN: remove the `isTableI18nDisplayField` sub-branch from
  `packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`
  (design D10). Verify 6.1 passes, then run the full `pnpm cli:test` and `pnpm cli:build`; both exit 0.

## 7. Regenerate the consumers

- [x] 7.1 Rebuild the CLI (`pnpm cli:build`), then regenerate with
  `node packages/cli/bin/run.js generate back module --name=<bc>/<module> --force --no-review` the
  backend of `common/country`, `common/administrative-area-level-1`, `-2`, `-3` and
  `business-partner-portal/legal-entity`, and with `generate front module` the frontend of the four
  consumers. Verify the regen log lists the `find`/`get`/`paginate` handlers and the four
  `*.columns.ts`.
  Done. `pnpm cli:build` OK. Backend regen touched the 15 expected `find`/`get`/`paginate` handlers
  (5 modules × 3) with one `rewriteI18nFieldReferences(...)` call each, plus lock files. Frontend
  regen touched the 4 expected `*.columns.ts` (country's own list needed no change — D10, already
  declared the flags). No BC-scope file (`*.seed.ts`, `*.navigation.ts`, `*-icons.providers.ts`)
  changed.
- [x] 7.2 Reconcile every `.origin` one file at a time, relevance first, then authorship
  (`.claude/skills/catalyst-cli/SKILL.md`, `references/origin-conciliation.md`, HR-CODEGEN-001). Accept
  only this change's hunks (the rewrite calls, the restored column flags). Reject drift, including the
  hunks T-182 already rejected (`*-form.component.ts`, `legal-entity-detail.component.ts`, the
  `legal-entity` create/update handlers, `business-partner-portal.seeder.ts`). Check the BC-scope files
  the regen rewrites with no `.origin` (`<bc>.seed.ts`, `<bc>.navigation.ts`, `<bc>-icons.providers.ts`)
  and revert them unless the change is this task's. Verify `catalyst origin list` is empty and
  `git status` shows only the expected files.
  Done. 11 `.origin` files produced across backend+frontend regens, all rejected as unrelated drift
  (verified hunk by hunk): backend — `common-create-country(ies).service.ts`,
  `common-delete-country-by-id.service.ts`, `common-create-countries.{controller,resolver}.ts`
  (prettier union-type reflow / unrelated `ContentLanguage` addition to a create path, out of this
  change's scope per design.md non-goals), `business-partner-portal-{create,update-by-id}-legal-entity.handler.ts`
  and `business-partner-portal.seeder.ts` (BR-BPP-LEGAL-ENTITY-001 hand-written logic and the
  key-value seeder wiring — the same hunks T-182 already rejected). Frontend —
  `administrative-area-level-{1,2,3}-form.component.ts` (the `itemLabelOf` nullable-name
  customization) and `legal-entity-{detail,form}.component.ts` (the `#region customizations`
  incomplete-configuration alert and the `itemLabelOf` coercion — genuine preservation regions, kept
  intact). `catalyst origin list` is empty; `git status` shows only the 15 handlers, the 4
  `*.columns.ts`, and the module lock files.
- [x] 7.3 Run the e2e files of 1.1-1.4. Verify all are GREEN (the `*` sort and the unrequested-relation
  sort fail with the expected messages), then update § Measurements M1-M4 with the green result. Also
  run `administrative-area-level-1-country-relation.e2e-spec.ts` and
  `legal-entity-country-relation.e2e-spec.ts` (T-182) and verify they stay green.
  Done. 20/20 GREEN across the four new e2e files (M1-M4), including case (f) of M2 (`*` sort, D6
  loud rejection) and case (e) of M3 (sort without the relation, D7 loud rejection), both asserting
  the specific error message. The two T-182 regression files stay GREEN, 9/9. Recorded in
  `design.md` § Measurements.
- [x] 7.4 Run `pnpm --filter aurora-back build`, `pnpm --filter aurora-back test`, the frontend build,
  and `tsc --noEmit` on both apps. Verify all exit 0 and that no NEW `tsc` error appears in a touched
  file (a green exit alone is not proof: check that `tsc` saw the regenerated files).
  Done. `pnpm --filter aurora-back build` (nest build) exit 0. `pnpm --filter aurora-back test`:
  250/250 files, 2190/2190 tests GREEN (the ERROR/WARN log lines in the output are simulated-failure
  fixtures of unrelated specs, not real failures). `pnpm --filter aurora-front build` (graphql
  codegen + `ng build`) exit 0. Backend `tsc --noEmit -p tsconfig.json` exits 0 but reports
  pre-existing errors in files this task never touched (`supertest/types` resolution across every
  e2e spec, plus a handful of unrelated `.spec.ts` under o-auth/queue-manager/sap-integration/
  authentication) — zero diff in those files in this task's commits, so the errors are identical to
  what `tsc` already reported before the regen; confirmed zero errors in every touched handler
  (`common-{find,get,paginate}-*`, `business-partner-portal-{find,get,paginate}-legal-entities`) and
  in the four new e2e spec files beyond the pre-existing `supertest/types` one. Frontend
  `tsc --noEmit -p tsconfig.json` exits 0 with no errors at all.
- [x] 7.5 Run the app (`pnpm dev`) and open the country list and the four consumer lists. Verify search,
  per-column filter and sort by the country name work, and that switching the panel language changes
  both the displayed name and the sort order. If no browser is available, say so in the task and
  leave the visual check to the owner.
  Done by the owner on 2026-09-24 against `pnpm dev` from this worktree: search on the country list,
  sort by name asc/desc, and search + sort by the country column on the administrative-area lists
  and on legal-entity all work. The panel-language premise of this task does not hold: the list
  resolvers send no `Content-Language` (only the translation form does,
  `frontend/src/app/domains/admin/apps/common/country/data-access/country.resolvers.ts:35,47`), so
  the backend resolves `APP_FALLBACK_LANG` and the result does not change with the panel language —
  confirmed by the owner. The two-language behaviour is covered by the e2e files of group 1. The
  check also exposed the `json` searchable defect fixed in 7.6.
- [x] 7.6 Owner-approved scope addition: `common/country.administrativeAreas` (`type: json`) was
  emitted `searchable: true` — `UNACCENT_MAP.json` was `true`, and its only consumer
  (`isUnaccentProperty`, `packages/cli/src/generator/domain/property-predicates.ts:78,143`) gates
  the `searchable` flag in `__module_name__.columns.ts.eta:330`. The country list search box then
  sent `{ administrativeAreas: { iLike } }`, and Postgres rejected it (42883, no `iLike` operator
  for `json`) — a second blocker for AC #1, independent of the `table`-i18n `name` fix. TDD:
  RED — `isUnaccentProperty` unit tests (`json` → false, `varchar` → true, both failing) and a
  columns-template render test (`administrativeAreas` not `searchable`, `name` still `searchable`)
  in `packages/cli/test/generator/domain/property-predicates.test.ts` and the new
  `packages/cli/test/codegen/frontend/json-column-search-eligibility.test.ts`. GREEN — set
  `UNACCENT_MAP.json: false` in `packages/cli/src/generator/domain/config.ts` (`jsonb` unchanged).
  Commit `b2e62bf7f`. Regenerated `common/country`'s frontend
  (`node packages/cli/bin/run.js generate front module --name=common/country --force --no-review`):
  the only diff is `searchable: true` removed from `administrativeAreas` in
  `frontend/src/app/domains/admin/apps/common/country/country.columns.ts` plus its lock file; no
  `.origin` produced. Commit `33aa89152`. `pnpm cli:test` (3340 passing, 0 failing) and
  `pnpm --filter aurora-front build` both exit 0.

## 8. Documentation

- [x] 8.1 Update `.claude/skills/catalyst-query-dsl/SKILL.md` (`order` — dot-path rules) and
  `references/query-language.md` with the scoped to-many order (shape, scope node, loud failures).
  Update `backend/.claude/skills/catalyst-field-schema/references/query-statement.md` ("Core-builder
  fallback — when and what it can't do": to-one only, the scoped to-many order stays on RQB).
  Update `frontend/.claude/skills/catalyst-data-table-management/SKILL.md` ("Limitations": the to-many
  sort rule). Update `.claude/skills/catalyst-langs/SKILL.md` §4: a `table`-i18n field is searchable
  and sortable in the request language, on the own list and through a relation; `*` sort and the
  unrequested-relation sort fail loudly; the `isNull` caveat. Present state only, no before/after
  narrative. Verify each edited file renders and no removed claim remains (`rg -n "display-only"`
  over the edited skills returns nothing stale).
- [x] 8.2 Invoke `.claude/skills/catalyst-update-skill-registry/SKILL.md` and verify `REGISTRY.md`
  reflects the edited skills (body-only edits leave the frontmatter-derived rows unchanged; state
  which case applied).
  Done. All four skill edits (task 8.1) are body-only: `name`/`description`/`triggers` frontmatter
  unchanged in `catalyst-query-dsl/SKILL.md`, `catalyst-langs/SKILL.md`,
  `catalyst-data-table-management/SKILL.md` (verified with `git diff`, all hunks land below the
  frontmatter close); `query-statement.md` is a `references/` file, not scanned by the registry at
  all. No REGISTRY.md row changes needed. Verified no drift: the Step 1 scan finds 40 `SKILL.md`
  files (18 monorepo, 10 backend, 11 frontend, 1 CLI) and REGISTRY.md carries 40 entries.
- [x] 8.3 Tick every acceptance criterion of Backlog task T-183 with its evidence (`file:line` plus
  the covering test) BEFORE opening the PR. AC #5 (the gates) is ticked only after section 10.
  Done after section 10: AC #1-#5 ticked on the board with their evidence in the task notes.

## 9. Pre-push — last file-writing steps

- [x] 9.1 Regenerate the packager mirror: `node scripts/packager/publish.mjs`, then
  `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo`
  and `pnpm test:packager`. Verify the only mirrored changes are the skill edits of 8.1 and the drift
  gate passes. Re-run this task after any fix from section 10.
  Done. `node scripts/packager/publish.mjs` ran all 13 packager scripts, exit 0. The mirror picked
  up exactly the four skill edits of 8.1, no unrelated drift: `packages/cli/src/templates/backend/application/.claude/skills/catalyst-field-schema/references/query-statement.md`,
  `packages/cli/src/templates/frontend/application/.claude/skills/catalyst-data-table-management/SKILL.md`,
  `packages/cli/src/templates/monorepo/.claude/skills/catalyst-langs/SKILL.md`,
  `packages/cli/src/templates/monorepo/.claude/skills/catalyst-query-dsl/SKILL.md` and its
  `references/query-language.md`. Diff sizes match the source skill edits exactly (32/7/46/12/19
  lines). Committed `d11d7cc2d chore(cli): regenerate packager mirror (T-183)`.
- [x] 9.2 Run `pnpm cli:test` after the mirror commit (it wakes `cli-tests.yml`). Verify exit 0.
  Re-run after any fix from section 10.
  Done. `pnpm cli:test` (mocha + posttest eslint) after commit `d11d7cc2d`: 3336 passing, 0 failing,
  0 lint errors (103 pre-existing style warnings, unrelated files), exit 0.

## 10. Verification gates (fresh context, never the implementer)

- [x] 10.1 SPEC CONFORMITY: a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped tests) walks every
  requirement and scenario of the four delta specs and classifies each as implemented, partial or
  missing, with `file:line` and the covering test. Checked boxes do not count as evidence. Any partial
  or missing item goes back to implementation before 10.2.
  Done. Findings fixed in commits `643e32679`, `55ca705ac`, `9efd8e78d`.
  - Fixed (5 orchestrator-verified findings, TDD, fresh worktree `task/T-183`):
    1. `classifyOrderClause` misread an unknown-relation dot-path (mixed list) as a plain root
       column — `DrizzleCriteria.assertNoUnresolvedOrderPlan` now rejects it, naming the field
       (`drizzle.criteria.ts`, test in `drizzle.criteria.spec.ts`).
    2. An unknown column at the end of a scoped to-many path, or an unknown plain root column in a
       mixed list, compiled to broken/empty SQL — `buildScopedOrderByCallback` now rejects both
       before building SQL (`drizzle.criteria.ts`, tests in `drizzle.criteria.spec.ts`).
    3. `assertJoinableRelations` lost its only covering tests when D5 moved the order-by-to-many
       rejection into the criteria — added a test reaching it via an aggregation `groupBy` on a
       to-many relation (`drizzle-catalyst.repository.spec.ts`).
    4. `administrative-area-level-1-country-search-sort.e2e-spec.ts` cases (a)/(b) sent identical
       requests — (a) now matches the generated list's shape (`where` + `relations: { country:
       true }`) and asserts the translated `country.name`.
    5. `legal-entity-country-search-sort.e2e-spec.ts` seeded only `en` — added an `es`
       (`APP_FALLBACK_LANG`) translation with a reversed-order name per country, plus a combined
       `where` + `order` + `relations` request asserting language-correct match, order and
       displayed name.
- [x] 10.2 SECURITY REVIEW: `/security-review` over the change's diff. Surface: `DrizzleCriteria` now
  builds SQL subqueries from a client-supplied order path and relation-node `where`, and the rewrite
  renames client `where`/`order` keys before the masked-property guard runs. Confirm that every value
  is a bound parameter, that no client string reaches the SQL text as an identifier (unknown columns
  and relations fail), that the path depth is capped, and that no masked property becomes reachable
  (design D9, BR-IAM-USER-002, BR-OAUTH-ACCESSTOKEN-002). Fix confirmed findings before 10.3.
  Done. No vulnerability introduced. Pre-existing gap recorded as accepted risk: companion keys
  absent from `FieldSchema` are not walked by the masked guard — no masked companion field exists
  today, so nothing is reachable.
- [x] 10.3 FINAL VERIFICATION: `judgment-day` with two blind judges (orchestrator verifies every severe
  finding → fix → one scoped re-judge) plus `/code-review high` (Framework mode), both in fresh
  context. The judges MUST judge test quality: for each new test, "would it fail if the logic it
  covers broke?". Record the verdict, then tick AC #5 of T-183.
  Done. 3 rounds, APPROVED. Round-1 CRITICAL masked-property ordering oracle fixed in `d091b04e8`;
  further fixes in `a8479766b`, `563531049`, `f9781c15f`, `17504ec14`, `9d23cea40`, `2aa7c3247`.
  `/code-review high` run in round 1.

## 11. Release

- [x] 11.1 Push and open the PR to `main` in Spanish, with M1-M5, the owner's review point on design
  D7, and the pending release step below in the body.
- [x] 11.2 Owner release step (not the implementer's): `pnpm release:core-back` as a MINOR
  (4.3.0 → 4.4.0), because `CoreAddI18nConstraintService` gains a public method and `DrizzleCriteria`
  accepts a new order shape. After the release, raise the scaffold floor in
  `packages/cli/src/templates/backend/application/package.json:33` to `^4.4.0` through the packager
  mechanism. Record both in the PR body as pending owner steps.
  Done: the owner released 4.4.0 (commit `127633bae`, tag `core-back-v4.4.0`, npm `latest` = 4.4.0).
  The floor is raised at its source, `scripts/packager/backend/application.mjs`, and mirrored by
  `node scripts/packager/publish.mjs` into the scaffold `package.json`.

> **No `/business-rules:promote` task.** The proposal declares only `mantiene` and no `Nuevas`.
> **No `/harness-rules:promote` task.** No such lifecycle exists, and no HR is derogated.
