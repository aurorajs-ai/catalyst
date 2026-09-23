## Context

See `proposal.md` — Why. This change is scope B of the archived change
`2026-09-23-i18n-table-through-relations` (T-182), which extended the ROOT read of
`2026-07-17-add-i18n-table-codegen` to a relation's sub-record. It keeps their vocabulary:
*companion* (the `<agg>_i18n` table), *companion relation label* (`<module>I18n`, from
`getI18nTableRelationLabel`), *flatten* (copy the single companion row onto the record, then drop
the relation key), *rewrite* (new here: turn a reference to a translated field into a reference to
the companion).

What exists and is reused unchanged:

| Link | Where | What it gives |
| --- | --- | --- |
| Relation key inside `where` = EXISTS on the parent | `drizzle.criteria.ts:366-401` (`translateWhereClause` passes a non-leaf key through as a nested node); drizzle `relationsFilterToSQL` (`relations.js:624-632`) | `where: { countryI18n: { name, langId } }` compiles to `exists (select … from common_country_i18n f0 where f0.country_id = d0.id and …)` on the rows query AND on `$count` (`compileWhereSql`, `drizzle-base.repository.ts:146-148`) |
| Language resolution | `core-add-i18n-constraint.service.ts:82-109` | `Content-Language` → langs cache (`common/langs`) → `APP_FALLBACK_LANG`; `*` means every row |
| Scope node of the displayed row | `add()` writes `relations.countryI18n = { where: { langId: { eq } } }` (root, unconditional) or `relations.country.relations.countryI18n` (through, only when `country` is requested — T-182 D5) | the node that selects the translation the flatten shows |
| query + constraint merge | `drizzle.criteria.ts:206-226` (`lodash.merge`, `where` combined under `and`) | a rewritten `where` in either statement survives the merge |
| RQB v2 order callback | drizzle `relations.d.ts:121-123`, `relationsOrderToSQL` (`relations.js:638-646`); called with the ALIASED root table (`pg-core/dialect.js:424,428`, alias `d0`) | an `orderBy` function can return `SQL` expressions correlated to `d0` |
| Relation registry | `db._.relations[queryKey].relations`, already read by `resolveRelationsContext()` / `resolveRelationJoins()` (`drizzle-base.repository.ts:160-254`); drizzle exports `relationToSQL`, `relationsFilterToSQL`, `aliasedTable`, `getTableAsAliasSQL` (`drizzle-orm/index.js:19`) | the join condition of every hop, and a filter compiler that binds values as parameters (`eq(column, value)`, `relations.js:551`) |
| Masked-property guard | `masked-property-query.guard.ts`, called from every repository compose/count hook | sees the statement AFTER the handler, BEFORE translation |
| Frontend search/filter/sort builders | `buildSearchWhere` / `buildFilterWhere` produce `{ country: { name: { iLike } } }`; `buildSortOrder` produces `[{ field: 'country.name' }, { field: 'rowId', dir: 'desc' }]` (`frontend/src/@aurora/components/data-table/lib/build-sort-order.ts:24-40`, the `rowId` fallback is always appended) | the exact shapes the backend must accept |

## Goals / Non-Goals

**Goals:**

- Search and sort by a `table`-i18n field behave as if the translated value were a column of the row,
  in the request language, with no duplicate rows and no change to what loads.
- The generated handler states only WHAT is translated (from the YAML). The tree walk and the SQL are
  written and tested once, in core-back.
- Every new failure mode is loud and names the field.

