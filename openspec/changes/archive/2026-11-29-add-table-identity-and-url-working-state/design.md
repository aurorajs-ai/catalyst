# Design

## Context

Motivation and scope: see `proposal.md`. Requirements: the four delta specs under `specs/`. This
document settles HOW; it does not reopen the `tableId` format, the URL parameter set, the base64url
tree, the route-owning-list-only binding, the "no migration" decision or the whole-filter discard.

Facts from the current code that shape the approach:

- `usePaginatedDataTable` (`composables/presets/use-paginated-data-table.ts:106-231`) creates its
  atoms with fixed defaults (`useTableSearch()`, `useTableSort()`, `useTablePagination(size)`,
  `useTableFilters()`). The atoms already accept an initial value, except pagination, which only
  takes a page size (`use-table-pagination.ts:17-20`).
- The filter atom holds a flat `ColumnFilter[]` (`types.ts:194-199`, `value: string`), combined with
  AND by `buildFilterWhere` (`lib/build-filter-where.ts:51-61`). The filter UI offers six operators,
  hard-coded twice in `table-filters.component.ts` (`:14-21` and `:101-106`). No column declares its
  own operator set or value type; only synthetic custom-field columns carry a type
  (`DataTableColumnDef.customField`).
- `au-table-filters` owns `activeFilters` with no input (`table-filters.component.ts:174`);
  `au-table-search` already has a controlled `value` input (`table-search.component.ts:63`) and
  debounces 300 ms before emitting `search` (`:89`).
- Page sizes live only as the default of `au-table-pagination` (`[5, 10, 20, 10000]`,
  `table-pagination.component.ts:131`); no generated list overrides them.
- Sorting is single-column in practice: `SortButton` calls `column.toggleSorting()` with no
  multi-sort flag (`sort-button.component.ts:73`). The default sort is the empty `SortingState`,
  which `buildSortOrder` turns into `rowId desc` (`lib/build-sort-order.ts:29-31`).
- The list resolver ignores the route and always fetches page 0 (`tag.resolvers.ts:17-26`, template
  `data-access/__module_name__.resolvers.ts.eta:282-311` and `:377-395`). Routes use the default
  `runGuardsAndResolvers` (`paramsChange`; no override in `frontend/src` or the templates), so a
  query-param-only navigation does NOT rerun the resolver and does NOT recreate the component.
- Custom-field columns are merged in the component from `CustomFieldCatalogService.fetch(...)`,
  turned into a signal with `initialValue: { groups: [] }` (template `-list.component.ts.eta:629-632`),
  so "not loaded yet" and "no definitions" are indistinguishable today. Five YAMLs declare
  `hasCustomFields: true` (fixture ×2, business-partner-portal ×3).
- 71 components render `au-column-toggle`: 68 generated lists, plus `tools/procedure`,
  `tools/migration` and `reporting/report-viewer`. None passes `tableId`.
  `reporting/widgets/table-report-widget` names the toggle only in a comment and never mounts it.
- Notices use the global sonner `toast` from `@spartan-ng/brain/sonner` (e.g. `toast.warning` in
  `supplier-document-list.component.ts:403`); global UI keys live in `frontend/public/i18n/{en,es}.json`.

### Measured: the backend and an unknown column inside `where` (open measurement from the proposal)

The backend rejects it, but as a server error, not as a 400:

1. `QueryDslValidator.validateWhereClause` is structural: it checks operators and shapes, never
   column names (`packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts:160-215`).
2. `assertRelationsDeclaredInFieldSchema` skips any `where` key that is not a Drizzle relation
   (`.../drizzle/repositories/declared-relation-query.guard.ts:157`, `continue`).
3. `DrizzleCriteria.translateWhereClause` copies keys blindly (`.../drizzle/drizzle.criteria.ts:394-429`);
   `whereToSql` hands them to Drizzle's `relationsFilterToSQL` (`drizzle.criteria.ts:368-391`, called
   from `drizzle-base.repository.ts:155`).
