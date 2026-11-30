# Design

## Context

Motivation and scope: see `proposal.md`. Requirements: the delta specs under `specs/`. This document
settles HOW. It builds on T-461 (`openspec/changes/archive/2026-11-29-add-table-identity-and-url-working-state/design.md`,
D3 parser capability and D4 column metadata source) and does not reopen its URL format, caps or
whole-filter discard.

Facts from the current code that shape the approach:

| Fact | Evidence |
| --- | --- |
| A column carries no data type for filtering; only synthetic custom-field columns carry `customField.type` | `frontend/src/@aurora/components/data-table/types.ts:81-129` |
| The leaf value is a string and the vocabulary has six text-shaped operators | `types.ts:223-240` |
| The filter atom holds `ColumnFilter[]`; the preset converts to and from the tree with `toColumnFilters`/`toFilterTree` | `composables/atoms/data-table/use-table-filters.ts:16-22`, `composables/presets/use-paginated-data-table.ts:143-154,285` |
| `toColumnFilters` throws on anything but a flat root `and` | `components/data-table/lib/filter-tree-adapters.ts:19-34` |
| The compiler is a flat AND of `iLike`/`eq`/`gt`/`lt`; a dot-path id becomes a nested EXISTS | `lib/build-filter-where.ts:13-75`, `lib/nested-column.ts:22-31` |
| Custom-field filters go through `resolveFilter` → `resolveCustomFieldFilter`, which can return `undefined` (the caller drops the filter) | `lib/resolve-custom-field-filter.ts:71-113`, `use-paginated-data-table.ts:184-190` |
| The parser defaults to `groupOperators: ['and']`, `maxDepth: 1`; operators default to `FILTER_OPERATORS`; the value rule is keyed by `customField.type` only; `deferred` fires only for unknown columns with a deferred prefix | `lib/parse-working-state.ts:90-119,154-180` |
| The resolver skips the first fetch on `deferred`; the binding resolves it once `deferredMetadata()` returns, and does nothing for a list that passes no `deferredMetadata` | `lib/resolve-list-working-state.ts:49-52`, `composables/presets/use-url-working-state.ts:183-202` |
| `au-table-filters` is a popover with a flat list; its chips live inside the popover | `components/data-table/components/table-filters.component.ts:37-163` |
| `useAsyncSearchList` has no by-ids lookup; `au-async-multiple-search-select` fetches nothing and takes labels of ids outside `options` from `selected` | `lib/use-async-search-list.ts:38-115`, `components/async-multiple-search-select/async-multiple-search-select.component.ts:41-56,232-245` |
| Row → `Option` uses `expandDisplayFieldTemplate` with the target `front.displayField` template | `pipes/to-options.pipe.ts:22-35`, `packages/cli/src/generator/domain/cross-schema-resolver.ts:219-232` |
| `ServerTableState.columnFilters` is only ever produced as `[]` (two grid widgets) and copied into the filter atom by four detail components and the detail template | `grid-select-multiple-elements.component.ts:267`, `grid-pick-dialog.component.ts:249`, `__module_name__-detail.component.ts.eta:620,627` |
| The columns template sends many-to-one AND one-to-one-with-field through one `fk` branch via `isForeignKeyRelationshipProperty`; int/decimal/array/json fall into the generic branch with `filterable: true` | `__module_name__.columns.ts.eta:48-53,137-186,319-336`, `packages/cli/src/generator/domain/property-filters.ts:435-437` |
| The DSL validator accepts a leaf with several operators (`{ gte, lte }`) | `packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts:211-236` |
| `au-datetime-picker` writes `Date#toISOString()`; `au-date-picker` writes `YYYY-MM-DD` | `components/datetime-picker/datetime-picker.component.ts:104,221`, `components/date-picker/date-picker.component.ts:72,109` |
| Enum labels are `<prefix>.<VALUE>` through `resolveEnumLabel`, falling back to the raw value | `lib/resolve-enum-label.ts:18-30` |

## Goals / Non-Goals

**Goals:**

- One tree end to end: atom, URL, parser, compiler, builder and chips all hold `FilterTree`. No flat adapter remains.
- The filter type is declared once per column, as plain data. Operators, value rules, control and compilation derive from it.
- A relation filter never shows a result that later changes: lookup first, then one fetch.

**Non-Goals:**

