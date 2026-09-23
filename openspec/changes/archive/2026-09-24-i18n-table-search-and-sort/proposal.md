## Why

An aggregate with `i18nStrategy: table` keeps its translated fields in a companion table
(`common_country` → `common_country_i18n`). The client reads those fields as plain scalars (`name`)
after the flatten, but it cannot search or sort by them: the parent table has no `name` column.
Backlog task **T-183** (scope B of `2026-09-23-i18n-table-through-relations`).

Evidence (measured on `main`):

- `commonPaginateCountries` with `where: { name: { iLike } }` fails with
  `DrizzleError: Unknown relational filter field: "name"`. It is thrown while compiling the `where`
  (`DrizzleCriteria.whereToSql`, `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:351`),
  so the count query and the rows query both fail.
- The same list with `order: [{ field: 'name' }]` fails with Postgres 42703
  `column d0.name does not exist` (predecessor design, Measurement M3; reproduced by the owner).
- The country list column (`frontend/src/app/domains/admin/apps/common/country/country.columns.ts:162-169`)
  marks `name` sortable, searchable and filterable, so the search box and the sort header of the
  country list both fail today.
- Through a relation, T-182 made the `country.name` column display-only in four lists
  (`common/administrative-area-level-1/2/3`, `business-partner-portal/legal-entity`), emitted by
  the `isTableI18nDisplayField` branch of
  `packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`.

## What Changes

Decisions already taken by the owner, recorded in `design.md` (D-A to D-D):

- The **backend** maps the client's vocabulary onto the companion. The client keeps sending the key
  it reads after the flatten: `name` on the country's own list, `country.name` through a relation.
- Search runs in the **request language** (`Content-Language`, else `APP_FALLBACK_LANG`, the same
  resolution the read already uses). With `*` it searches every translation.
- Search is an EXISTS filter on the companion
  (`where: { countryI18n: { name: {…}, langId: { eq } } }`). EXISTS never multiplies parent rows.
- Sort is a correlated scalar subquery inside the RQB v2 `orderBy` callback, on the RQB path. The
  companion's unique `(country_id, lang_id)` index makes it one row per parent.

The change:

- **core-back, i18n service**: `CoreAddI18nConstraintService` gains one public method that rewrites
  every reference to a translated field in a statement's `where` and `order` into a reference to the
  companion. It walks nested `and` / `or` / `not`. It adds the language filter to the `where`. It
  applies to the aggregate's own fields (`countryI18n`) and to the fields of a relation
  (`country.countryI18n`). It resolves the language exactly like `add()`.
- **core-back, `DrizzleCriteria`**: a top-level `order` dot-path whose relation chain ends in a
  to-many relation compiles to a correlated scalar subquery in the RQB v2 `orderBy` callback. The
  subquery is scoped by the `where` of the SAME relation node that `add()` already writes into
  `relations` (the node that selects the displayed row). A to-many order with no scoping `where`
  fails loudly with a message naming the path. Ordering by a to-one relation column keeps today's
  core-builder path.
- **Generator, backend**: the `find`, `get` and `paginate` read handlers of a `table`-i18n aggregate,
  and of a module with a cardinality-one relation into one, emit one rewrite call per case, with the
  list of translated fields taken from the YAML. Masked-on-read fields (`password`, `secret`) are left
  out of that list, so the masked-property query guard still rejects them by their declared name.
- **Generator, frontend**: the display-only branch for a relation column over a `table`-i18n display
  field is removed. That column becomes sortable, searchable and filterable again, like any text
  relation column.
- **Consumers**: regenerate `common/country` (backend) and `common/administrative-area-level-1`,
  `-2`, `-3` and `business-partner-portal/legal-entity` (backend and frontend). Nothing changes in
  any YAML.

### Non-goals

- Relation paths deeper than one to-one hop before the companion, and to-many relations INTO a
  `table`-i18n target. No consumer has either (all five relations into `common/country` are
  many-to-one).