4. Drizzle `1.0.0-rc.5` throws `DrizzleError("Unknown relational filter field: \"<key>\"")` for a key
   that is neither a column nor a relation (`drizzle-orm/relations.js:828`).

`DrizzleError` is not a Nest `HttpException`, and no GraphQL error formatter or exception filter
exists in `backend/src` or `packages/core-back/src`, so the client receives a GraphQL error whose
class is an internal server error, the same class as the unknown-order-column case
(`drizzle.criteria.ts:687`, `:717`). The HTTP status of that GraphQL response was not measured
live. Consequence for this design: nothing leaks and nothing is silently ignored, so the frontend
parser stays a UX layer (never send a query the UI could not produce, never break the screen), not
a security boundary. The 500-instead-of-400 classification is recorded under Open follow-ups; this
change does not touch the backend.

## Goals / Non-Goals

**Goals:**

- One pure codec and one pure parser that T-462/T-463 reuse unchanged for saved-view `jsonb`.
- A single parse per entry: the resolver parses, the component consumes the result. The first fetch
  uses the parsed state, and no page-0 fetch precedes it.
- No wrong result on screen at any time, including custom-field filters whose columns arrive late.

**Non-Goals:**

- Applying AND/OR groups or subgroups in a table. The format admits them; no table in this change
  can (see D3).
- Multi-column sort in the URL (the UI cannot produce it).
- Syncing browser back/forward through every intermediate state (see D7: writes replace the history entry).
- Any backend change, including the 500 classification above.

## Decisions

### D1. Module layout and public API

Everything lives in `frontend/src/@aurora/`, beside the code it extends, and is exported through the
existing barrels (`components/data-table/index.ts`, `composables/presets/index.ts`, both reaching
`@aurora`). No new barrel, no deep import from app code: **HR-BARRELS-002** and **HR-BARRELS-005**
COMPLY. The pure files import nothing from `app/` and receive every per-table fact as data:
**HR-PORTS-001** COMPLY.

| File (new unless noted) | Kind | Public API |
| --- | --- | --- |
| `components/data-table/types.ts` (edit) | types/constants | `TableId` (`` `${string}.${string}.${string}` | `${string}.${string}.${string}.${string}` ``), `TableWorkingState`, `FilterTree`, `FilterGroup`, `FilterLeaf`, `FILTER_OPERATORS`, `DEFAULT_PAGE_SIZE_OPTIONS` |
| `components/data-table/lib/filter-tree-codec.ts` | pure | `encodeFilterTree(tree): string`, `decodeFilterParam(raw): { ok: true; json: unknown } \| { ok: false; reason }` |
| `components/data-table/lib/parse-working-state.ts` | pure | `buildWorkingStateMetadata(columns, options): WorkingStateMetadata`, `parseWorkingState(params, metadata, valueRules?): WorkingStateParseResult` |
| `components/data-table/lib/serialize-working-state.ts` | pure | `serializeWorkingState(state, defaults): WorkingStateParams` |
| `components/data-table/lib/filter-tree-adapters.ts` | pure | `toFilterTree(filters: ColumnFilter[]): FilterTree \| null`, `toColumnFilters(tree, columns: LabeledColumn[]): ColumnFilter[]` |
| `components/data-table/services/working-state-storage.ts` | side effect | `readWorkingStateCopy(tableId)`, `writeWorkingStateCopy(tableId, params)` |
| `components/data-table/lib/resolve-list-working-state.ts` | resolver helper | `resolveListWorkingState(route: ActivatedRouteSnapshot, options): ResolvedWorkingState` |
| `composables/presets/use-url-working-state.ts` | composable | `useUrlWorkingState(config): UrlWorkingStateBinding` |

`TableWorkingState` is `{ search: string; sort: { id: string; desc: boolean } | null; page: number;
size: number; filter: FilterTree | null }`. `ServerTableState` stays as it is: `grid-select-multiple-elements`
and four detail components consume it.