- Typed filters for custom-field columns (D5 of the decision record): their leaves compile exactly as before.
- `timestamp` columns, hand-written deep relation paths with no FK of their own, saved views (T-462/T-463).
- `NULL` handling for `notIn` (see Risks).
- Any backend change.

## Decisions

### D1. Leaf shape: one leaf per condition, `v: string | string[]`

`FilterLeaf.v` widens to `string | readonly string[]`. A range is ONE leaf, `o: 'between'`,
`v: [from, to]`, where an empty string is an open bound. Lists (`in`, `notIn`, `overlap`) use
`string[]`. T-461 leaves with a string `v` stay valid when their operator is allowed for the column.

- Why: a range inside an OR group must mean "inside the range".
- Rejected: a range as two leaves (`gte` + `lte`). Inside an `or` they would read "from X OR to Y".

### D2. Relation filter by FK, for every FK-owning relation column

Every column built by the `fk` branch gets filter type `relation`, with `in` ("es uno de") and
`notIn` ("no es ninguno de"). That covers many-to-one and BelongsTo one-to-one (one-to-one WITH `field`).
Both are selected by the single predicate `isForeignKeyRelationshipProperty`, the one the resolver
and list templates already use (decision D2b). The user picks by name; the leaf stores uuids; the
compiled `where` is flat on the FK, `{ legalEntityId: { in: [...] } }`, with no EXISTS. The visible
column does not change. The column becomes filterable whatever the type of its display field;
`searchable` keeps its text-display gate. HasOne and many-to-many keep the `text` filter when their
display field is text and stay unfilterable otherwise. Hand-written deep paths with no FK of their
own (e.g. `businessPartner.tenant.name`) are left as they are.

- Why: an FK is the exact identity of the related record; text on the display field is ambiguous,
  and it does not even work when that field is not text (`columns.ts.eta:179-183`).
- Rejected: keeping the free-text `iLike` on the display field beside the relation filter. One
  filter type per column; partial name search stays in the global search.

### D3. Column metadata stays pure; the list component owns the relation data sources

`columns.ts` imports nothing new. It emits only plain data (D6 below). The generated
`*-list.component.ts` creates one data source per relation column, the same way the detail
component does (`__module_name__-detail.component.ts.eta:649-669`). It passes the sources to
`au-table-filters` and `useUrlWorkingState` in a map keyed by column id. **HR-PORTS-001** COMPLY:
nothing BC-specific lives in `@aurora`; the target `LIST_CONFIG` comes in as data.

- Rejected: the target `LIST_CONFIG` referenced from `columns.ts`. That brings cross-module imports,
  a cycle risk A↔B, and makes the columns depend on the data layer.

### D4. Date and dateTime ranges

| Type | Control | Compiles to |
| --- | --- | --- |
| `date` | two `au-date-picker` | `gte`/`lte` on `YYYY-MM-DD` |
| `dateTime` | two `au-datetime-picker` (date + time) | `gte`/`lte` on the exact ISO instants |

`timestamp` has no use in `blueprint/` and gets no filter type.

- Rejected: a day-only picker for `dateTime` compiled to local midnight and `lt` the next day.

### D5. Custom-field columns unchanged

Synthetic columns keep free text and the old six operators. Their leaves reach
`resolveCustomFieldFilter` unchanged (D8).

- Rejected: typing them now. Nothing needs it yet; it is a later extension of
  `resolve-custom-field-filter.ts`, not a rewrite (YAGNI).

### D6. Column filter declaration (`DataTableColumnDef.filter`)

New types in `components/data-table/types.ts`, exported through the existing barrel (**HR-BARRELS-005** COMPLY):

```ts
export const COLUMN_FILTER_TYPE = {
  TEXT: 'text', NUMBER: 'number', DATE: 'date', DATE_TIME: 'dateTime', BOOLEAN: 'boolean',
  ENUM: 'enum', ENUM_ARRAY: 'enumArray', TEXT_ARRAY: 'textArray', RELATION: 'relation',
} as const;

export interface ScalarColumnFilter { readonly type: 'text' | 'number' | 'date' | 'dateTime' | 'boolean' | 'textArray' }
export interface OptionsColumnFilter { readonly type: 'enum' | 'enumArray'; readonly options: readonly string[]; readonly i18nPrefix: string }
export interface RelationColumnFilter { readonly type: 'relation'; readonly field: string }
export type ColumnFilterSpec = ScalarColumnFilter | OptionsColumnFilter | RelationColumnFilter;
```