- Ordering by a to-many relation in general. The new `DrizzleCriteria` branch accepts exactly the
  shape the companion needs (at most one to-one hop, then one scoped to-many hop, then a column).
- Sorting under `Content-Language: *`. There is no single displayed translation to sort by, so it
  fails loudly (design D6).
- The `find-by-id` handler, the write handlers that accept a statement (bulk `update`, `delete`) and
  `count`/`max`/`min`/`sum`. No client sends a translated-field reference there.
- The `embedded` strategy. Its jsonb map is a column of the row.
- Regenerating the `fixture` bounded context (`fixture/custom-field-parent`,
  `fixture/custom-field-child`). They pick up the templates on their next regeneration.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `data-i18n-table-codegen`: adds search and sort by a `table`-i18n field in the request language,
  on the aggregate's own list and through a cardinality-one relation, and the generated rewrite call
  in the read handlers.
- `frontend-module-generator`: removes the display-only rule for a relation column over a
  `table`-i18n display field and replaces it with the sortable, searchable and filterable rule.
- `aurora-query-dsl`: the top-level `order` dot-path also accepts a path that ends in a to-many
  relation scoped to one row by its `relations` node.
- `drizzle-persistence-engine`: the core-builder fallback for ordering is limited to to-one relation
  columns; a scoped to-many order stays on the RQB path as a correlated subquery.

## New framework surface

This change adds framework surfaces. None of them is built until the owner consents after reading
this section.

1. **`CoreAddI18nConstraintService.rewriteI18nFieldReferences(...)`** — a new public method of an
   existing exported service (`@aurorajs.dev/core-back`). No new class, provider or module.
   - *Reason*: the where-tree walk (nested `and` / `or` / `not`, several translated fields in one
     node, a client node that already names the companion) is generic logic. It must live and be
     tested once. The generated handler only states which fields are translated (golden rule 1).
   - *Conflicts checked*: `add()` only shapes `relations`, it never touches `where` or `order`.
     `DrizzleCriteria` cannot resolve the language: it would have to learn the langs cache and
     `APP_FALLBACK_LANG`, which T-182 D2 kept in the application layer. A frontend path mapping was
     rejected by the owner (D-A).
   - *Impact*: minor release of core-back (4.3.0 → 4.4.0). Additive: `add()` is unchanged.
   - *Documentation*: `.claude/skills/catalyst-langs/SKILL.md` §4 and
     `backend/.claude/skills/catalyst-field-schema/references/query-statement.md`.
2. **`DrizzleCriteria`: order by a scoped to-many relation column** — `translate()` / `implements()`
   gain an optional relations-context argument, and a dot-path `order` that ends in a to-many hop
   compiles to a correlated subquery in the RQB v2 `orderBy` callback. The DSL wire shape does not
   change, but its accepted semantics grow, and any client can use them.
   - *Reason*: the only way to sort by a companion column without duplicating parent rows and without
     leaving the RQB path.
   - *Conflicts checked*: the core-builder fallback (`buildCoreFallbackSelect`,
     `drizzle.criteria.ts:277-334`) joins only `eq(fk, pk)`, resolves one hop
     (`resolveColumn`, 543-558), and `assertJoinableRelations`
     (`drizzle-base.repository.ts:290-306`) rejects to-many joins on purpose. Loosening that guard
     would reintroduce duplicate parent rows (rejected O2, design D-D).
   - *Impact*: the same minor release. The masked-property guard still runs before translation, on
     the final statement (design D9).
   - *Documentation*: `.claude/skills/catalyst-query-dsl/SKILL.md` (order dot-path rules) and its
     `references/query-language.md`; `catalyst-field-schema/references/query-statement.md`
     (core-builder fallback section); `frontend/.claude/skills/catalyst-data-table-management/SKILL.md`
     (relation-column limitations).
3. **Generated backend code shape**: in the `find`, `get` and `paginate` handlers, one
   `rewriteI18nFieldReferences(...)` call for the aggregate's own translated fields and one per
   cardinality-one relation into a `table`-i18n target. No new file, template or provider.