`FILTER_OPERATORS` (`contains`, `equals`, `startsWith`, `endsWith`, `greaterThan`, `lessThan`)
replaces both hard-coded lists in `table-filters.component.ts`. The UI and the parser then read one
vocabulary. These are the UI-intent ids the tree stores; `toFilterLeaf` keeps translating them.

The `tableId` format is `<bc>.<module>.<variant>[.<dataKey>]`. The optional fourth segment is a
stable key taken from data. Only a table whose columns depend on a data record declares it; today
that is the report viewer, as `reporting.report.viewer.<reportId>`. Generated lists never emit it.
It never comes from the URL or router state, so "the id MUST NOT depend on the URL" still holds.
The permission stays derivable from the first two segments (`<bc>.<module>.get`), so T-462 is
unaffected. Why: the report viewer's columns differ per report. Today each report keeps its own
layout only because `router.url` is part of the key. A three-segment id would make every report
share one layout entry, which is a visible regression. The alternative of folding the report into
the variant (`viewerSalesByMonth`) would mix a data key into a structural segment and make the id
unparsable.

The `tableId` type is a template-literal type rather than a runtime pattern check. A wrong shape
fails in the type checker or in review, not in a guard that silently drops persistence (golden rule 2).

### D2. Parser limits

| Limit | Value | Reason |
| --- | --- | --- |
| Max depth | 2 (format cap, already specified) | root group + one subgroup level |
| Max encoded length of `filter` | **2000** characters of base64url (≤ 1500 bytes of JSON) | A 6-leaf flat filter is ≈ 300-400 encoded characters (a leaf such as `{"c":"boundedContext.name","o":"contains","v":"acme"}` is ≈ 55 bytes of JSON). 2000 gives about 5× headroom and keeps the whole URL near 2.5 KB. That is well below the limits a reload or deep link hits: about 8 KB for nginx's default `large_client_header_buffers` and 16 KB for Node's default header limit. |
| Max node count | **32** (groups + leaves) | 6 leaves plus a root is 7. 32 leaves room for T-255 groups. The cap keeps validation O(32) regardless of what the length cap admits. |
| Max string value length | **256** characters per string value | Filter values are search terms. 256 exceeds any realistic term, and it keeps a single value from eating the 2000-character budget. |

The length check runs before decoding. The alphabet check is `^[A-Za-z0-9_-]+$` and the length must
not be `≡ 1 (mod 4)`. Bytes are decoded with `TextDecoder('utf-8', { fatal: true })`, then passed
to `JSON.parse` inside `try`. The checks below then run in this order: shape, extra keys, depth,
node count, column, operator, value. Prototype pollution: `JSON.parse` turns `"__proto__"` into an
OWN key, and the exact-key-set check sees it through `Object.keys`, so the payload is rejected as an
extra key. The parser never returns the parsed object: it rebuilds the accepted tree from fresh
literals. A group must hold at least one child. Besides being meaningless, an empty `and` makes
Drizzle throw (`relations.js:798`).

### D3. What a table accepts: grammar vs table capability

The parser validates the full format grammar (`and`/`or`, depth ≤ 2). On top of that,
`WorkingStateMetadata` declares what the table can apply: `groupOperators` and `maxDepth`.
`buildWorkingStateMetadata` defaults them to `['and']` and `1`, which is exactly what today's filter
UI can produce (one flat root `and`). A structurally valid tree that uses `or` or a subgroup is
therefore rejected for these tables, and the whole filter is discarded with the notice.

- Why: the proposal sets the frontend's goal as "never send the backend a query the UI could not
  produce". An `or` tree is such a query today. Applying it would also need a filter UI that can
  show and edit it, and that UI is T-255.
- Alternative rejected: compile the full tree (change the filter atom and `buildFilterWhere` to a
  tree) while `au-table-filters` shows a flat list. The first chip removal would silently turn an
  `or` into an `and`, which is the same failure the whole-discard rule exists to prevent.
- Consequence: the filter atom stays `ColumnFilter[]` and `buildFilterWhere` is unchanged.
  `toColumnFilters` maps a flat root `and` 1:1 to `ColumnFilter[]`, resolving `columnLabel` from
  `LabeledColumn`. T-255 raises `groupOperators`/`maxDepth` and moves compilation to the tree,
  without reshaping the parser.

