# Proposal

Backlog task: **T-255** — Filtrar los listados por tipo de dato, con grupos AND/OR y relaciones asíncronas.

## Why

The column filter of every list (`au-table-filters`) offers only free text with six fixed operators, combined with AND: there is no date or number range, no value selector, no AND/OR group and no way to filter by a related record. The column carries no data type (`frontend/src/@aurora/components/data-table/types.ts`, `ColumnFilter.value: string` at :194-199), the columns template does not emit one (`__module_name__.columns.ts.eta`: int, decimal and array fall into the generic text branch, :334-353), and `build-filter-where.ts` only produces `iLike`/`eq`/`gt`/`lt`. The invoice review queue (T-153) cannot be built on that filter. T-461 already shipped the URL `filter` tree, its strict parser and the injectable per-type value rules; this change (second of four: T-461 → T-255 → T-462 → T-463) fills that tree with typed conditions and AND/OR groups.

## What Changes

- **Filter type on the column.** The columns template emits, for every filterable column, a filter type derived from the YAML `type`, and for enum and array-of-enum columns the enum options (none are emitted today). `columns.ts` stays pure plain data: it imports no other module.

  | Filter type | YAML types | Control | Operators |
  |---|---|---|---|
  | text | varchar, char, text, embedded-i18n search text, m2m and has-one with a text display field | free text | contains, equals, startsWith, endsWith |
  | number | int, smallint, bigint, decimal, float | from / to | equals, between |
  | date | date | two day pickers | between |
  | dateTime | dateTime | two `au-datetime-picker` | between |
  | boolean | boolean | Yes / No selector | equals |
  | enum | enum | multi-select of options | in, notIn |
  | relation | many-to-one | `au-async-multiple-search-select` | in ("es uno de"), notIn ("no es ninguno de") |
  | array (element enum) | array, `arrayOptions.type: enum` | multi-select of options | overlap ("tiene alguno de") |
  | array (element varchar) | array, `arrayOptions.type: varchar` | exact element text | contains |

  Not filterable: json, jsonb, blob, password, secret, encrypted, id, array of id. `timestamp` has no use in `blueprint/` and is out of scope.
- **Leaf shape.** A leaf stays `{c, o, v}` with `v: string | string[]`. A range is ONE leaf, `o: 'between'`, `v: [from, to]`, where an empty bound is open; lists (`in`/`notIn`/`overlap`) use `v: string[]`. Ranges compile to inclusive `gte`/`lte`: `date` on the `YYYY-MM-DD` value, `dateTime` on the exact instant of each bound. A range is never two leaves: inside an OR group it would read "from X OR to Y". T-461 URLs with a string `v` stay valid. **BREAKING (saved URLs):** `greaterThan`/`lessThan` are removed from text columns; a URL that uses them (possible only since T-461 merged on 2026-11-29) is invalid and its whole filter is discarded with a notice.
- **Relation filter.** Every many-to-one column (e.g. `legalEntity.name`) gets filter type `relation`, also when the target display field is not text. The user picks records by name; the leaf stores their uuids and compiles to the FK, `{ legalEntityId: { in: [...] } }`, with no EXISTS. The visible column does not change. The relation filter replaces the free-text `iLike` filter on that column (one filter type per column); partial name search stays in the global search because the column stays `searchable`. Hand-written deep paths with no FK of their own (e.g. `businessPartner.tenant.name` in a customizations region) are left as they are. The generated list component creates one data source per relation filter, with the same pattern the detail component already uses (`useAsyncSearchList` with the target `<TARGET>_LIST_CONFIG`), and passes the sources to the filter builder.
- **Relation restore.** A relation leaf read from the URL or the stored copy waits for a by-ids lookup of the target that returns the names for the chips and the selected options, reusing T-461's `deferred` outcome. If any uuid no longer exists, the WHOLE filter is discarded with a notice before the list is fetched, so the user never sees a result that later changes.
- **Filter builder.** `au-table-filters` (a popover with a flat list today) becomes a side panel (`hlm-sheet`): a root group plus at most one level of subgroups, one operator per group (AND "Y" / OR "O"), "+ condición", "+ grupo" (root only), "Limpiar", "Aplicar". The toolbar shows a split button: "Filtros" opens the panel, and a second part, only while a filter is applied, shows the node count and opens a popover with one chip per root node and "Limpiar filtros"; a subgroup is one chip, and removing a chip removes that whole node, so removing a chip never turns an OR into an AND.
- **Parser.** The T-461 parser raises its grammar to `groupOperators: ['and', 'or']` and `maxDepth: 2`, and takes the operator set and value rule of each column from its static filter type (today it reads only `customField.type`). Value checks accept `string[]` and `between` pairs; the leaf keeps its exact keys `c`, `o`, `v`.
- **Compilation on the tree.** The filter state becomes the tree itself (`FilterTree` instead of `ColumnFilter[]`), and both compile sites build the `where` from the tree: `usePaginatedDataTable` (`buildFetchInput`) and the route resolvers (the generated resolvers template, plus the hand-written `iam/account` resolver and the `tools/procedure` and `tools/migration` resolvers, which carry the generated header but were hand-edited in T-461). The `toColumnFilters`/`toFilterTree` adapters are replaced.
- **Custom fields unchanged.** Custom-field synthetic columns keep today's filter (free text and the old operators); the tree compiler routes their leaves through `resolveCustomFieldFilter` unchanged.
- **Regeneration.** Every generated list in `frontend/src/app/domains/admin/apps/` is regenerated (69 generated `*.columns.ts`, plus the list component and resolvers templates) and its `.origin` files reconciled; the two hand-written columns files (`iam/account/account.columns.ts`, `business-partner-portal/supplier-document/features/supplier-document-list.columns.ts`) are updated by hand.
- **Docs and reviews.** `frontend/.claude/skills/catalyst-data-table-management/SKILL.md` documents the filter types, the AND/OR groups and the relation filter; `.claude/skills/catalyst-schema/front-presentation.md` documents which YAML types produce which filter. Before closing, the `framework` processes and business rules are reviewed (`/processes:check`, `/business-rules:check`), the technical documentation is reviewed with `catalyst-docs-from-spec`, and a person reviews the builder visually.