- The array element kind is part of the type (`enumArray`, `textArray`), so the union stays discriminated by `type`.
- `DataTableColumnDef` is typed so that `filterable: true` requires `filter`. A hand-written column
  that forgets it fails in the type checker, not in a silent fallback to text (golden rule 2).
  `mergeCustomFieldColumns` declares `filter: { type: 'text' }` on its synthetic columns.
- `i18nPrefix` is the `EnumCell` prefix (`<bc>.<module>.<PropPascal>`), so chips and options reuse `resolveEnumLabel`.

Operators:

| Constant | Content |
| --- | --- |
| `FILTER_OPERATORS` (full vocabulary) | `contains`, `equals`, `startsWith`, `endsWith`, `greaterThan`, `lessThan`, `between`, `in`, `notIn`, `overlap` |
| `FILTER_OPERATORS_BY_TYPE` | text: contains, equals, startsWith, endsWith · number: equals, between · date/dateTime: between · boolean: equals · enum/relation: in, notIn · enumArray: overlap · textArray: contains |
| `CUSTOM_FIELD_FILTER_OPERATORS` | the six pre-change operators (D5) |

`getFilterableColumns` returns `FilterableColumn` = `LabeledColumn & { filter: ColumnFilterSpec; operators: readonly FilterOperator[] }`.
The operators come from one helper, `filterOperatorsOf(column)` (the custom-field set when
`customField` is present, the per-type set otherwise), which `buildWorkingStateMetadata` also uses.

### D7. Parser: grammar raised, per-type operators and value rules, relation deferral

`buildWorkingStateMetadata` (`parse-working-state.ts:90-119`) changes:

| Field | Before | After |
| --- | --- | --- |
| `groupOperators` default | `['and']` | `['and', 'or']` |
| `maxDepth` default | 1 | 2 |
| per-column `operators` | `options.operators[key] ?? FILTER_OPERATORS` | `options.operators[key] ?? filterOperatorsOf(column)` |
| per-column `type` (injected-rule key) | `customField?.type` | `customField?.type ?? filter.type` |
| per-column `valueRule` | none | built-in rule from `filter` (static columns only; none for custom fields) |
| `relationIds` (metadata) | — | optional `ReadonlySet<string>` of ids known to exist (option `relationIds`) |

Leaf validation order: exact keys `c,o,v` → operator in the vocabulary → **shape by operator** →
column filterable → operator allowed for the column → built-in rule → injected rule.

| Operator group | Required `v` |
| --- | --- |
| contains, equals, startsWith, endsWith, greaterThan, lessThan | non-empty string, ≤ 256 chars |
| in, notIn, overlap | non-empty array; each element a non-empty string ≤ 256 |
| between | array of exactly 2 strings ≤ 256; at least one non-empty |

Built-in rules, applied to each non-empty scalar (`ValueRule` keeps its `(value: string, operator) => boolean` signature):

| Filter type | Rule |
| --- | --- |
| number | `^-?\d+(\.\d+)?$` |
| date | `^\d{4}-\d{2}-\d{2}$` and a real calendar day |
| dateTime | `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$` and `Date.parse` finite (what `au-datetime-picker` writes) |
| boolean | `'true'` or `'false'` |
| enum, enumArray | value ∈ `options` |
| relation | uuid format |
| text, textArray | generic shape only |

Relation deferral: when `metadata.relationIds` is undefined, a valid relation leaf sets
`deferred` and adds its uuids to `pendingRelationIds`. When `relationIds` is defined, every uuid
must be in it, or the leaf is invalid and the whole filter is discarded. `WorkingStateParseResult` gains
`pendingRelationIds?: ReadonlyMap<string /* column id */, readonly string[]>`. The rest of the tree is
still fully validated first, so an invalid part elsewhere discards immediately with no lookup.

Breaking effect on saved URLs: no migration. The existing whole-discard plus notice handles each case
(`InvalidFilterDiscarded`, T-461 D8):

| Saved leaf | Now |
| --- | --- |
| text `greaterThan`/`lessThan` | operator not allowed → discarded |
| free-text operator on a relation column (same id, e.g. `legalEntity.name`) | operator not allowed → discarded |
| `contains`/`greaterThan` on a number or date column | operator not allowed → discarded |
| `equals` on a number column, text operators on a text column | still valid |