Per-column checks: the leaf column must be in `metadata.filterable` (built from `filterable: true`).
The operator must be in that column's allowed set, which defaults to `FILTER_OPERATORS`. The value
must be a non-empty string of at most 256 characters, because every operator in `FILTER_OPERATORS`
takes a string (`ColumnFilter.value: string`). Per-type rules arrive as `valueRules: Partial<Record<string,
(value, operator) => boolean>>` keyed by the column type. Synthetic custom-field columns carry
`customField.type`. Static columns carry no type today, so no rule applies to them, which is what
the spec's "no rule injected" requires. T-255 adds a column type and its rules.

Scalars: `sort` must name a `sortable: true` column, with an optional `-` prefix. `page` must match
`^\d+$` and be a safe integer. `size` must be in `metadata.pageSizes`, built from
`DEFAULT_PAGE_SIZE_OPTIONS`, which `au-table-pagination` now also uses as its default. `search` is
accepted as any string. `view` is read, ignored and preserved.
`WorkingStateParseResult` = `{ state: TableWorkingState; issues: Array<'filter' | 'sort' | 'page' | 'size'>; filter: 'none' | 'valid' | 'invalid' | 'deferred'; deferredFilterRaw?: string }`.

### D4. Column metadata source: the generated columns function, no registry

The resolver and the component both build metadata with
`buildWorkingStateMetadata(get<Mod>StandaloneColumns(), { pageSizes, defaultPageSize, deferredColumnPrefixes })`.
The columns function is already pure: the resolver template calls it without a translator for
`getRelationsNode` (`resolvers.ts.eta:290`). Labels are not needed to validate. The resolver imports
it unconditionally now; the `hasForeignKey` gate on that import goes away whenever the columns
file is emitted. A YAML that excludes the columns file keeps the old fixed-default resolver, with no
URL state, because there is no metadata to validate against. That is the declared shape (golden
rule 1). Alternative rejected: a runtime registry keyed by `tableId`. It would be one more
indirection that duplicates what the columns file already declares.

### D5. Custom-field columns: defer the whole filter, never parse it partially

Custom-field columns exist only after the catalog loads. For a `hasCustomFields` list, the template
passes `deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX]` (`'customField.'`). The parser then
treats a leaf whose column is unknown AND carries that prefix as "not decidable yet". If no other
part of the filter is invalid, the result is `filter: 'deferred'` with the raw param kept. An
invalid part elsewhere still discards the whole filter immediately.

- Resolver: with a deferred filter it does NOT fetch. Showing an unfiltered first page would be a
  wrong flash. It returns `pagination: undefined` and the parsed state, and the scalars are already
  applied.
- Component: the template turns the catalog into a signal WITHOUT `initialValue`, so `undefined`
  means "not loaded". It adds no `catchError`: a failed catalog fetch stays visible (the table keeps
  its loading state) instead of resolving as "no definitions". Once the catalog has loaded, `useUrlWorkingState` re-parses
  `deferredFilterRaw` against metadata built from `customFieldColumns()`, with no deferred prefixes.
  A valid filter is hydrated into the atom with `paginated.hydrate(...)` and then fetched once. An
  invalid one is discarded with the notice and the URL is rewritten; the fetch then runs without a
  filter. Until then, `au-data-table` receives `[loading]="paginated.loading() || urlState.pending()"`,
  so the empty-state message never shows a false "no rows".
- Alternatives rejected: (a) reject custom-field leaves outright, which breaks restoring a filter
  the UI itself produced, and restoring is the feature; (b) fetch the catalog in the resolver, which
  duplicates the definition mapping inlined in the list template (encrypted exclusion,
  `resolveOptionIds`) and adds a request to every entry of those five lists, not only to entries
  with a custom-field filter.
- Cost: only an entry whose URL filter names a custom-field column waits for the catalog round trip.