**Non-Goals (design level, beyond the proposal's):**

- No change to the DSL wire shape, the DSL validator, or the masked-property guard's logic.
- No change to `add()`'s behaviour.
- No change to the core-builder fallback for to-one ordering or for aggregation.

## Decisions

### Decisions taken by the owner (recorded, not re-opened)

#### D-A — The backend maps the client's vocabulary onto the companion

The client sends `name` (own list) and `country.name` (through a relation), the same keys it reads
after the flatten. The backend rewrites them.

- *Rejected: the frontend declares the real path (`countryI18n.name`).* It gives the client two
  vocabularies (it reads `name` and writes `countryI18n.name`), it leaks the storage model, the client
  would have to send the `langId`, and the sort work in the backend is needed anyway.

#### D-B — Search runs in the request language

`Content-Language` → `APP_FALLBACK_LANG`, the same resolution as `add()`. With `*` the search matches
any translation.

- *Rejected: always every translation.* The row would match by a text the user cannot see in it.

#### D-C — Search is an EXISTS filter on the companion

Own list: `where: { countryI18n: { name: {…}, langId: { eq } } }`. Through a relation:
`where: { country: { countryI18n: {…} } }`. EXISTS never multiplies parent rows. Measured statically:
`translateWhereClause` passes relation keys to RQB untouched. Not yet executed at runtime, so it is
the first RED/GREEN measurement (tasks 1.1 and 1.3) and a STOP condition (task 1.5).

#### D-D — Sort is a correlated scalar subquery in the RQB v2 order callback

`ORDER BY (SELECT i.name FROM common_country_i18n i WHERE i.country_id = d0.id AND i.lang_id = $1)`,
and through a relation correlated on `d0.country_id`. It stays on the RQB path. There are no
duplicates by construction, and if the subquery ever returns two rows Postgres fails loudly.

- *Rejected O2: a filtered LEFT JOIN in the core-builder fallback.* `buildCoreFallbackSelect`
  (`drizzle.criteria.ts:277-334`) joins only `eq(fk, pk)`; `assertJoinableRelations`
  (`drizzle-base.repository.ts:290-306`) rejects to-many on purpose; `resolveColumn` (543-558) goes
  one level only; the fallback loads `with` through a second query. It would mean removing the guard
  that protects against duplicate parent rows.

### D1 — The rewrite lives in core-back, called from the generated read handler

Three layers could turn `name` into `countryI18n.name` + `langId`:

- **(a) Inline in the generated handler.** The template would emit the tree walk (nested
  `and`/`or`/`not`, grouping, collisions) into every read handler of every consumer.
- **(b) A core-back method called by the generated handler with the field list.** The walk lives
  once and is tested once. The template emits one line per case with the list from the YAML.
- **(c) The persistence layer (`DrizzleCriteria` or the repository).** It would need the list of
  translated fields and the language resolution (langs cache, `APP_FALLBACK_LANG`).

**Chosen: (b).** The knowledge splits along the right line: WHAT is translated is declared by the YAML
and emitted by the generator (golden rule 1); HOW a statement is rewritten is generic logic with edge
cases that deserve one test suite. It follows T-182 D2, which kept the i18n model in the application
layer.

- *(a) rejected*: the same non-trivial logic regenerated into 12+ files is tested only through render
  tests of the template, never as logic.
- *(c) rejected*: the persistence layer would learn the i18n model, and `FieldSchema` does not carry
  `i18nStrategy`, so it would infer at runtime what the generator knows at build time.

### D2 — New method on the existing `CoreAddI18nConstraintService`, not a new service

`rewriteI18nFieldReferences({ queryStatement, constraint }, i18nRelationPath, i18nFieldNames,
contentLanguage)` returns `{ queryStatement, constraint }`. `i18nRelationPath` has the same format as
`add()`'s second argument (`'countryI18n'`, `'country.countryI18n'`): the segments before the last
name the relation whose node is rewritten, the last one is the companion relation label. The language
is resolved by the same private code path as `add()` (extracted once, so both stay identical).

- *Alternative: a new `CoreI18nQueryRewriteService`.* Rejected. It needs the same dependencies
  (cache manager, config) and the same language resolution. Every handler that needs it already
  injects `CoreAddI18nConstraintService`, so a new service means a new provider registration and a
  new constructor parameter in every template, for no separation gain.
- *Alternative: widen `add()` to also rewrite.* Rejected. `add()` shapes `relations` on the
  constraint only, and T-182 made its contract precise. Mixing a second responsibility into it would
  change a public signature that has callers outside this change (create and update handlers).
- The method does not mutate its inputs: it returns new statements. `queryStatement` is the client's
  input and must reach the service unchanged apart from the rewrite (catalyst-field-schema
  `references/query-statement.md`).

### D3 — Where rewrite rules

For a path `P.<label>` (P empty for the root case), the method rewrites the `where` node reached by
walking the relation keys of `P` from the root node, and it walks `and` / `or` / `not` at every level
of that walk:

1. In the target node, every key in `i18nFieldNames` is removed and collected. All collected keys go
   into ONE companion node `<label>: { <field>: <leaf>, …, langId: { eq: <id> } }`, so several
   translated fields in the same node match the SAME translation row. Under `*` no `langId` is added.
2. A `where` subtree under any other relation key is not touched: its `name` belongs to another
   table.
3. If the target node already has a `<label>` key (a client that wrote the companion filter itself),
   the two are combined under `and`, never overwritten.
4. `not: { name: … }` becomes `not: { countryI18n: { name: …, langId } }` = "no translation in my
   language matches". It stays consistent with the displayed value, except for the null case in
   Risks.
5. The same rewrite runs on `queryStatement.where` and `constraint.where` (the GraphQL `constraint`
   argument is client input too). Keys that are not translated fields are left byte-identical.

Mechanism: the leaf-vs-node test is the same one the validator and the criteria use (every key is a
`WHERE_OPERATOR`). The walk is depth-capped at `DEFAULT_MAX_DEPTH`, like the guard.

### D4 — Order rewrite, and where the sort takes its language from

The method rewrites a top-level `order` clause `name` into `countryI18n.name`, and `country.name` into
`country.countryI18n.name`. The clause carries no language. The criteria takes the scope from the
relation node of the SAME path in the merged statement's `relations` block, which is exactly the node
`add()` writes to select the displayed translation (D5).

Candidate carriers for the language of the sort:

- **(a) The relation node `where` that `add()` already writes.** No new channel. The sorted value is,
  by construction, the value the flatten shows: both come from the same node.
- **(b) An internal option outside the DSL** (e.g. a key in `handlerMeta.meta` read by the criteria).
  A second, invisible channel for query semantics; the criteria would read an i18n-shaped side input;
  the sort and the display could diverge (two sources for "which translation").
- **(c) A `where` on the order clause itself** (`{ field, dir, where }`). A public DSL change: the
  validator is default-deny on `ORDER_CLAUSE_KEYS`, so every client could send it, and the guard
  would have a new block to walk.

**Chosen: (a).** It needs no new surface, and it keeps one source of truth for "which translation".

### D5 — `DrizzleCriteria` compiles a scoped to-many order as a correlated subquery

`translate()` / `implements()` gain an optional third argument, the relations context the repository
already resolves (`resolveRelationsContext()`); `translateStatement` passes it. The port
`ICriteria.implements(queryStatement, cQMetadata)` is unchanged (an extra optional parameter is
assignable to it). The classification stays in the criteria, the single RQB translation seam
(`drizzle-persistence-engine`, "Single DSL to RQB v2 translation seam").

For each dot-path order clause, the criteria walks the segments over the registry:

- all hops to-one → today's behaviour (core-builder fallback), unchanged;
- shape `[to-one]? to-many column` → **scoped to-many clause**;
- any other shape that crosses a to-many hop → error naming the field (non-goal shapes).

If the list contains at least one scoped to-many clause, the WHOLE list compiles to an RQB `orderBy`
callback, because the fallback `rowId` clause (`buildSortOrder`) is always in the same list:

- a plain field → the aliased root column;
- a scoped to-many clause → a correlated scalar subquery, built hop by hop with the registry's
  relation objects (`relationToSQL(relation, source, aliasedTarget)` for each join condition) and
  filtered by the translated `where` of the matching node of `translation.with`, compiled with
  `relationsFilterToSQL` (values bound as parameters). Subquery aliases use their own prefix, so they
  never collide with the RQB `d<n>` / `f<n>` aliases;
- a to-one dot-path in the same list → the same subquery builder with no scope (a to-one hop returns
  at most one row by construction). It is the same code path, not a second feature.

Loud failures, each naming the order field: the matching node is absent, is `true`, or has no
`where` (D6, D7); the column does not exist on the target table (never interpolated); Postgres
returns more than one row for the subquery (a scope that does not select one child).

- *Alternative: let the repository classify after translation.* Rejected. It would move RQB
  knowledge out of the criteria seam and split one decision across two classes.
- *Alternative: generalise to any to-many order, any depth.* Rejected (golden rule 3). The accepted
  shape is the one the companion needs. The walker is written so that the bound is a single check.
- *Alternative: replace the core-builder fallback for to-one order with subqueries.* Rejected. It
  works today, and a mixed list is the only place where the subquery builder handles a to-one hop.

### D6 — Sort under `Content-Language: *` fails loudly

Under `*`, `add()` writes `countryI18n: true`, so the node has no scoping `where`, and the criteria
rejects the order (D5).

- *Alternative: order by `min(name)` over every translation.* Rejected. The response shows
  `countryI18n[0]`, an arbitrary row, so the list would look unsorted with no error.
- *Alternative: let Postgres fail ("more than one row returned by a subquery").* Rejected. It depends
  on the data: a test with one translation per country stays green, and the error is an opaque 500.
- The frontend lists never send `*` (measured: `Content-Language` is set only by the
  `custom-field-*` and `fixture` resolvers, always to a concrete language).

### D7 — Through a relation: search needs no requested relation, sort does

- **Search**: the rewrite resolves the language itself and writes the `langId` into the `where`, so
  it does not depend on T-182's D5 guard. A search on `country.name` works with or without
  `relations.country`, and it loads nothing.
- **Sort**: the scope is the node `add()` writes only when `country` is requested (T-182 D5). A sort
  by `country.name` without `relations.country` fails loudly, naming the field.

Alternatives for the sort case:

- *Make the rewrite call `add()` for the order's path, so the node always exists.* Rejected. It loads
  `country` and its companion for a client that did not request them, which breaks the T-182
  requirement "Read handlers translate a table-i18n relation only when it is requested" (golden
  rule 1: the client's `relations` declares what loads).
- *Carry the scope outside the DSL (D4 b).* Rejected in D4.
- Cost accepted: nobody sorts by a column it does not load. The generated lists derive `relations`
  from the same column definitions that make the column sortable (`getRelationsNode`), so the case
  cannot happen from the admin panel. The owner confirms this at proposal review, because the task
  text asked that sort "must still work" without the relation. If he chooses the first alternative,
  the change is one generated line plus the spec scenario "sort without requesting the relation fails
  loudly".

### D8 — Handler scope: `find`, `get`, `paginate`

These three accept a client `queryStatement` with `where` and `order`. `find-by-id` receives an id
and a `constraint` that no client fills with a filter or an order, and the write handlers
(`update`, `delete` with a statement) and `count`/`max`/`min`/`sum` have no client that references a
translated field. Adding the call there later is one generated line each.

The template emits, after the existing `add()` calls:

- root case (`isI18nTable`): one unconditional `rewriteI18nFieldReferences(..., '<label>', [...])`;
- per covered relation: one unconditional
  `rewriteI18nFieldReferences(..., '<relation>.<label>', [...])` — unconditional because search must
  work without the relation (D7), and the call is a no-op when no translated field is referenced.

### D9 — Masked-property guard: it sees the final statement, and masked fields are never rewritten

The rewrite runs in the handler; the guard runs later, in the repository hooks, on the merged and
rewritten statement. The guard resolves keys through `FieldSchema`, and the companion relation key
(`countryI18n`) is not in `FieldSchema`, so the guard skips everything under it.

That would be a bypass if a masked field were rewritten: `i18nStrategy: table` explicitly allows
`isI18n` on a `password`/`secret` property (`packages/cli/src/generator/handlers/back.handler.ts:111-114`
only rejects it under `embedded`). So the generated list excludes masked-on-read types
(`isMaskedReadProperty`). A reference to a masked translated field reaches the guard under its
declared name and is rejected, exactly as today (BR-IAM-USER-002, BR-OAUTH-ACCESSTOKEN-002 keep their
guarantee).

- *Alternative: run the guard inside the rewrite, before renaming.* Rejected. It would be a second
  copy of a check that already runs on every repository call (a safety net over a problem the list
  avoids at its source — golden rule 2).
- The guard's code comment "the criteria layer resolves a dot-path with exactly ONE hop" becomes
  false with D5. It is corrected; the guard's logic does not change, and the new criteria path caps
  the depth at two relation hops.

### D10 — Frontend: the display-only branch is removed, and the column is filterable too

The FK branch of `__module_name__.columns.ts.eta` loses its `isTableI18nDisplayField` sub-branch, so a
`table`-i18n text display field is emitted exactly like a plain text display field: `sortable`,
`searchable`, `filterable`, no explicit `header`, no reason comment. `TargetDisplayFieldInfo`
loses `isTableI18nDisplayField`, whose only reader is that branch (measured:
`cross-schema-resolver.ts:117,180-194` and its tests).

- *filterable, decided yes*: `buildFilterWhere` emits the same nested shape as `buildSearchWhere`
  (`{ country: { name: { <op> } } }`, catalyst-data-table-management "What the builders do
  automatically"), and D3 is operator-agnostic, so every filter operator works through the same
  rewrite.
- *Alternative: keep the flag and emit the flags explicitly in the branch.* Rejected. The output
  would be identical to the plain branch, so the flag would be dead code.
- The country's own `country.columns.ts` already declares the flags. Nothing to change there.

### D11 — Generator helper: the queryable field list

`I18nTableRelationInfo` (`getI18nTableRelations`) gains `queryableI18nFieldNames`: its
`i18nFieldNames` minus masked-on-read types. The root case gets the same list from one helper next to
`getI18nProperties`, so the root and the relation lists cannot drift. `i18nFieldNames` stays as it is
for the flatten, which must copy every translated field (masking happens later, in `@Format`).

### D12 — Test strategy

- **Runtime first** (`pnpm --filter aurora-back exec vitest run --config ./vitest.config.e2e.ts <file>`):
  the e2e files of task group 1 are written before any code and must be RED on the measured
  errors. Two languages (`es` = `APP_FALLBACK_LANG`, `en`) are seeded for every country. Asserts are
  scoped to the seeded rows (the database already holds the seeded catalog of countries).
- **core-back** (`pnpm --filter @aurorajs.dev/core-back test`, vitest, scoped with
  `exec vitest run <file>`):
  - `core-add-i18n-constraint.service.spec.ts`: one case per rule of D3 and D4, `*`, unknown
    language fallback, inputs not mutated, and an `add()` regression case (deep equality with today).
  - `drizzle.criteria.spec.ts`: classification cases of D5 (to-one only → `core`, unchanged; scoped
    to-many → `rqb` with a callback; unscoped / `true` / unsupported shape → error).
  - a SQL-level test with the real drizzle query builder over a lazy `Pool`, the pattern of
    `drizzle-base.repository.spec.ts:127-175`: `findMany(...).toSQL()` for a two-table schema shows
    one correlated subquery in `order by`, the language id in `params` (never in the SQL text), and
    no extra join.
  - Every test must fail if the logic it covers is broken: no mock of the rewrite itself.
- **CLI** (`pnpm cli:test`, mocha render-and-assert): the helper (`queryableI18nFieldNames`, masked
  excluded), the `find`/`get`/`paginate` handler templates (root call, relation call, both, neither
  = byte-identical, `find-by-id` unchanged), the columns template (the `table`-i18n branch is
  identical to the plain text branch), and the existing typecheck harness over the rendered handler.
- Generated consumer files are not TDD'd (`@aurora-catalyst-generated`). The template tests and the
  e2e cover them.

## Data flow

```
client ── POST /graphql  Content-Language: en
          commonPaginateAdministrativeAreasLevel1(query: {
            relations: { country: true },
            where: { or: [{ country: { name: { iLike: '%ger%' } } }] },
            order: [{ field: 'country.name', dir: 'asc' }, { field: 'rowId', dir: 'desc' }] })
   │
   ▼
Handler.main (generated)
   │  'country' requested ──► constraint = add(constraint, 'country.countryI18n', 'en')
   │       constraint.relations.country.relations.countryI18n = { where: { langId: { eq: <en> } } }
   │  { queryStatement, constraint } = rewriteI18nFieldReferences(…, 'country.countryI18n', ['name', …], 'en')
   │       where  → { or: [{ country: { countryI18n: { name: { iLike }, langId: { eq: <en> } } } }] }
   │       order  → [{ field: 'country.countryI18n.name', … }, { field: 'rowId', … }]
   ▼
Service ─► repository.paginate
   │  compose hook: masked-property guard on the merged statement (D9)
   │  $count(where) ── EXISTS(country ⋈ EXISTS(country_i18n, lang = $1))           (D-C)
   │  findMany: DrizzleCriteria + relations context (D5)
   │     order callback ── (select o1.name from common_country o0 …
   │                          join common_country_i18n o1 … where o0.id = d0.country_id
   │                          and o1.lang_id = $2) asc, d0.row_id desc               (D-D)
   ▼
rows (each area once) ─► flatten country (T-182) ─► @Format ─► client
```

## Risks / Trade-offs

- [The runtime EXISTS on the companion (D-C) is measured only statically] → tasks 1.1 and 1.3 run it
  first; task 1.5 is a STOP condition.
- [Cross-BC `where` (legal-entity → country → countryI18n) relies on the merged relations registry,
  measured for `with` in T-182 M2 but not for `where`] → task 1.4 measures it before any code.
- [`isNull: true` on a translated field matches a translation row whose value is null, not a row with
  no translation in that language, while the flatten shows `null` for both] → accepted; no client
  sends it (the builders emit `iLike`). Recorded in the skill.
- [A row with no translation in the request language sorts as NULL (Postgres: last in `asc`, first
  in `desc`)] → accepted; it matches the nullable read contract of `table` fields.
- [The companion relation key is invisible to the masked-property guard, in `where` since T-182's
  shape existed and now in `order`] → no `table`-i18n aggregate declares a masked field today
  (measured: `common/country`, `fixture/custom-field-parent`); D9 keeps the rewrite from creating a
  path. Stated for the security review (task 8.2), no code.
- [Sort by `country.name` without `relations.country` fails] → D7, confirmed by the owner at review.
- [The subquery runs per candidate row] → the companion has the unique `(country_id, lang_id)` index,
  which serves the lookup. Lists paginate server-side.
- [External consumers need the new core-back] → minor release 4.4.0 (task 7.5). The monorepo backend
  consumes `workspace:*`.

## Migration Plan

1. Task group 1 (RED e2e, STOP conditions).
2. core-back: rewrite method, then the criteria order path (tests first).
3. Generator helper and templates, backend then frontend (tests first).
4. Regenerate the consumers, reconcile `.origin` files. The e2e files go GREEN.
5. Skills, registry, packager mirror, `pnpm cli:test` (last file-writing step).
6. Owner releases core-back 4.4.0 and raises the scaffold floor.

Rollback: revert the templates and regenerate. Both core-back additions are additive: a caller that
never calls the new method and never orders by a to-many path is unaffected.

## Measurements

Static, measured while writing this design:

- **S1** Every line reference in the task text holds on `main`: `translateWhereClause` 366-401,
  `whereToSql` 351, `buildCoreFallbackSelect` 277-334, `hasRelationOrderColumn` 493-495,
  `toRqbOrderBy` 497-503 (object form only, no callback today), `resolveColumn` 543-558,
  `assertJoinableRelations` 290-306, `countryI18n` to-many in `common.relations.ts:22-27`, unique index
  in `common-drizzle-country-i18n.schema.ts:33`.
- **S2** `buildSortOrder` always appends `{ field: 'rowId', dir: 'desc' }` when the sort does not
  contain it (`build-sort-order.ts:38-40`). A list sort by `name` therefore always sends a MIXED order
  list, which is why D5 compiles the whole list in one callback.
- **S3** RQB calls the order callback with the aliased root table (`d0`) and aliases filter subqueries
  `f<depth>` (`pg-core/dialect.js:424-428`, `relations.js:626`).
- **S4** `i18nStrategy: table` allows a masked translated field (`back.handler.ts:111-114`), which is
  why D9 excludes them from the list.
- **S5** The paginate `total` counts the constraint only; `count` counts the merged statement
  (`drizzle-catalyst.repository.ts:48-63`). A client `where` never reaches `total`.

Runtime, filled during apply (task group 1):

- **M1** Own list search, two languages — RED, measured on `main`
  (`backend/test/acceptance/common/country-i18n-search.e2e-spec.ts`, cases (a)-(e)). All five fail
  with the same GraphQL error, thrown before translation reaches SQL:
  `DrizzleError: Unknown relational filter field: "name"` (`code: INTERNAL_SERVER_ERROR`, raised by
  `relationsFilterToSQL`, `drizzle-orm/relations.js:625`, via `DrizzleCriteria.whereToSql`,
  `drizzle.criteria.ts:351`). Matches S1 exactly.
- **M2** Own list sort, two languages, no duplicates, `*` — RED, measured on `main`
  (`backend/test/acceptance/common/country-i18n-sort.e2e-spec.ts`, cases (a)-(e)). All five fail with
  Postgres `42703`: `column d0.name does not exist` (`errorMissingColumn`), wrapped as
  `DrizzleQueryError: Failed query: ... order by "d0"."name" asc ...`. Matches S1 exactly. Case (f)
  (`Content-Language: *`) is GREEN today, for the SAME underlying reason (no rewrite exists yet, so
  ordering by `name` always hits the missing column regardless of language) — the assertion (an
  error whose message names `name`) holds both before and after this change, for different reasons
  (today: missing column; after D6: an explicit loud rejection).
- **M3** Through-relation search and sort (`administrative-area-level-1`) — RED, measured on `main`
  (`backend/test/acceptance/common/administrative-area-level-1-country-search-sort.e2e-spec.ts`).
  Search cases (a)-(b) fail with the same `Unknown relational filter field: "name"` as M1 (the `where`
  under `country` reaches the same `relationsFilterToSQL` call). Sort cases (c)-(d) fail differently
  from M2's own-list sort: the core-builder fallback (`buildCoreFallbackSelect`) resolves the
  `country.name` dot-path, fails to find a `name` column on `common_country`, and emits an EMPTY
  identifier into the `ORDER BY` clause — Postgres `42601` (`syntax_error`, `scanner_yyerror`):
  `syntax error at or near "asc"` (`order by  asc, "common_administrative_area_level_1"."row_id" desc`,
  note the blank between `order by` and `asc`). Case (e) (sort with no `country` in relations) is
  GREEN today: the same dot-path resolution failure fires whether or not the relation was requested,
  so the assertion (an error naming the field) already holds — for a different reason than the final
  D7 rejection (today: unresolved column; after: an explicit "relation node has no scoping `where`"
  check).
- **M4** Cross-BC through-relation search and sort (`legal-entity`) — RED, measured on `main`
  (`backend/test/acceptance/business-partner-portal/legal-entity-country-search-sort.e2e-spec.ts`).
  The search case fails with `Unknown relational filter field: "name"` (same as M1/M3, cross-BC
  makes no difference to this error). The sort case fails with the SAME Postgres `42601` syntax error
  as M3's sort cases (`syntax error at or near "asc"`, empty identifier from the unresolved
  `country.name` core-builder fallback). The cross-BC probe (hand-written
  `where: { country: { countryI18n: { name, langId } } }`) is GREEN: 200, no errors, exactly one row
  (the seeded row matching the `en` marker).
- **M5** D-C premise: a hand-written companion EXISTS (`where: { countryI18n: { name, langId } }`)
  executes on the RQB rows query and on `$count` — GREEN, measured on `main`
  (`backend/test/acceptance/common/country-i18n-search.e2e-spec.ts`, "M5 probe"): 200, no errors,
  `count: 1`, one row, matching the D-C premise exactly.

**No STOP triggered (task 1.5).** Both the M5 probe (own list) and the M4 cross-BC probe are GREEN
on `main`. D-C (EXISTS on the companion, own list and cross-BC) holds; the design is not revisited.

GREEN, measured after regenerating the consumers (task 7.3, `pnpm --filter aurora-back exec vitest
run --config ./vitest.config.e2e.ts <file>`):

- **M1** `country-i18n-search.e2e-spec.ts` — 6/6 GREEN, including the M5 probe.
- **M2** `country-i18n-sort.e2e-spec.ts` — 6/6 GREEN. Case (f) (`Content-Language: *`) now asserts
  the D6 loud rejection (an explicit error naming `name`), no longer today's `42703` missing-column
  accident.
- **M3** `administrative-area-level-1-country-search-sort.e2e-spec.ts` — 5/5 GREEN. Case (e) (sort
  by `country.name` with no `country` in `relations`) now asserts the D7 loud rejection (the relation
  node has no scoping `where`), no longer today's unresolved-column `42601` syntax error.
- **M4** `legal-entity-country-search-sort.e2e-spec.ts` — 3/3 GREEN, including the cross-BC EXISTS
  probe.
- Regression, T-182: `administrative-area-level-1-country-relation.e2e-spec.ts` and
  `legal-entity-country-relation.e2e-spec.ts` — 9/9 GREEN, unaffected by the rewrite.
