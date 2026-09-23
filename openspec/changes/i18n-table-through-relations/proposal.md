## Why

An aggregate with `i18nStrategy: table` keeps its translated fields in a companion table
(`common_country` → `common_country_i18n`). Its OWN read path translates them. When another module
loads it as a relation, it does not: the translated fields come back `null`. Backlog task **T-182**.

Evidence (measured on `main`):

- `backend/test/acceptance/common/administrative-area-level-1-country-relation.e2e-spec.ts` proves it
  at runtime. A `common_country_i18n` row exists. `commonFindCountryById` returns the `name`. The same
  country reached through `commonGetAdministrativeAreasLevel1 { country { name } }` returns
  `name: null`, while `iso3166Alpha2` (a real column of `common_country`) resolves.
- The root mechanism exists only for the aggregate itself. Its read handlers call
  `coreAddI18nConstraintService.add(constraint, 'countryI18n', contentLanguage)`, and its services
  flatten `countryI18n[0]` onto the row (templates under
  `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/{find,get,paginate}/`).
- `CoreAddI18nConstraintService.add()` writes only a top-level relation key
  (`packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.ts:89-95`).
- Only country's resolvers and controllers take `@ContentLanguage()`. A consumer's read resolver does
  not forward the header (e.g.
  `backend/src/@api/common/administrative-area-level-1/resolvers/common-paginate-administrative-areas-level-1.resolver.ts`).
- The workaround is visible in four generated list columns, which show `country.iso3166Alpha2`
  instead of the country name (`common/administrative-area-level-1/2/3`,
  `business-partner-portal/legal-entity`; T-129, T-180).

The legacy Sequelize stack had no generic mechanism either: each list hand-wrote a nested `include`
with no language filter, so it could return the wrong language.

## What Changes

Scope "A" (decided by the owner): **show** the translated field of a `table`-i18n aggregate reached
through a relation. Searching or sorting by it is out of scope.

- **core-back**: `CoreAddI18nConstraintService.add()` accepts a dotted relation path
  (`'country.countryI18n'`). It walks the relation nodes and creates missing ones. It keeps any node
  the client already sent: a bare `true` becomes an object node, and an explicit node is extended,
  never replaced. A path with no dot keeps today's behaviour exactly. Additive, non-breaking.
- **Generator, backend**: for every cardinality-one relation (many-to-one, one-to-one) whose TARGET
  schema declares `i18nStrategy: table` with `isI18n` fields, the generated read path translates the
  related record:
  - the `find`, `find-by-id`, `get` and `paginate` handlers add the nested, language-filtered
    companion relation, but only when the client already requested that relation;
  - the matching services flatten the companion row onto the related sub-record, before `@Format`
    runs;
  - the matching resolvers and controllers forward `@ContentLanguage()` into
    `handlerMeta.meta.contentLanguage`.
- **Generator, frontend**: a relation list column whose target display field is a `table`-i18n field
  is emitted display-only (not sortable, searchable or filterable), with a comment giving the reason.
- **Consumers**: regenerate `common/administrative-area-level-1`, `-2`, `-3` and
  `business-partner-portal/legal-entity` (backend and frontend). Their list column goes back to
  `country.name`, display-only.
- Nothing new in any YAML. The consumer's relation already declares what loads, and the target's
  YAML already declares that it is `table`-i18n.

### Non-goals

- Searching, filtering or sorting by a translated field, at the root or through a relation
  ("scope B"). This change measures whether the root case works today (task group 1) and records the
  result. Scope B is decided afterwards, as its own change if the owner wants one.
- The `embedded` strategy. Its jsonb map is a column of the row, so it already travels with the
  relation.
- Relations more than one hop deep, and to-many relations (one-to-many, many-to-many) into a
  `table`-i18n target. No consumer has either today (all five relations into `common/country` are
  many-to-one).