### D8. Compiler on the tree (`buildFilterWhere`)

New signature: `buildFilterWhere(tree: FilterTree | null, columns: readonly DataTableColumnDef<unknown>[], resolveFilter?): WhereClause | undefined`.
The flat compile and `toColumnFilters`/`toFilterTree` are removed.

- **Groups:** compile each child, drop the `undefined` ones. Zero children → `undefined`; one → that child
  unwrapped; more → `{ and | or: [...] }`. A group emptied by dropped custom-field leaves disappears, so
  Drizzle never receives an empty `and` (T-461 D2).
- **Leaves:** look up the column by key. An unknown column throws: only the parser or the builder
  produce leaves, so reaching it is a wiring bug (golden rule 2).

| Column | Operator | Output |
| --- | --- | --- |
| `customField` present | any of the six | build `ColumnFilter { column: c, columnLabel: c, operator: o, value: v }` → `resolveFilter?.(f) ?? f`; `undefined` drops the leaf; a `CustomFieldFilter` → `nestCustomFieldWhere`; a returned `ColumnFilter` → `nestWhereCondition(c, toFilterLeaf(o, v))` (identical to today, `build-filter-where.ts:69-75`) |
| text | contains/equals/startsWith/endsWith | `nestWhereCondition(c, toFilterLeaf(o, v))` (a dot-path still nests: HasOne/m2m EXISTS) |
| number | equals | `nestWhereCondition(c, { eq: Number(v) })` |
| number | between | `{ gte?: Number(from), lte?: Number(to) }`, empty bound left out |
| date, dateTime | between | `{ gte?: from, lte?: to }` on the strings |
| boolean | equals | `{ eq: v === 'true' }` |
| enum | in / notIn | `{ in: v }` / `{ notIn: v }` |
| enumArray | overlap | `{ overlap: v }` |
| textArray | contains | `{ contains: [v] }` |
| relation | in / notIn | flat `{ [filter.field]: { in \| notIn: v } }`, never nested |

Compile sites, both from the tree (same function, same columns ⇒ same `where`):

| Site | Change |
| --- | --- |
| `use-paginated-data-table.ts:172-206` `buildFetchInput` | `buildFilterWhere(filters.value(), resolveColumns(), config.resolveFilter)` |
| `data-access/__module_name__.resolvers.ts.eta:330` | `buildFilterWhere(state.filter, columns)`; the `toColumnFilters` import goes away. A deferred filter (custom field or relation) never reaches it, because `state.filter` is `null` and `skipFetch` is set |
| hand-written `iam/account/data-access/account.resolvers.ts` | same edit by hand |
| `tools/procedure` and `tools/migration` resolvers (generated header, hand-edited in T-461) | same edit by hand |

### D9. Atom and preset state

| Item | Change |
| --- | --- |
| `useTableFilters` | `value: Signal<FilterTree \| null>`, `set(tree \| null)` |
| `usePaginatedDataTable` | `initialState.filter` and `hydrate` set the tree directly; `workingState.filter = filters.value()`; `setFilters(tree \| null)` |
| `ServerTableState.columnFilters: ColumnFilter[]` | becomes `filter: FilterTree \| null`; the two grid widgets emit `null`; the detail template (`:620,627`) and the four hand-written detail components (`iam/role`, `fiscal/tax`, `business-partner-portal/legal-entity`, `automation/state-machine-transition`) call `filters.set(state.filter)` |
| `ColumnFilter` | survives only as the input of `resolveCustomFieldFilter` / `resolveFilter` (D5) |

There is no `columnLabel` in the tree. Chips and the builder resolve a column label at render time from
their `columns` input by key and fall back to the id, as `chipLabel` already does (`table-filters.component.ts:192-194`).

### D10. Relation data source and restore

New preset `composables/presets/use-relation-filter-source.ts` (exported through the presets barrel):

```ts
useRelationFilterSource<T extends { id: string }>({ listConfig, searchColumns, displayFieldTemplate }): RelationFilterSource
interface RelationFilterSource {            // type in data-table/types.ts
  readonly options: Signal<Option[]>;       // rows → Option via expandDisplayFieldTemplate
  readonly loading: Signal<boolean>;
  readonly labels: Signal<ReadonlyMap<string, string>>; // every id seen in options or by findByIds
  onSearch(term: string): void;
  onLoadMore(): void;
  findByIds(ids: readonly string[]): Promise<ReadonlySet<string>>; // ids that exist
}
```