#### D5b. A non-empty search in a custom-field module waits too

The general search also covers the custom-field columns (`customFieldSearchColumns`), which exist
only after the catalog loads. A first page fetched from the resolver would therefore search the
static columns only and miss custom-field matches, a wrong result on screen. The YAML declares
`hasCustomFields`, so the template declares the consequence: `buildWorkingStateMetadata(..., {
deferSearch: true })`, in the same place as `deferredColumnPrefixes` and in both the resolver and
the component. Nothing is inferred: a module without `hasCustomFields` never emits it.

- `isSearchDeferred(metadata, search)` is the single predicate: `deferSearch` and a search with text
  (blank counts as empty, as `buildSearchWhere` trims it).
- Resolver: `resolveListWorkingState` sets `skipFetch` when the predicate holds, with the same
  result shape as the deferred filter (`pagination: undefined`, scalars applied).
- Binding: `useUrlWorkingState` is `pending` while either the filter or the search waits, holds URL
  and copy writes, and on `deferredMetadata` arrival runs ONE `refetch()`. A deferred search needs
  no parsing and no hydrate: the atoms already carry it. The late metadata is built without
  `deferSearch`, since its columns exist. An external query change with a search waits the same way.
- Alternative rejected: let the first page use the static columns and refetch when the catalog
  arrives. It flashes a wrong page and costs two requests.

### D6. Flow and ownership: resolver parses, component consumes

```
 URL ?search&sort&page&size&filter            localStorage
           |                     (au-data-table-working-state:<tableId>)
           v                                        |
 <mod>ListResolver(route) ── no working-state param? ┘ read copy (raw params)
   resolveListWorkingState(route, { tableId, metadata })
     -> parseWorkingState(params, metadata)           (pure, once)
     -> filter 'deferred' ? skip fetch : queryPaginate(query from parsed state)
   returns { pagination, workingState, ...<rel>Options }
           |
           v  route.snapshot.data['pagination']
 <Mod>ListComponent (field initializers / constructor)
   usePaginatedDataTable({ ..., initialState: workingState.state })   atoms hydrated, no fetch
   paginated.seed(pagination)                                         first paint, no fetch
   useUrlWorkingState({ tableId, paginated, resolved: workingState,
                        enabled: () => mode() === 'standalone', ... })
           |
           v  effect on paginated.workingState()
   issues? -> toast.warning(...) once
   router.navigate([], { relativeTo: route, queryParams: serialize(state),
                         queryParamsHandling: 'merge', replaceUrl: true })   (resolver not rerun)
   writeWorkingStateCopy(tableId, serialize(state))
```

- The resolver output takes ONE shape in every list: `{ pagination, workingState, ...<rel>Options }`.
  This unifies today's two shapes (bare `DataTableData` vs `{ pagination, <rel>Options }`). The
  component therefore always calls `seed(data.pagination)`, and the seeded page and the atoms come
  from the same parse, as the modified generator requirement demands. The route `resolve` key stays
  `pagination`, so the BC routes files do not change.
- No double fetch: the resolver fetches once. The atoms are created already hydrated. URL rewrites
  only change the query string, and with `paramsChange` that reruns no resolver and recreates no
  component. A restore from the stored copy writes the restored params to the URL in that same
  first effect run.
- Writes use `replaceUrl: true`. Back leaves the list instead of stepping through every sort click,
  and the component never has to re-hydrate on `popstate`. The writer emits only non-default params
  (`search ''`, sort `null`, page 0, size = `defaultPageSize` and filter `null` are omitted, by
  writing `null` under `merge`). `view` and any foreign params survive. It navigates only when the
  serialized params differ from the current ones.
- External query change on the same component, such as a sidebar link to the same list while it is
  open: `useUrlWorkingState` subscribes to `route.queryParamMap`. A map that differs from the last
  params it wrote is handled like an entry. With no working-state params, the current state is
  written back, because it equals the copy. With params, they are parsed and applied through
  `paginated.hydrate(...)` plus one `refetch()`.