- The frontend data-table search and sort path mapping.
- Mutation response paths (`create`, `update`, `delete`). They either return with an empty constraint
  or with a client constraint no current client fills with relations (design D7).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `data-i18n-table-codegen`: adds the read-through-relation requirements (the nested,
  language-filtered companion load in core-back, emitted only for requested relations; the flatten of
  the related sub-record; `Content-Language` forwarding on the consumer's read endpoints).
- `frontend-module-generator`: adds the display-only rule for a relation column whose target display
  field is a `table`-i18n field.

## Business rules affected

- `BR-BPP-LEGAL-ENTITY-002` — mantiene. `legal-entity` read handlers are regenerated. The flatten
  runs inside the service, before the handler's `@Format`, so `mailboxCredentials` is still masked
  to `undefined` on every read.
- `BR-COMMON-LANG-001` — mantiene. The nested filter uses the stable `CommonLang` UUID resolved from
  the `common/langs` cache, exactly like the root filter.
- `BR-COMMON-LANG-002` — mantiene. The read language comes from the `Content-Language` header, with a
  server-side fallback to `APP_FALLBACK_LANG`. `environment.lang` is not involved.

### Nuevas

None.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. Consumer modules are regenerated. Every `.origin` is reconciled by
  relevance first, then authorship. No shadow module and no parallel hand-written flatten.
- `HR-BRIDGES-002` — COMPLY. `legal-entity` → `country` is a declarative persistence relation
  (exceptions E1 and E2 that already exist). The nested load adds no import from `@app/common` into
  `@app/business-partner-portal`. The handler passes a relation path string, and the flatten types
  come from `@api/graphql.js`.
- `HR-ACL-001` — COMPLY. The generated flatten types the companion row by intersection with the
  `@api/graphql` aggregate type, as the root flatten does. No `as unknown as` double cast.
- `HR-PERSISTENCE-001` — COMPLY. No write path changes. `Obj.diffAtomic` in the update handlers is
  untouched.
- `HR-FLOWS-001` — COMPLY. No hand-written flow is added. All new backend code is generated.
- `HR-BARRELS-002` / `HR-BARRELS-004` — COMPLY. No new barrel or import surface in `@bridges`. The
  handlers keep importing from `@aurorajs.dev/core-back` and the module barrel, as today.
- `HR-MODES-001` — COMPLY. The change runs in Framework mode because it touches `packages/core-back`
  and `packages/cli`. The consumer edits are regenerated output.
- `HR-ARTIFACTS-001` — COMPLY. The packager mirror is regenerated as the last file-writing step, and
  its drift gate stays green.

## Artifacts and consent

This change alters two framework surfaces. Nothing below is built until the owner consents after
reading it.

1. **`CoreAddI18nConstraintService.add(constraint, i18nRelation, contentLanguage, options)`**
   (`@aurorajs.dev/core-back` public API). The signature does not change. The second argument gains a
   meaning: a dotted relation path (`'country.countryI18n'`) instead of only a root key. New semantics:
   walk the nodes, create missing ones, turn a bare `true` into an object node, extend an explicit
   node. No new exported function or type. Released as a core-back **minor** (4.2.0 → 4.3.0 —
   corrected: the owner published 4.2.0 from `origin/main` for an unrelated change, T-177's
   `encrypted` type, before this change's apply phase; this change releases the next minor).
2. **Generated backend code shape** (generator contract) for any module with a cardinality-one
   relation into a `table`-i18n target:
   - in the `find`/`find-by-id`/`get`/`paginate` handlers: one guarded `add(...)` per such relation,
     plus the `CoreAddI18nConstraintService` injection;
   - in the matching services: one private `flatten<Relation>I18n(...)` method per such relation;
   - in the matching resolvers and controllers: the `@ContentLanguage()` parameter and
     `meta: { contentLanguage }`.
   No new file, template, module, port or provider.
3. **Generated frontend code shape**: the relation column over a `table`-i18n display field omits
   `sortable`/`searchable`/`filterable` and carries a one-line reason comment.
4. **Generator domain helper**: one new exported helper that lists a schema's cardinality-one
   relations into `table`-i18n targets (relation field, companion relation label, translated field
   names). It sits beside the existing cross-schema helpers. `TargetDisplayFieldInfo` also gains one
   boolean.

## Impact

- `packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.ts` (+ spec).
- `packages/cli/src/generator/domain/` (cross-schema helper; `TargetDisplayFieldInfo`).
- `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/{find,get,paginate}/`:
  4 handlers and 4 services.
- `packages/cli/src/templates/codegen/backend/@api/__module_name__/{resolvers,controllers}/`:
  4 read resolvers and 4 read controllers.
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`.
- Regenerated consumers: `backend/src/@app` + `backend/src/@api` + `frontend/src/app/domains/admin/apps`
  for `common/administrative-area-level-1/2/3` and `business-partner-portal/legal-entity`.
- `backend/test/acceptance/common/administrative-area-level-1-country-relation.e2e-spec.ts` is
  rewritten to assert the new contract, and a sibling e2e covers `legal-entity` (cross-BC).
- `business-partner-portal/partner-address` also has a `country` relation but has no generated
  module yet. It picks up the behaviour when it is first generated. No action here.
- `packages/cli/src/templates/**` packager mirror; core-back release 4.3.0 (owner's release step).