4. **Generated frontend code shape**: the relation column over a `table`-i18n display field loses its
   display-only branch. The generator-internal flag `TargetDisplayFieldInfo.isTableI18nDisplayField`
   is removed with it (its only reader is that branch).

## Business rules affected

- `BR-COMMON-LANG-001` — mantiene. The search filter and the sort scope use the stable `CommonLang`
  UUID from the `common/langs` cache, like the read.
- `BR-COMMON-LANG-002` — mantiene. The search language comes from `Content-Language` with the
  server-side fallback to `APP_FALLBACK_LANG`. `environment.lang` is not involved.
- `BR-BPP-LEGAL-ENTITY-002` — mantiene. The `legal-entity` read handlers are regenerated. The rewrite
  touches only `country.<translated field>` references, and `@Format` still masks
  `mailboxCredentials` on every read.
- `BR-IAM-USER-002`, `BR-OAUTH-ACCESSTOKEN-002` — mantiene. The masked-property query guard runs in
  the repository hooks on the rewritten statement. Masked fields are never rewritten, so a
  reference to one still reaches the guard under its declared name and is rejected.

### Nuevas

None.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. The consumers are regenerated, and every `.origin` is reconciled one file
  at a time, relevance first, then authorship. No hand edit of a generated file.
- `HR-MODES-001` — COMPLY. The change runs in Framework mode because it touches `packages/core-back`
  and `packages/cli`. The consumer edits are regenerated output.
- `HR-BARRELS-002` / `HR-BARRELS-004` — COMPLY. The handlers keep importing
  `CoreAddI18nConstraintService` from `@aurorajs.dev/core-back`. No new barrel or import surface.
- `HR-BRIDGES-002` — COMPLY. `legal-entity` → `country` search and sort use the declarative
  persistence relations only (existing exceptions E1 and E2). No new import from `@app/common` into
  `@app/business-partner-portal`, and no `*.field-schema.ts` changes.
- `HR-ACL-001` — COMPLY. The generated call passes string literals and statements typed
  `QueryStatement`. No `as unknown as` double cast.
- `HR-PERSISTENCE-001` — COMPLY. No write path changes.
- `HR-FLOWS-001` — COMPLY. No hand-written flow is added. All new backend code is generated.
- `HR-ARTIFACTS-001` — COMPLY. The packager mirror is regenerated with `scripts/packager/publish.mjs`
  as the last file-writing step, and its drift gate stays green.

## Impact

- `packages/cli/src/generator/domain/config.ts` (`UNACCENT_MAP.json`): a `type: json` scalar column
  is not unaccent-searchable — Postgres has no `iLike`/`~~*` operator for `json` (42883). Fixed
  for `common/country.administrativeAreas`, which blocked AC #1's country list search. `jsonb`
  keeps `UNACCENT_MAP.jsonb: true`, unchanged, out of this scope addition.
- `packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.ts` (+ spec).
- `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts` (+ spec) and
  `repositories/drizzle-base.repository.ts` (passes the relations context to the translation).
- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-query.guard.ts`:
  its comment that the criteria resolves exactly one hop becomes stale and is corrected. No logic
  change.
- `packages/cli/src/generator/domain/cross-schema-resolver.ts` (queryable translated-field names;
  `isTableI18nDisplayField` removed).
- `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/{find,get,paginate}/`:
  the `find`, `get` and `paginate` handler templates.
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`.
- Regenerated consumers: `common/country` (backend), `common/administrative-area-level-1/2/3` and
  `business-partner-portal/legal-entity` (backend and frontend).
- New e2e specs under `backend/test/acceptance/common/` and
  `backend/test/acceptance/business-partner-portal/`.
- Skills listed under "New framework surface", the skill registry, and the packager mirror.
- core-back release 4.4.0 and the scaffold floor raise (owner's release step).