It composes `useAsyncSearchList` unchanged. `findByIds` runs its own `useGraphqlPaginate` with
`where: { id: { in: ids } }`, `limit: ids.length`. The label cache is the single owner of names, so
chips, the builder's `[selected]` input, and the restore all read `labels()`, and no names travel in the tree.

Restore flow. It reuses T-461's `deferred` outcome; the resolver performs no lookup:

```
resolver: parse → relation leaf, no relationIds → 'deferred' → skipFetch (pagination undefined)
component: atoms hydrated without filter; urlState.pending() → table loading
useUrlWorkingState deferred effect:
  late = config.deferredMetadata ? config.deferredMetadata() : metadata   (undefined → wait)
  pending ids? → Promise.all(relationSources[col].findByIds(ids)) → found
  parse({ filter: raw }, { ...late, relationIds: found })
     valid   → hydrate(filter); labels already cached by findByIds
     invalid → notify(['filter']) (whole filter discarded, URL rewritten by the write effect)
  clear pending → refetch() once
```

- `UrlWorkingStateConfig` gains `relationSources?: Readonly<Record<string, RelationFilterSource>>`.
  The binding keeps `pendingRelationIds` beside `deferredRaw` and feeds both from the entry parse and from
  `followQuery`. A generation counter discards a lookup overtaken by a newer external change.
- The effect no longer requires `deferredMetadata`. Today it returns early without it
  (`use-url-working-state.ts:186-187`), which would leave a relation filter pending forever on lists without custom fields.
- A failed lookup is not caught: the table keeps its loading state, as a failed catalog does in T-461 D5 (golden rule 2).

### D11. Builder in a side panel, chips per root node in a popover

| Component | Role | Inputs / outputs |
| --- | --- | --- |
| `au-table-filters` (edited, same selector) | toolbar host: split button (`hlmButtonGroup`): Filters opens the `hlm-sheet`; a second part, only while a filter is applied, shows the node count and opens an `hlm-popover` with one chip per root node and "Clear" ("Limpiar") | `columns: FilterableColumn[]`, `relationSources` (default `{}`), `value: FilterTree \| null` → `filtersChange: FilterTree \| null` |
| `au-filter-builder` (new, presentational) | sheet body; edits a draft copied from `value` | same inputs → `apply: FilterTree \| null`, `cancel`, `cleared`, `draftChange: FilterGroup` (every edit, so the host keeps the draft) |
| `au-filter-condition` (new, presentational) | one row: column, operator, value control by filter type | column + leaf draft → `change`, `remove` |

- Controls: text and textArray → `hlmInput`; number → one input, or two for `between`; date → two
  `au-date-picker`; dateTime → two `au-datetime-picker`; boolean → Yes/No select; enum and enumArray →
  multi-select of `options` with labels from `resolveEnumLabel(i18nPrefix)`; relation →
  `au-async-multiple-search-select` bound to the source (`options`, `loading`, `searchChange`, `loadMore`,
  and `[selected]` built from `labels()` for the current ids); custom-field columns → free text with
  `CUSTOM_FIELD_FILTER_OPERATORS`.
- Builder rules: a root group plus at most one level of subgroups; one AND ("Y") / OR ("O") switch per
  group; "+ condición" in every group; "+ grupo" only at the root; "Limpiar" empties the draft and removes the applied filter at once (the builder emits `cleared`; the panel stays open on the empty draft, so Cancel no longer restores the old filter; decided with the owner in the visual review, so it behaves like "Limpiar" of the popover; both buttons share the `Clear` label); "Aplicar"
  emits the draft, or `null` when it is empty. "Aplicar" stays disabled while a condition is incomplete
  or a subgroup is empty, so the builder never emits a tree the parser would reject.
- Draft lifetime: `au-table-filters` holds the draft (fed by `draftChange`) because the builder is
  destroyed when the sheet closes. Closing with X, Esc or the backdrop keeps the draft for the next
  opening; "Cancelar" discards it and returns to the applied filter; a new applied filter (apply, a
  removed chip, the `value` input, a URL restore) replaces it. The draft lasts as long as the screen.
  Decided with the owner during the visual review.