- Search needs no extra debounce. `au-table-search` already emits after 300 ms, and the URL follows
  the atoms.
- `usePaginatedDataTable` gains `initialState`, `workingState: Signal<TableWorkingState>`
  (computed from the atoms, sort taken as `sorting[0] ?? null`), `setSort`, `setPage`, and
  `hydrate(state)`. `hydrate` sets the atoms without resetting the page and without fetching; it
  serves the deferred filter and external changes. `useTablePagination` gains an optional initial
  `pageIndex`. The preset itself still neither reads nor writes the URL.
- `au-table-filters` receives its initial value through the minimal change that mirrors
  `au-table-search`: a controlled `value = input<ColumnFilter[] | undefined>(undefined)`, synced
  into `activeFilters` by an effect that does not emit `filtersChange`. The list binds
  `[value]="paginated.filters.value()"`. That covers hydration, the deferred filter and the
  discard: the notice path sets `[]`.
- Hand-written route lists (`tools/procedure`, `tools/migration`) follow the same pattern by hand.
  `report-viewer` gets only a `tableId`, because it owns no list working state in the spec's sense. The report viewer passes `reporting.report.viewer.<reportId>`, with
  the id taken from the loaded report record, so two reports keep separate column layouts as they
  do today. The table widget mounts no toggle, so it declares no id.

### D7. Storage keys

| Purpose | Key | Value |
| --- | --- | --- |
| Column config (`au-column-toggle`) | `au-data-table-state:<tableId>` | `{ columnPinning, columnVisibility, columnOrder }` (unchanged) |
| Working-state copy | `au-data-table-working-state:<tableId>` | the serialized URL params `{ search?, sort?, page?, size?, filter? }` as strings |

The column-config key keeps its prefix and drops `router.url`. Every old key contains a `/` and no
new key does, so an old entry can never be read: abandoned, not migrated, as specified.
`ColumnToggle` drops its `Router` injection, and `tableId` becomes `input.required<string>()`, so
the type checker flags any renderer that forgets it. The working-state copy stores the URL form on
purpose: a restore goes through the same parser as the URL, so a copy that went stale after a
deploy (for example, a column no longer filterable) is discarded with the same notice. Every
`localStorage` access sits in `try/catch` and degrades to "no copy".

### D8. Notices

`useUrlWorkingState` shows at most one `toast.warning` per parse: `InvalidFilterDiscarded` when the
filter was discarded, `InvalidTableParamsDropped` when a scalar was dropped (both when both happen).
The keys go into `frontend/public/i18n/en.json` and `es.json`, at the root beside `ActiveFilters`.
The resolver never shows UI: it returns the issues, and the component shows them once, after the
route has activated.

### D9. Generator

- `tableId` in the list template: `` `${toCamelCase(bc)}.${toCamelCase(module)}.list` ``, the same
  formatters the `@Auth('<bc>.<module>.get')` decorators use in the backend templates. For example,
  `businessPartnerPortal.businessPartner.list`. It is emitted as a `protected readonly tableId`, then
  bound to `<au-column-toggle [tableId]="tableId">` and passed to `useUrlWorkingState`. An
  embed-capable list emits `tableId` as a `computed` that returns `<bc>.<module>.embed` in embed mode
  (its columns differ, so the stored layout must not be shared with the standalone list), and
  `useUrlWorkingState` keeps the literal `.list` id because it is enabled only in standalone mode.
- Embed mode: the template passes `enabled: () => this.mode() === 'standalone'`, evaluated inside
  the effect. Signal inputs are applied after the constructor, so reading `mode()` in a field
  initializer is not a reliable gate. A list rendered with `mode="embed"` sits under its host's
  route, whose data carries no `pagination` from this module's resolver. It therefore gets no
  initial state and keeps refetching in `ngOnInit`, as it does today.
- Resolver template: `(route) => …` reads the parsed state through `resolveListWorkingState`, builds
  the query from it (`buildSortOrder`, `buildSearchWhere`, `buildFilterWhere`, offset/limit), keeps
  `relations`/`constraint` as today, and returns the unified shape. For `hasCustomFields` it passes
  the deferred prefix.
