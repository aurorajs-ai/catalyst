## Context

See `proposal.md` — Why. This change extends the ROOT mechanism of the archived change
`2026-07-17-add-i18n-table-codegen` (its D5 "read with i18n join" and D6b "nullable read under
table") to a relation's sub-record. It keeps that change's vocabulary: *companion* (the
`<agg>_i18n` table), *companion relation label* (`<module>I18n`, from `getI18nTableRelationLabel`),
*flatten* (copy the single companion row onto the record, then drop the relation key).

What already exists and is reused unchanged:

| Link | Where | What it gives |
| --- | --- | --- |
| Nested relation nodes with their own `where` | `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:459-490` (`translateRelationsBlock` / `translateRelationNode`) | `country: { relations: { countryI18n: { where } } }` translates to an RQB v2 nested `with` |
| Recursive relation-name validation | `drizzle-base.repository.ts:337` (`assertKnownRelationsInWith`) | an unknown nested name fails loudly |
| query + constraint deep merge | `drizzle.criteria.ts:206-228` (`lodash.merge({}, query, constraint)`) | a client `country: true` in `query` and a server `country: {…}` in `constraint` combine into one node |
| Target schema load | `packages/cli/src/generator/domain/cross-schema-resolver.ts:148-162` (`getTargetDisplayFieldInfo` → `loadSchema`) | the generator already reads a relation target's `i18nStrategy` |
| `@Format` relation recursion | `packages/core-back/src/modules/type-handlers/functions/format-record.functions.ts:49-73` | formats a `cardinality: 'one'` sub-record against the target's `FieldSchema`, only for keys the schema lists |
| Root flatten, before `@Format` | `…/application/paginate/*.service.ts.eta` (`flattenI18n`), `@Format` on the handler's `main` | the service runs inside `main`, so its output is what `@Format` sees |

How clients request relations today (evidence for D5): lists build `query.relations` from their
column definitions (`getRelationsNode(get<Module>StandaloneColumns())` in
`frontend/…/administrative-area-level-1/data-access/administrative-area-level-1.resolvers.ts:26`),
and the relation column declares `relation: { association: 'country' }`. The detail screen calls
`queryFindById` with no relations, and it gets its country options from country's own translated
list. The e2e sends `relations: { country: true }` in `query`.

## Goals / Non-Goals

**Goals:**

- A `table`-i18n field read through a cardinality-one relation comes back in the request language,
  with the same fallback as the root (`Content-Language` → `APP_FALLBACK_LANG`; `*` = all rows).
- Nothing loads that the client did not request.
- The consumer's YAML stays as it is. The generator applies what the TARGET declares about itself.

