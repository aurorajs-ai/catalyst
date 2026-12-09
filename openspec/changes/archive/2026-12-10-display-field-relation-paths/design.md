# Design

## Context

See proposal.md (Why) for the two incidents. Current state, measured in this worktree:

- Grammar: `display-field.ts:35-36` (`PLACEHOLDER_GLOBAL_RE`, `PLACEHOLDER_FIRST_RE`) and
  `frontend/src/@aurora/lib/expand-display-field-template.ts:26` (`/\{(\w+)\}/g`) match flat
  identifiers only. `templateToAngularInterpolation` (`display-field.ts:190`) throws on a `{`, `}`
  or `@` outside a placeholder, so `{tenant.name}` fails generation of a `select` today.
- Option queries send no DSL `relations`:
  - resolvers template `emitOptionLoaders` (`data-access/__module_name__.resolvers.ts.eta:233-263`):
    sync widgets use `queryGet(... { query: { order } })`, async widgets use
    `queryPaginate(... { query: { offset, limit, order } })`. It runs in every resolver variant
    (lines 361, 395, 410, 427, 460).
  - `useAsyncSearchList.fetchPage` (`use-async-search-list.ts:63-73`) sends
    `{ where, offset, limit, order }`.
  - `useRelationFilterSource` (`use-relation-filter-source.ts:27-30, 69-78`) builds on
    `useAsyncSearchList` and runs its own by-id lookup.
- Detail resolver: `constraint.relations` (`resolvers.ts.eta:272-283, 452`) carries only many-to-many
  entries (`<rel>: true`) and `customFieldValues`; a many-to-one linked value comes from the detail
  document's selection.
- Paginate rows are an untyped JSON scalar (`use-graphql-paginate.ts:9-14`), so a relation loaded
  through `relations` reaches the row with no change to the GraphQL selection. `queryGet` is typed
  by the target's `getQuery` document.
- `schema-loader.ts` `validateFrontBlock` (674-710) validates only `detailMode` and `dialogWidth`;
  it runs at load, before any file is written.
- Backend: `declared-relation-query.guard.ts` admits any relation declared in the aggregate's
  FieldSchema (unknown → `RelationNotQueryableError`, 400). Tenant-scoped reads only cross a
  relation in `scope.allowedRelations` (`tenant-query-classifier.ts:46-52`), fed by
  `traversableInTenantScope` (`TenantScopeQueryRejectedError`, 400).
- `business-partner.module.yaml`: `hasTenant: false`; `tenantId` is a one-to-one with
  `field: tenant` to `iam/tenant`. Its only selectors are `search-select` (sync) in
  `supplier-document` and `partner-payment-method`.

## Goals / Non-Goals