- Columns template: unchanged, because `filterable`/`sortable` already carry everything D3 needs.
- Regeneration (**HR-CODEGEN-001** COMPLY): run `pnpm cli:build` first, so the global `catalyst`
  binary is not running a stale `dist/`. Then `catalyst generate front module --name=<bc>/<module> --force`
  for each of the 68 generated modules, one BC at a time, reconciling every `.origin` file
  individually with `catalyst origin diff/accept/reject <path>` (never the subtree form). After each
  BC, check `git status` for `<bc>.navigation.ts` and `<bc>-icons.providers.ts`: the regen rewrites
  them from a partial view with no `.origin`, and they must be restored.
- Mirror: `packages/cli/src/templates/frontend/{application,packages}/` is packager output. It is
  regenerated with `node scripts/packager/publish.mjs`, never edited by hand. The
  `cli-template-drift-check` workflow fails if it is stale. `packages/cli/src/templates/codegen/` is
  hand-written source and is edited directly.

### D10. Test strategy (test-first)

- Frontend, pure (`pnpm --filter aurora-front test -- --include <file>`; Vitest through `ng test`):
  - a table-driven `parse-working-state.spec.ts` with one row per rejection class in the spec
    (`!!!`, oversized, not JSON, wrong shape, extra key, `__proto__`/`constructor`, depth 3, 33 nodes,
    non-filterable column, disallowed operator, wrong value type, empty group, `or` under default
    capability, injected `date` rule), each asserting `filter: 'invalid'` and an untouched
    `Object.prototype`;
  - codec round trips with non-ASCII values;
  - scalar drop cases;
  - the deferred-prefix cases;
  - `serialize-working-state.spec.ts` for omitted defaults.
- Frontend, composables: extend `use-paginated-data-table.spec.ts` (initial state, first-fetch
  offset/limit/order, `workingState` emissions, `hydrate` without page reset). Add
  `use-url-working-state.spec.ts` with a router stub: replace-navigation, merge that keeps `view`,
  storage write, disabled when `enabled()` is false, external-change handling, one notice.
- `column-toggle` storage-key test: same key across `router.url` changes; old key ignored.
- CLI (`pnpm cli:test`): a new `packages/cli/test/codegen/frontend/list-table-id-and-url-state.test.ts`
  rendering a single-word and a multi-word BC/module (`iam/tag`, `business-partner-portal/business-partner`),
  an embed-capable module and a `hasCustomFields` module, asserting the emitted `tableId`, the
  `enabled` gate, the resolver's parsed-state query and the unified return shape.

## Risks / Trade-offs

- [A URL `page` beyond the last page returns an empty page] → It is a valid integer, so it is
  accepted. The pager still shows the total, and one click returns. No clamp is added without an incident.
- [`replaceUrl` means Back does not undo a sort or a filter] → Accepted. Stepping through history
  would need `popstate` re-hydration, for no measured need.
- [Regenerating 68 modules collides with customized lists] → Reconcile per BC and per file, restore
  the BC-level navigation/icon files after each BC, and commit one BC at a time.
- [Users lose their column layouts once] → Accepted in the proposal (BREAKING user data); T-462
  moves layouts server-side.
- [A custom-field deep link waits for the catalog] → Only when the URL filter names a custom-field
  column; the table shows its loading state, never a wrong page.

## Migration Plan

Merge the framework (`@aurora`) and the templates first, then regenerate per BC, then hand-edit the
four hand-written components (the report viewer with its `<reportId>` data key, see D1), then run
the packager. There is no data migration. Rollback is a git
revert: old URLs carry no params that the old code would misread, and the new storage keys are
simply ignored.

## Open Questions

- Backend follow-up (measured, outside this change): an unknown `where` column and an unknown `order`
  column both surface as internal server errors (`relations.js:828`; `drizzle.criteria.ts:687`, `:717`)
  instead of a 400. Record it as a follow-up task, with that evidence, if someone trips over it.