- Chips live in the popover, not in the toolbar, so applying or removing a filter never shifts the table. "Limpiar" emits `null` and closes the popover; removing the last chip does the same. Decided with the owner during the visual review (11.7), replacing the first design's chips in the toolbar.
- Chips: one per child of the root. A leaf chip reads `<column> <operator> <value>`: enum through
  `resolveEnumLabel`, relation through `labels()`, `between` as from–to with an open bound shown
  one-sided. A subgroup chip summarizes its conditions joined by its operator. Removing a chip emits the
  root without that node, so the root operator never changes; an emptied root emits `null`.
- Label text (pure, so it is testable without the DOM) lives in `lib/describe-filter-node.ts`.
- New global i18n keys go in `frontend/public/i18n/{en,es}.json` beside `ActiveFilters`: `Between`,
  `IsOneOf`, `IsNoneOf`, `HasAnyOf`, `And`, `Or`, `AddCondition`, `AddGroup`, `Apply`, `Clear`, `From`, `To`, `Yes`, `No`, `ActiveFiltersCount` (accessible name of the active-filters button), `FiltersDescription` (panel description).

### D12. Generator

A new domain helper, `getColumnFilterType(property)`, in `packages/cli/src/generator/domain/property-filters.ts`
is the single YAML-type → filter-type mapping. It has unit tests and is exposed to templates through `it.filters`.

Columns template (`__module_name__.columns.ts.eta`), branch by branch:

| Branch (lines) | Today | After |
| --- | --- | --- |
| embedded i18n (118-136) | `filterable` | + `filter: { type: 'text' }` |
| fk: many-to-one and one-to-one with `field` (137-186) | `filterable` only with a text display field | always `filterable`, `filter: { type: 'relation', field: '<fk property camel>' }`; `searchable` still gated on a text display field, and the comment narrows to search |
| hasOne (187-224), m2m (225-267) | `filterable` with a text display field | same gate + `filter: { type: 'text' }` |
| boolean (268-279) | `filterable` | + `{ type: 'boolean' }` |
| enum (280-296) | `filterable` | + `{ type: 'enum', options: [<enumOptions>], i18nPrefix: '<bc>.<mod>.<PropPascal>' }` |
| date / dateTime (297-318) | `filterable` | + `{ type: 'date' }` / `{ type: 'dateTime' }` |
| generic (319-336) | `filterable` for every remaining type | varchar/char/text → `text`; int/smallint/bigint/decimal/float → `number`; array + `arrayOptions.type: enum` → `enumArray` with options and prefix; array + varchar → `textArray`; json/jsonb/blob, array of id or any other element, and timestamp → no `filterable`, no `filter` |

The masked types (`password`, `secret`, `encrypted`) never reach the loop (`columns.ts.eta:21`, `property-predicates.ts:70-71`).

List component template (`features/__module_name__-list.component.ts.eta`):

- For each property matching `isForeignKeyRelationshipProperty` that emits a column, emit
  `protected readonly <rel>FilterSource = useRelationFilterSource<Target>({ listConfig: <TARGET>_LIST_CONFIG, searchColumns: getSearchableColumnIds(get<Target>StandaloneColumns({ translator: this.transloco })), displayFieldTemplate: '<target displayField template>' })`.
  The template comes from `getTargetDisplayFieldTemplate`. Imports follow the paths the template
  already uses for relation targets (`:296-346`).
- Emit `protected readonly relationFilterSources = { '<column id>': this.<rel>FilterSource, ... }`.
  A module with no FK relation emits neither the sources nor the map.
- Bind `<au-table-filters [columns] [relationSources]="relationFilterSources" [value]="paginated.filters.value()" (filtersChange)="paginated.setFilters($event)">` (`:470-474`).
- Pass `relationSources` to `useUrlWorkingState` (`:867-883`).

Resolvers template: D8. The detail template needs only the `ServerTableState` rename (D9).

Regeneration (**HR-CODEGEN-001** COMPLY), as in T-461 D9:

1. Run `pnpm cli:build`.
2. Run `catalyst generate front module --name=<bc>/<module> --force` for every generated list, one BC at a time.
3. Reconcile each `.origin` with `catalyst origin diff/accept/reject <path>` (never a directory), keeping only the hunks of this change.
4. After each BC, restore `<bc>.navigation.ts` / `<bc>-icons.providers.ts` (`git status`).
5. Run `node scripts/packager/publish.mjs` for the template mirror.