### Non-goals

- Typed filters for custom-field columns (a later extension of `resolve-custom-field-filter.ts`, with no present need).
- `timestamp` columns (no use in `blueprint/`).
- Relation filters over hand-written deep paths with no FK of their own.
- Saved views and their storage (T-462, T-463).

## Capabilities

### New Capabilities

- `data-table-filters`: the column filter of a data table — the filter type of a column and its control and operator set, the AND/OR group builder in a side panel, the active-filter chips per root node, and the relation filter with its by-ids restore. No current spec owns the filter UI: `au-table-filters` appears only in a binding scenario of `frontend-module-generator`, and `data-table-working-state` owns the URL format and the parser, not the UI that produces the tree.

### Modified Capabilities

- `data-table-working-state`: the `filter` tree leaf accepts `v: string[]` and `between` pairs; the UI now produces AND/OR groups up to depth 2 instead of a single root `and`; per-type operators and value rules come from the column filter type; a relation leaf is `deferred` until its by-ids lookup, and a missing uuid discards the whole filter before the first fetch.
- `data-table-composables`: `useTableFilters` holds a `FilterTree` instead of `ColumnFilter[]`, and `usePaginatedDataTable` builds its `where` from the tree.
- `frontend-query-dsl-builders`: the filter builder compiles a tree of groups and typed leaves (`between` → `gte`/`lte`, `in`, `notIn`, `overlap`, array `contains`) instead of a flat AND of `iLike`/`eq`/`gt`/`lt`, and a relation leaf compiles to the FK, not to a nested EXISTS on the display field.
- `frontend-module-generator`: the columns template emits the filter type, the FK field for relations and the enum options; every many-to-one column is filterable with the relation filter, which changes "A relation column over a non-text target is emitted neither searchable nor filterable" (filterable no longer depends on the display-field type; searchable still does) and "Search and filter on FK columns work via dot-path translation"; the list component template creates one data source per relation filter and mounts the side-panel builder; the resolvers template compiles the tree.

## Processes affected

None. The change is framework infrastructure (`bc:framework`, which has no `processes.yaml`), and no step of a `processes.yaml` in the regenerated BCs mentions list filtering.

## Business rules affected

- `BR-REPORT-015` — mantiene: CSV/Excel export of numeric columns is untouched; referenced because its index path covers `frontend/src/@aurora/components/data-table/**`.

The other active rules whose index paths cover touched files (`BR-REPORT-*` on `frontend/src/@aurora/components/data-table/**`, `BR-BPP-PURCHASE-INVOICE-HEADER-*` on its list folder) govern report execution and invoice processing, not the list column filter; the report cube filters of `BR-REPORT-006`/`BR-REPORT-008` are a separate mechanism. They are untouched.

### Nuevas

None.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: filter type, FK field, enum options, relation data sources and tree compilation are emitted by the CLI templates; every list is regenerated and its `.origin` files reconciled.
- `HR-PORTS-001` — COMPLY: the builder, parser and compiler in `frontend/src/@aurora/` stay generic; relation data sources are created by the generated app list component from the target `LIST_CONFIG` and passed in as inputs, so no BC-coupled query lives in `@aurora`.
- `HR-BARRELS-005` — COMPLY: new public symbols are exported through the existing `@aurora` barrels; app code adds no deep imports.
- `HR-BARRELS-002` — COMPLY: no `@bridges` barrel is touched; listed because its index path covers `frontend/src/@aurora/**`.

## Impact

- **Framework (`frontend/src/@aurora/`):** `components/data-table/types.ts` (filter type on the column, leaf value, operators), `components/data-table/components/table-filters.component.ts` (side-panel builder and chips), `components/data-table/lib/` (`build-filter-where.ts`, `parse-working-state.ts`, `filter-tree-adapters.ts`, `resolve-list-working-state.ts`), `composables/atoms/data-table/use-table-filters.ts`, `composables/presets/use-paginated-data-table.ts` and `use-url-working-state.ts`; `lib/use-async-search-list.ts` has no by-ids lookup today.
- **Generator (`packages/cli/src/templates/codegen/frontend/module/`):** `__module_name__.columns.ts.eta`, `features/__module_name__-list.component.ts.eta`, `data-access/__module_name__.resolvers.ts.eta`; the package mirrors follow through the packager.
- **Lists:** 71 `*.columns.ts` under `frontend/src/app/domains/admin/apps/` (69 generated, 2 hand-written), their list components and resolvers, plus hand-written resolvers that compile filters.
- **User data:** saved URLs and stored copies with `greaterThan`/`lessThan` on a text column, or a free-text filter on a relation column, are discarded once with a notice.