**Non-Goals (design level, beyond the proposal's):**

- No shared runtime flatten helper in core-back (D3).
- No change to the Query DSL, `DrizzleCriteria`, or the repositories.
- No change to the root handlers of the `table`-i18n aggregate itself. Their `add` calls keep a root
  key.

## Decisions

### D1 — `add()` takes a dotted relation path

`add(constraint, 'country.countryI18n', contentLanguage)`. The segments before the last are relation
nodes, walked from `constraint.relations`. The last segment is the companion relation, and it gets
the same value the root case writes today: the `langId` filter, `true` for `*`, and "leave it alone"
when it is already present. Walking rules:

- missing intermediate → create `{}` and continue in its `relations`;
- intermediate `true` → replace with `{}` (same meaning, "load it", now able to carry `relations`);
- intermediate object → keep every key it has, add or extend its `relations`.

A path with no dot runs exactly today's code path. Existing callers and specs stay green unchanged.

- *Alternative: `string[]` (`['country', 'countryI18n']`).* Rejected. It changes the parameter type
  (a union or an overload) for no gain. The dot is already the DSL's relation-path separator
  (top-level `order.field: 'role.name'`, `resolveColumn` in `drizzle.criteria.ts:543-558`, the
  frontend column `id: 'country.iso3166Alpha2'`). Relation names are camelCase identifiers and never
  contain a dot, so the string is unambiguous.
- *Alternative: a new method (`addNested`).* Rejected. It is one more public surface for the same
  operation. The root case is the path of length one.

### D2 — The nested `add` is emitted in the read handlers, next to the root one

The `find`, `find-by-id`, `get` and `paginate` handler templates emit one `add` per cardinality-one
relation into a `table`-i18n target, on `constraint`, exactly where the root `add` sits. It reads the
locale from `handlerMeta?.meta?.contentLanguage` with the same comment. When the module is itself
`table`-i18n, both calls coexist and share the `contentLanguage` constant.

- *Alternative: resolve it inside the repository or in `DrizzleCriteria`.* Rejected. The
  persistence layer would have to know the i18n model (the langs cache, `APP_FALLBACK_LANG`). Today
  that knowledge lives in the application layer, and the root case already sets the precedent.
- *Alternative: a generic "translate every i18n relation" step at runtime (FieldSchema-driven).*
  Rejected. It infers from runtime metadata what the generator already knows at build time, and
  `FieldSchema` does not carry `i18nStrategy`. Golden rule 1: the generated code states what the YAMLs
  declare.

### D3 — Flatten: generated per service, not a shared core-back function

Each of the four read services gets one private `flatten<Relation>I18n(row)` method per such
relation, applied to every returned row next to the existing root `flattenI18n`. Its shape mirrors
the root one: when `row.<relation>` is present, take `<relation>.<label>?.[0] ?? {}`, copy the
translated fields onto the sub-record, and drop the `<label>` key. When `row.<relation>` is
`null`/absent (not requested, or a null FK), the row is returned untouched.

- *Alternative: `flattenI18nRelation(row, 'country', 'countryI18n', ['name', 'slug'])` exported from
  core-back.* Rejected, for three reasons.
  1. *Declarative before indirection*: the existing construct for this job is the generated
     `flattenI18n`. Extending it keeps one pattern. A shared helper would leave two, because the root
     one stays generated.
  2. Typing: a string-keyed generic helper cannot return the `@api/graphql` aggregate type without a
     cast. The generated method names the fields and types the companion row by intersection
     (`CommonCountry & { countryI18n?: Pick<CommonCountry, 'name' | 'slug'>[] }`), as the root does
     (HR-ACL-001).
  3. YAGNI: one target and four consumers. Extraction is justified once duplication hurts, and here
     the duplication is generated, so nobody maintains it by hand.
- *Cost accepted*: four services × N relations of generated boilerplate. Regenerated, never
  hand-edited.

### D4 — The flatten runs before `@Format`

The flatten lives in the service. The service runs inside the handler's `main`, and `@Format` wraps
`main`'s result. `@Format` then recurses into `country` with `CommonCountryFieldSchema`, which lists
`name` and `slug` (`backend/src/@app/common/country/domain/common-country.field-schema.ts:106,113`).
So the translated scalars get the varchar handler, exactly as at the root. It also matters for
security: every masking rule of the target (and of the host, e.g. `mailboxCredentials`,
BR-BPP-LEGAL-ENTITY-002) still runs on the final shape.

- *Alternative: flatten after `@Format` (in the resolver).* Rejected. `formatRecordInPlace` formats
  only keys the schema lists (`if (!(field.name in result)) continue`), so the formatter would never
  see `countryI18n.name`, and the flattened `name` would bypass `@Format`. It would also move logic
  into the transport layer.

### D5 — The nested relation is added only when the client already requested the parent relation

The handler guards each nested `add` with "is `<relation>` present in `queryStatement.relations` or
`constraint.relations`?" (only `constraint` for `find-by-id`, which has no `queryStatement`). One
guard line per relation, emitted in the template.

- *Alternative: always add it.* Rejected. `add` creates missing nodes (D1), so an unconditional call
  would eager-load `country` for every row of every query. Today a query loads only what the client
  requests (`relations` "shapes what loads" — `catalyst-query-dsl`). The change would add a
  `LEFT JOIN LATERAL` per row that GraphQL may then drop if `country` is not selected, and REST would
  start returning an object nobody asked for. Golden rule 1: the client's `relations` declares what
  loads.
- *Alternative: make `add` a no-op when the intermediate node is missing.* Rejected. `add` only sees
  `constraint`, and the list clients put `country` in `query.relations` (evidence in Context). It
  would silently never translate the main case.
- *Alternative: widen `add` to receive `queryStatement` too.* Rejected. It widens a public signature
  for a check that fits in one generated line.
- Merge check: the node `add` creates in `constraint` combines with the client's `country: true` in
  `query` through `lodash.merge` (object wins over `true`). Task 2.1 pins this with a
  `DrizzleCriteria` test, so it is measured, not assumed.

### D6 — `Content-Language` reaches the handler through the same channel as the root

The four read resolvers and the four read controllers (`find`, `find-by-id`, `get`, `paginate`) emit
`@ContentLanguage() contentLanguage?: string` and `meta: { contentLanguage }` inside the handler meta
when the module is `table`-i18n OR has at least one cardinality-one relation into a `table`-i18n
target. The gate is one computed boolean, reused by the handler, service, resolver and controller
templates. The parameter is appended after `@Timezone()`, so `@TenantConstraint` indices are
unchanged (as in the root case). REST gets the same treatment as GraphQL, because the header travels
on both.

- *Alternative: forward it on every module.* Rejected. It is a parameter with no reader on modules
  without any `table`-i18n link, which is noise in every generated resolver (YAGNI).

### D7 — Scope of handlers: the four read handlers only

The mutation handlers of a consumer are not touched:

- `create` returns `findByIdService.main(id, {}, handlerMeta)`, so no relation is loaded;
- `update-by-id` and `delete-by-id` return with the client's `constraint`, and no current client puts
  `relations` in a mutation's constraint (the generated mutations send the payload or the id only).

The flatten sits in `find-by-id`'s service, so any future path that loads the relation through it is
already null-safe (D3). If a client ever loads `country` in a mutation response, it gets today's
behaviour (`name: null`), not an error. Adding it then is one more guarded line.

### D8 — The generator's knowledge of the target's translated fields

A new helper in `cross-schema-resolver.ts`, `getI18nTableRelations(schema, cwd)`, returns for each
many-to-one relationship property, or one-to-one relationship property WITH an owned foreign key
column (BelongsTo — mirrors `isForeignKeyRelationshipProperty`), of `schema` whose target (loaded
with `loadSchema`) has `i18nStrategy: 'table'` and at least one `isI18n` property:
`{ relationField, i18nRelationLabel, i18nFieldNames }`. `i18nRelationLabel` comes from
`getI18nTableRelationLabel(targetSchema)` and `i18nFieldNames` from the same
`getI18nProperties` + `getPropertyName` chain the root templates use, so the root and nested names
cannot drift. It is exposed to templates through the existing `it.crossSchema` namespace. The result
is computed once per template render; the schema loader re-reads the target YAML from disk on every
call (`loadSchema`, `schema-loader.ts`), so each relation still costs one file read — no cache to
rely on.

- Multiple `table`-i18n relations in one module: the helper returns a list, and every template loops
  over it. One guarded `add`, one flatten method, one call site per relation.
- To-many relations, an inverse one-to-one with no owned foreign key column (HasOne — no physical
  column on this side to key the load from), and multi-hop paths are excluded by the helper
  (non-goals). The `add` path format (D1) would support the multi-hop case, but the flatten and the
  guard would need array and depth handling that no consumer needs; the HasOne case has no column to
  drive the load from at all.

### D9 — Frontend list column over a `table`-i18n display field is display-only (FK branch only)

`TargetDisplayFieldInfo` gains `isTableI18nDisplayField`, true when the target's display field is an
`isI18n` property under `i18nStrategy: 'table'`. Only the FK branch (many-to-one / BelongsTo
one-to-one — the owned-FK side the backend actually translates, per D8) of
`__module_name__.columns.ts.eta` emits the column with `id: '<rel>.<field>'` and no
`sortable`/`searchable`/`filterable`, plus a one-line comment: the value is translated server-side and
has no column on the target table. `header` is emitted explicitly in this branch (mirroring the m2m
branch's precedent below), since `applySortHeaders` only synthesizes a header for `sortable`
columns and this column loses that flag. The column stays `exportable`.

The has-one (inverse HasOne, no owned FK column) branch is a **non-goal**: the backend's D8 helper
never covers it (nothing translates the value server-side through that relation), so its column
keeps its pre-existing sortable/searchable/filterable behaviour unconditionally, identical to before
this change.

- *Alternative: also make the has-one branch display-only.* Rejected — measured as a defect during
  review: no consumer module reaches this shape, and doing so would silently drop
  sortable/searchable/filterable from a column whose value the backend never actually translates
  (the display-only comment would be a lie for that branch).
- *Alternative: hand-edit the regenerated `columns.ts` in each consumer.* Rejected. Every regen would
  bring back the broken flags, and HR-CODEGEN-001 would reconcile the same hunk forever.
- *Alternative: keep `iso3166Alpha2`.* Rejected. It is the workaround this change retires. The owner
  chose `country.name`.
- Precedent: the "non-text display field → not searchable/filterable" branch (Defect F) in the same
  template already makes the column's capabilities follow what the target declares; the m2m branch's
  explicit `header` alongside `label` is the precedent this D9 FK branch now reuses for the same
  `applySortHeaders` reason (no `sortable`, no synthesized header).

### D10 — Test strategy

- **core-back** (`pnpm --filter @aurorajs.dev/core-back test`, vitest): extend
  `core-add-i18n-constraint.service.spec.ts` red → green. Cases: nested path on an empty constraint;
  intermediate `true` → object; explicit intermediate node kept and extended; existing leaf kept; `*`
  nested; fallback lang nested; root path byte-identical to today. Add a `DrizzleCriteria` merge test
  (D5). Every case must fail if the walk is broken, so no mock of `add` itself.
- **CLI** (`pnpm cli:test`, mocha + chai, render-and-assert): helper tests for
  `getI18nTableRelations` (m2o to table target → entry; embedded target → none; to-many → none; two
  relations → two entries); template tests for the 4 handlers (guarded nested `add`), 4 services
  (flatten method + call), 8 resolvers/controllers (`@ContentLanguage` gate), and the columns template
  (display-only branch plus a byte-identical control for an embedded or plain target). Fixtures:
  consumer and target schemas under the existing test fixture tree.
- **Runtime** (`pnpm --filter aurora-back test:e2e -- <file>`): the two
  e2e files from task group 1. They are written first and must be red before the implementation.
- Generated consumer files are not TDD'd (`@aurora-catalyst-generated`). They are covered by the
  template tests plus the e2e.

## Data flow

```
client ── POST /graphql  Content-Language: en
          commonPaginateAdministrativeAreasLevel1(query: { relations: { country: true } })
   │
   ▼
Resolver/Controller (generated, D6)
   @ContentLanguage() ──► handlerMeta = { timezone, meta: { contentLanguage: 'en' } }
   │
   ▼
Handler.main  ◄── @Format(CommonAdministrativeAreaLevel1FieldSchema) wraps the result (D4)
   │  'country' in query.relations || 'country' in constraint.relations ?   (D5)
   │     yes ──► constraint = add(constraint, 'country.countryI18n', 'en')   (D1, D2)
   │             constraint.relations.country.relations.countryI18n = { where: { langId: { eq: <en id> } } }
   ▼
Service.main
   repository.paginate({ queryStatement, constraint })
   │   DrizzleCriteria: lodash.merge(query, constraint) ─► with: { country: { with: { countryI18n: { where } } } }
   │   RQB v2 ─► LEFT JOIN LATERAL country ─► LEFT JOIN LATERAL common_country_i18n (lang = en)
   ▼
   rows[i].country = { id, iso3166Alpha2, …, countryI18n: [ { name, slug } ] }
   │  flattenCountryI18n(row)   (D3)
   ▼
   rows[i].country = { id, iso3166Alpha2, …, name, slug }
   │
   ▼  back in Handler.main ─► @Format recurses into country with CommonCountryFieldSchema
client ◄── country { name: "Spain" }   (no header → APP_FALLBACK_LANG; '*' → first companion row)
```

## Risks / Trade-offs

- [Cross-BC nested load (`legal-entity` → `country` → `countryI18n`) depends on the merged relations
  config (E2) resolving `countryI18n` for the `common` table from a `business-partner-portal` query] →
  task 1.2 measures it with its own e2e before any code.
- [`'*'` returns every companion row, and the flatten picks `[0]`] → same as the root case, recorded
  as-is. Not a regression.
- [Nullable read: a relation reached in a language with no translation returns `name: null`] →
  already the output contract under `table` (D6b of the archived change). The frontend cell renders
  `''`.
- [Generated boilerplate grows by one method per relation per service] → accepted (D3). Regenerated
  code only.
- [A client that sends `country` only in a nested relation of another relation (two hops) gets no
  translation] → out of scope (one hop). The `add` path format does not block adding it later.
- [Released core-back is needed by external consumers of the generator] → a minor release
  (task 7.4). The monorepo backend consumes `workspace:*` and needs nothing.

## Migration Plan

1. core-back `add` path support (tests first).
2. Generator helper, then templates, backend then frontend (tests first).
3. Regenerate the four consumers and reconcile the `.origin` files. The e2e files go green.
4. Packager mirror + `pnpm cli:test`, the last file-writing step.
5. Owner releases core-back 4.3.0 (corrected from 4.2.0: the owner already published 4.2.0 from
   `origin/main` for T-177's `encrypted` type before this change's apply phase).

Rollback: revert the templates and regenerate. The core-back change is additive, so a root-only
caller is unaffected either way.

## Measurements

Filled during apply (task group 1). Records the result of each measurement so that later decisions
(scope B) rest on data.

- **M1 GREEN after implementation**: all 4 tests in
  `administrative-area-level-1-country-relation.e2e-spec.ts` pass after the templates were
  implemented and the four consumers regenerated (`pnpm --filter aurora-back exec vitest run
  --config ./vitest.config.e2e.ts`).
- **M2 GREEN after implementation**: both tests in `legal-entity-country-relation.e2e-spec.ts`
  pass, cross-BC nested load included.
- **M1 (two-language nested e2e, red before code)**: RED confirmed, as expected on `main`.
  `backend/test/acceptance/common/administrative-area-level-1-country-relation.e2e-spec.ts` was
  rewritten to seed one country with two `common_country_i18n` rows (`es`/`APP_FALLBACK_LANG` and
  `en`) and to assert through `commonGetAdministrativeAreasLevel1`,
  `commonPaginateAdministrativeAreasLevel1` and `commonFindAdministrativeAreaLevel1ById` (all with
  `relations: { country: true }`). Observed: 3 of 4 tests failed — `country.name` came back `null`
  (get, find-by-id) or `undefined` (paginate) in every case, while `country.iso3166Alpha2` resolved
  correctly and the positive control (`commonFindCountryById`, country's own read path) passed. This
  is exactly the gap the proposal names — nothing loads/forwards the language yet on the consumer.
- **M2 (cross-BC nested load, legal-entity)**: MEASURED, D2's premise HOLDS.
  `backend/test/acceptance/business-partner-portal/legal-entity-country-relation.e2e-spec.ts`, test
  "M2 probe": sending `relations: { country: { relations: { countryI18n: true } } }` from a
  `business-partner-portal` query returns `200` with `errors: undefined` — Drizzle does NOT reject
  the cross-BC nested relation. Mechanism: `commonCountry`'s OWN relations (`countryI18n`) are
  declared once in `common.relations.ts` and merged into the single flat `auroraDrizzleRelations`
  object consumed by ONE Drizzle engine (`backend/src/@config/drizzle/aurora-drizzle-schema.ts`);
  RQB v2 resolves a table's relation set per-table, not per-caller-BC, so the second hop
  (`country.countryI18n`) works identically whether the traversal started in `common` or in
  `business-partner-portal`. The full contract test (translated name + `mailboxCredentials` masked)
  failed only on the translation (not yet wired), exactly like M1 — no new failure mode introduced by
  the cross-BC hop itself. **No STOP triggered.**
- **M3 (country's own list: search and sort by `name` today)**: MEASURED via a throwaway (not
  committed) e2e case against `commonPaginateCountries`, per task 1.3.
  - `where: { name: { iLike: '%a%' } }` → HTTP 200, GraphQL error:
    `"Unknown relational filter field: \"name\""` (`DrizzleError` thrown by `relationsFilterToSQL`,
    surfaced as `extensions.code: INTERNAL_SERVER_ERROR`). The DSL validator accepts `name` as a
    field (it does not know it is i18n), but Drizzle's RQB `where` translation only recognizes real
    columns of `common_country`, and `name` is not one.
  - `order: [{ field: 'name', dir: 'asc' }]` → HTTP 200, GraphQL error wrapping a Postgres 42703:
    `column d0.name does not exist` — the generated SQL orders by `"d0"."name"` on the PARENT table
    alias, which has no such column (the nested `countryI18n` LEFT JOIN LATERAL is present in the
    same query for the response shape, but `order by` never qualifies into it).
  - Not fixed here (scope B is a non-goal of this change). Reported to the owner in the PR body as a
    pre-existing defect independent of this change (the frontend's `country.columns.ts` already
    marks `name` `sortable`/`searchable`/`filterable` today, on `main`, with no relation involved).