Hand edits: `iam/account/account.columns.ts`, `iam/account/data-access/account.resolvers.ts`,
`tools/procedure` and `tools/migration` list components, and the four detail components of D9.
`supplier-document-list.columns.ts` declares no filterable column and is untouched.

### D13. Test strategy (test-first)

Frontend: `pnpm --filter aurora-front test --include=<spec> --watch=false`.

| Spec | Cases |
| --- | --- |
| `parse-working-state.spec.ts` (extend) | shape per operator group (the spec's rejection rows); built-in rule per type (bad number, `2026-02-30`, non-ISO instant, `'yes'`, enum not in options, bad uuid); text `greaterThan` and relation `contains` rejected; T-461 string leaf still valid; `or` + subgroup accepted by default; relation leaf → `deferred` + `pendingRelationIds`; with `relationIds` missing one id → invalid |
| `build-filter-where.spec.ts` (rewrite) | one row per row of the D8 table; `or` with `between` keeps `gte`+`lte` in one condition; single-child unwrap; empty group; custom-field leaf output byte-equal to the pre-change fragment; dropped custom-field leaf prunes its group; unknown column throws |
| `column-helpers.spec.ts` | `getFilterableColumns` operators per type and for custom-field columns |
| `use-paginated-data-table.spec.ts` | the atom holds the tree; the first fetch compiles it; `hydrate` |
| `use-url-working-state.spec.ts` | relation restore: all found → one filtered fetch; one missing → notice, no filter, one fetch; no relation leaf → no lookup; lists without `deferredMetadata` |
| `use-relation-filter-source.spec.ts` | `findByIds` query shape; `labels` filled from options and from `findByIds` |
| `table-filters.component.spec.ts`, `filter-builder.component.spec.ts`, `describe-filter-node.spec.ts` | one chip per root node; removing a subgroup chip keeps the root operator; "+ grupo" only at the root; "Aplicar" disabled when incomplete; close without applying leaves `value` unchanged |

Each test must fail if the mapping it covers is broken: assert the exact `where` object, not that one is present.

CLI (`pnpm cli:test`):

- `getColumnFilterType` unit table.
- A codegen test rendering a fixture with int, decimal, date, dateTime, boolean, enum, array-of-enum,
  array-of-varchar, array-of-id, jsonb, a many-to-one over a uuid display field, and a one-to-one with `field`.
  It asserts the emitted `filter` per column, one `useRelationFilterSource` per FK relation, none
  without one, and the resolver's `buildFilterWhere(state.filter, columns)`.
- Renders must parse (`ts.transpileModule` with diagnostics), per the eta-templating skill.

## Risks / Trade-offs

- [`notIn` excludes rows whose FK or enum is `NULL` (SQL `NOT IN` semantics)] → Accepted and visible
  in the result. An "or is empty" option would be a new feature with no incident behind it.
- [A list component now imports the `LIST_CONFIG` and columns of each FK target, so two lists that
  reference each other import each other] → Same import shape the list template already emits for
  dialog relations (`:296-346`), with no cycle incident so far. A cycle would fail the build visibly.
- [The first fetch of a list opened with a relation filter waits for one lookup round trip] → Only
  when the URL or stored copy holds a relation leaf; the table shows its loading state, never a wrong page.
- [Saved URLs with now-invalid leaves (D7 table) lose their filter once] → Accepted; the notice
  explains it. These leaves exist only since T-461 (merged 2026-11-29).
- [`Number(v)` loses precision for `bigint` beyond 2^53] → Accepted. No list filters values that large.
- [Regenerating about 69 modules collides with customized lists] → Per-file `.origin` reconciliation,
  per-BC commits, and restoring the BC-level files, as in T-461.

## Migration Plan

1. Merge the framework (`@aurora` types, parser, compiler, atom, preset, binding, components) together
   with the hand-written consumers of `ServerTableState` and `getFilterableColumns`, so the type
   checker passes in one step.
2. Merge the generator helper and templates.
3. Regenerate per BC and reconcile.
4. Make the hand edits of D12.
5. Run the packager.

There is no data migration. Rollback is a git revert: URLs with `between`/`in`/`or` written after the
change would be rejected by the old parser with the existing notice.