**Goals:**
- One declaration (the dotted path in the target's `front.displayField`) drives the label AND the
  relations loaded, on every page of every selector kind that reads `front.displayField`.
- Every invalid declaration fails at generation time, not at runtime.
- Byte-identical output for every target without relation path placeholders.

**Non-Goals:**
- Paths of two or more hops; to-many relations in a label.
- Search by the related field (unchanged; it works only through a visible FK column of the target).
- `grid-select-element` (`webComponent.displayFields`, T-480).
- The target's own list columns showing the dotted label.

## Decisions

### D1 — The dotted path declares the relation (option A, decided with the owner)

`{<relation>.<field>}` in the TARGET's `front.displayField` is the declaration that selectors load
`<relation>`. The generator derives `relations: { <relation>: true }` from it.

- Rejected (B), a separate YAML key listing relations: it states the same fact twice, and a mismatch
  fails silently (an empty label segment).
- Rejected (C), hand-written loaders only: the generator would stay unable to emit a label it
  accepts.
- Golden rule 1 holds: the YAML explicitly declares that the label reads `product.name`; loading
  `product` is the only way to honor that declaration. It is the same rule the list already follows:
  a column with `relation: { association }` drives `getRelationsNode(columns)` → `relations`.

### D2 — Scope of the grammar: one hop, to-one, at least one flat placeholder

- Exactly two segments. Both incidents are one hop, and tenant-scoped traversal is one hop by
  definition (`traversableInTenantScope`). A deeper path stays literal text (the existing
  "non-identifier braces" rule), so no new failure mode is introduced for it.
- The first segment must be a to-one relation of the aggregate: a property with
  `relationship.type: many-to-one` and `relationship.field` (relation name = `field`), or a
  `one-to-one` (relation name = `field` when the property is the FK side, the property name when
  it is the navigation side). A to-many relation has no single value to label.
- The template must hold at least one flat placeholder. Single-field consumers (D5) need a field
  that is always loaded; requiring it makes their fallback a definition, not a guess.

### D3 — Validation in the schema loader, at load time

`validateFrontBlock` (`schema-loader.ts`) gains a `displayField` check that resolves each relation
path against the module's own `aggregateProperties`. The check fails with an error naming
`<bc>/<module>`, the template and the placeholder when:
1. no to-one relation has that name;
2. the template has relation paths and no flat placeholder;
3. the module has `hasTenant: true` and the relation lacks `traversableInTenantScope: true`.

Why the loader: every schema reaches it, including cross-schema loads of a target from a consumer
module, so a consumer's generation fails too. It runs before any file is written, as the
`[string-list ERROR]` and `modulePath` checks already do. The generator never sets the flag nor
drops the placeholder (golden rules 1 and 2): without (3), a tenant-scoped selector would render
labels until the backend rejected the query at runtime with a 400. The leaf field is not checked
against the relation's target here: on `select`/`multiple-select` strict templates already reject
it, and on the `search-select` family a typo renders an empty segment that is visible at a glance.

### D4 — Derivation lives in `display-field.ts`, consumed by the templates

`display-field.ts` gains pure helpers (exposed to templates through `it.filters` /
`it.crossSchema`, as today):
- a placeholder parser returning flat and relation path placeholders in order;
- `getDisplayFieldRelations(schema)` → the distinct relation names, in first-appearance order;
- a cross-schema sibling `getTargetDisplayFieldRelations(modulePath)` and a literal emitter
  (`{ tenant: true }`) used by the templates.

Consumers:

| Consumer | Behavior with a relation path |
| --- | --- |
| `getDisplayField` / `getDisplayFieldTemplate` / `getTargetDisplayFieldTemplate` | Template returned verbatim (supported) |
| `templateToAngularInterpolation` (`select.eta`, `multiple-select.eta`) | Supported: `{{ option.tenant?.name }}`; the `{`/`}`/`@` literal check no longer trips on a valid relation placeholder |
| `getDisplayFieldExpr` (delete toast, `list.component.ts.eta:601`) | Fallback: `${row.<firstFlat>}` (the list does not load the relation) |
| `getDisplayFieldFirstIdentifier` → `getTargetDisplayField` / `getTargetDisplayFieldInfo` (`cross-schema-resolver.ts:100,156`) → `isTextDisplayField`, `searchTextName`, embedded-i18n | Fallback: first FLAT placeholder |
| `columns.ts.eta:63, 80-83` (FK accessor `<rel>.<field>`, embed parent filter) | Fallback: first flat placeholder, via `getTargetDisplayFieldInfo` |
| `list.component.ts.eta:140-144, 908` (relation filter source) | Supported: template verbatim plus derived `relations` |
| `form.component.ts.eta:156, 595`, `form-embed.component.ts.eta:155, 508` (`itemLabelOf`) | Supported at runtime; options arrive with the relation from the loaders |
| `resolvers.ts.eta` `emitOptionLoaders` | Supported: `relations` added to both `queryGet` and `queryPaginate` queries |
| `resolvers.ts.eta` record linked values (detail and i18n-new resolvers, dialog edit) | Supported: by-id reload from the target with the relations (D6); `constraint.relations` unchanged |
| `detail.component.ts.eta:651-667` (`useAsyncSearchList`) | Supported: `relations` passed |
| Runtime `to-options.pipe.ts:31`, `item-label-of.ts:42`, `use-relation-filter-source.ts:35` | Supported through `expandDisplayFieldTemplate` |

A template with only flat placeholders takes the existing code path in every row, so the output
stays byte-identical.

Two list-component sites beyond the table above also load the declared relations, because they
build option lists for the same selectors and would otherwise render an empty label segment: the
dialog-mode `useAsyncSearchList` of `list.component.ts.eta` (async widgets inside the dialog form)
and the embed-mode sync `queryGet` loader of the same template (the embed list has no route
resolver, so it loads its own options). Both use the same derived `relations` literal as the
resolver loaders.

### D5 — Single-field consumers use the first flat placeholder

`getDisplayFieldFirstIdentifier` skips relation path placeholders. For `'{tenant.name} ({tin})'`
the FK column of `supplier-document` stays `businessPartner.tin`, searchable and filterable as
today. Rendering the full label in list columns would need the list to load nested relations: out
of scope.

### D6 — The record's linked values are reloaded from the target by id

A widget that labels an already-selected value from the RECORD needs the relation its label reads
on that linked value. Three widgets do: `async-search-select` (the detail prepends the record's
linked value to its first page, `detail.component.ts.eta`), and the many-to-many
`multiple-search-select` and `async-multiple-search-select` (they bind
`[selected]="initial()?.<rel> | toOptions:…"`). Every other widget labels the selected id from its
full option list, which already carries the relation through the option query.

Decision (with the owner): the resolvers file emits one function,
`with<Mod>LinkedLabels(injector, item, keys?)`, that collects the ids of those linked values and
loads them from the TARGET by id (`where: { id: { in: ids } }`, the derived `relations`) — the
by-id shape `useRelationFilterSource.findByIds` already uses. Which properties qualify is one
helper, `getLinkedLabelRelations(property)` (`cross-schema-resolver.ts`).

- **Same loader as the property's options.** A sync widget reloads through `queryGet`
  (`<TARGET>_LIST_CONFIG.queryGet` / `getKey`), an async one through `queryPaginate`
  (`queryPagination` / `paginationKey`, `limit` = number of ids). The target's list config emits
  each pair only when that operation is not excluded, so the reload needs nothing the option loader
  does not already need.
- **Labels only, never the links.** The form derives the linked ids from the record
  (`<singular>Ids`), so the reload must not change them: each linked value takes the reloaded row
  with its id when the target returns one and keeps its original value otherwise, in the original
  order (a many-to-many keeps its null elements; a to-one keeps its value).
- **Who calls it.** The detail resolver and the i18n new resolver's translation guide reload every
  qualifying property (the detail shell prepends the async to-one and the many-to-many bind
  `[selected]`). The list's dialog-mode `onEdit` reloads only the many-to-many properties, the only
  ones the dialog labels from the record (its async to-one starts from the list resolver's options),
  passing their keys when another property also qualifies; a dialog whose only qualifying property
  is an async to-one emits no reload.

An empty link sends no query. A module without a qualifying property emits no function and is
byte-identical. Cost accepted: one extra request per qualifying property when a record opens.

Why not the nested node first designed here (`<rel>: { relations: { tenant: true } }` in the
detail resolver's `constraint.relations`), dropped after review:
- the consumer's GraphQL fragment selects only the target's scalar fields under the linked
  relation, so the nested relation never reaches the client;
- the tenant query classifier (`tenant-query-classifier.ts`, `RELATION_NODE_KEYS`) rejects a
  `relations` key inside a relation node, so a tenant-scoped consumer's `findById` failed with a 400;
- the dialog-mode edit and the sync many-to-many `[selected]` read the record through other paths
  the nested node did not reach.

The by-id query is one hop from the TARGET, which a tenant-scoped target admits through
`traversableInTenantScope` (already enforced by D3), and its paginate rows are an untyped JSON
scalar, so the loaded relation reaches the client with no change to any GraphQL document.

Not covered, and unchanged by this change: in dialog mode the async single selector is seeded only
from the list resolver's first page (it does not read the record's linked value), for flat and
dotted targets alike.

### D7 — Runtime API

- `expandDisplayFieldTemplate`: placeholder regex `\{(\w+)(?:\.(\w+))?\}`; a dotted placeholder
  walks one level, any `null`/`undefined` segment → `''`.
- `UseAsyncSearchListConfig.relations?: RelationsBlock` (the DSL type `useGraphqlPaginate`'s
  variables already accept), spread into the query only when defined, so the no-relations query
  object is key-for-key the current one.
- `RelationFilterSourceConfig.relations?`, forwarded to `useAsyncSearchList` and added to the
  by-id lookup query.

HR-PORTS-001: the option is plain DSL data, no app coupling enters `@aurora`. HR-BARRELS-005: no
new deep import (the existing leaf imports of `use-async-search-list.ts` are documented there and
stay). Every `frontend/src/@aurora/` file changed is copied byte-identical to
`packages/cli/src/templates/frontend/application/src/@aurora/`.

### D8 — Test strategy (TDD) and runners

- Generator (mocha, `packages/cli` is not a workspace member; run `pnpm --dir packages/cli install`
  once): `display-field` parser, relations derivation, `templateToAngularInterpolation` dotted
  output, first-flat fallback; `schema-loader` validation (each error and the accepted cases);
  template rendering tests for `resolvers.ts.eta` (sync and async loaders, the linked-values reload,
  byte-identical no-relations output), `detail.component.ts.eta`, `list.component.ts.eta`,
  `select.eta`/`multiple-select.eta`. Runner: `pnpm --dir packages/cli test` scoped to the spec
  file (for example `pnpm --dir packages/cli test src/generator/domain/display-field`); full suite
  with `pnpm cli:test` before the gates.
- Runtime (Angular unit tests): `expand-display-field-template.spec.ts`,
  `use-async-search-list.spec.ts` (a test that fails if `relations` is dropped from either search
  or load-more, and one asserting the query is unchanged without it),
  `use-relation-filter-source.spec.ts`. Runner:
  `pnpm --filter aurora-front test --include=src/@aurora/lib/**/*.spec.ts --watch=false` (adjust the
  include to the composables folder; never put `--` before the args).
- Generated files (`@aurora-catalyst-generated`) are not TDD'd; they are verified by regenerating
  `business-partner-portal/supplier-document` and `partner-payment-method` and checking the label
  in the running app.

## Risks / Trade-offs

- [The sync loader's `queryGet` is typed by the target's `getQuery` document; if that document
  does not select `tenant { name }`, the label segment is empty] → the regen task inspects the
  business-partner `getQuery` selection and the running label; if the sub-block is missing, it is a
  generator gap of the GraphQL documents template and is reported, not patched by hand.
- [The cross-BC `tenant` relation of business-partner might not be queryable through `relations`]
  → measured in the regen task by the running selector (a 400 `RelationNotQueryable` is visible);
  if it fails, stop and report: the fix belongs to the relation's backend registration, not to this
  change.
- [A tenant-scoped consumer project regenerates a target whose label path crosses a non-traversable
  relation and its generation now fails] → intended: the error names the relation and the flag to
  declare.
- [Templates with deeper paths stay literal text] → documented in `front-presentation.md`.

## Migration Plan

No data migration. Apps receive the runtime files through `catalyst upgrade` and the generator
change with the next CLI release; a target without relation paths regenerates byte-identical.
Rollback: revert the YAML `displayField` to `tin` and regenerate.
