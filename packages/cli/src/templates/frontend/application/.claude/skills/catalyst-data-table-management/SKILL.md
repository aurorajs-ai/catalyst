---
name: catalyst-data-table-management
description: >
  Data table management patterns for Aurora Catalyst (TanStack Table + Spartan). Covers column
  definitions, cell rendering (text, HTML, components), reactive translations, the data-table
  infrastructure (sort, filter, export, toggle, pagination, search), table identity (`tableId`), the
  working state kept in the URL and in `sessionStorage`, and the saved views manager
  (`au-data-table-views`, `DataTableViewsStore`). Trigger: When defining data table columns,
  rendering custom cells, managing column translations, working with sortable/filterable/exportable
  columns, adding a `tableId`, wiring `useUrlWorkingState` / `resolveListWorkingState`, reading
  and writing the `search`/`sort`/`page`/`size`/`filter`/`view` query params, adding the views
  manager to a list, saved views, active view, `DataTableViewsStore`, `DataTableLayoutStore`,
  `ColumnToggle.applyLayout`, or the column layout of a table.
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## When to Use

- Defining columns in `*.columns.ts` files for list views
- Rendering custom cell content (text, HTML, Angular components)
- Adding sortable, filterable, exportable, or searchable columns
- Adding a column that displays / sorts / filters / searches by a related entity's field
- Passing translated column labels to data-table infrastructure components
- Debugging translation reactivity on language change in tables
- Understanding the separation between entity i18n and component UI i18n
- Naming a table (`tableId`) or keeping its search/sort/page/filter in the URL
- Adding the saved views manager to a list, or binding a `DataTableViewsStore` adapter

---

## Column Definition Pattern

Columns are defined in `*.columns.ts` files using `GridColumnDef<T>`. Each column declares its
capabilities explicitly:

```typescript
// tag.columns.ts
export const getTagBaseColumns = (properties?: {
  translator?: TranslocoService;
}): GridColumnDef<IamTag>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'name',
      id: 'name',
      label: () => translator?.translate('iam.tag.Name') ?? 'Name',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      searchable: true,
      cell: (info) => `${info.getValue<string>()}`,
    },
  ];
};
```

### GridColumnDef Properties

| Property     | Type                       | Purpose                                                 |
| ------------ | -------------------------- | ------------------------------------------------------- |
| `label`      | `string \| (() => string)` | Translation key or function returning translated string |
| `sortable`   | `boolean`                  | SortButton header when true, plain label header if not  |
| `filterable` | `true` + `filter`          | Included in `getFilterableColumns()`; requires `filter` |
| `filter`     | `ColumnFilterSpec`         | Filter type of the column (see "Column Filters")        |
| `exportable` | `boolean`                  | Included in `getExportableColumns()`                    |
| `searchable` | `boolean`                  | Included in `getSearchableColumnIds()`                  |

### CRITICAL

- **No `header` needed** for a column with a `label`. `useDataTable` calls `applySortHeaders`
  internally: a `sortable: true` column gets a `SortButton` header, any other column gets its
  label as plain text. A column without `label` and `header` shows its `id` (TanStack fallback).
- **Translated headers and cells refresh on a language switch** because `useDataTable` (and so
  `useStaticDataTable` / `usePaginatedDataTable`) wraps every function `header` and `cell` to read
  Transloco's language signal; it therefore needs an injection context and a provided
  `TranslocoService`, which a spec must provide too.
- **`filterable: true` requires `filter`.** `DataTableColumnDef` is typed so that a forgotten
  `filter` fails the type checker; `filterable: false` (or absent) forbids `filter`.

---

## Cell Rendering Patterns

Three approaches for rendering cell content, from simple to complex:

### 1. Plain text

For cells that display raw values without formatting:

```typescript
{
  accessorKey: 'name',
  id: 'name',
  cell: (info) => `${info.getValue<string>()}`,
}
```

Rendered via `[innerHTML]` in the table template. Suitable for strings, numbers, dates as text.

### 2. HTML formatting

For cells that need inline styling, badges, or simple markup:

```typescript
{
  accessorKey: 'status',
  id: 'status',
  cell: (info) => {
    const status = info.getValue<string>();
    const color = status === 'active' ? 'green' : 'red';
    return `<span class="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium
      bg-${color}-50 text-${color}-700">${status}</span>`;
  },
}
```

Still rendered via `[innerHTML]`. Suitable for formatted text, badges, colored indicators. Limited
to static HTML — no Angular bindings or event handlers.

### 3. Angular component

For cells that need interactivity, Angular bindings, icons, tooltips, or complex layouts:

```typescript
import { auroraRenderComponent } from '@aurora';

{
  id: 'actions',
  cell: () => auroraRenderComponent(TagListActionsCell, {
    inputs: { onRequestDelete: (tag: IamTag) => this.requestDelete(tag) },
  }),
}
```

The component is a standard Angular standalone component that uses `injectAuroraRenderContext` to
access row data:

```typescript
@Component({
  template: `
    <button (click)="onEdit()">Edit</button>
    <button (click)="onDelete()">Delete</button>
  `,
})
export class TagListActionsCell {
  private readonly context = injectAuroraRenderContext<AuroraCellContext<IamTag>>();
  readonly onRequestDelete = input.required<(tag: IamTag) => void>();

  onEdit() {
    // access row data via this.context.row.original
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }
}
```

`@aurora` is the only code that imports `@tanstack/angular-table`: columns, cells and specs
outside `frontend/src/@aurora` take `auroraRenderComponent`, `injectAuroraRenderContext`,
`AuroraRender` and the `Aurora*` types (`AuroraCellContext`, `AuroraHeaderContext`,
`AuroraColumnDef`, `AuroraTable`, `AuroraRow`, `AuroraColumn`) from the `@aurora` barrel.

### Decision guide

```
Need event handlers, Angular bindings, or icons?
  YES → auroraRenderComponent (Angular component)
  NO  → Need HTML formatting (badges, colors)?
          YES → HTML string with Tailwind classes
          NO  → Plain text string
```

---

## Translation Strategy

### Core Principle: Separation of Responsibility

| Type                                                            | Who translates              | How                                       |
| --------------------------------------------------------------- | --------------------------- | ----------------------------------------- |
| **Entity data** (column names like "Name", "RowId")             | Parent component            | `input()` with already-translated strings |
| **Component UI** (buttons, headings like "Filters", "Contains") | Data-table component itself | `*transloco` with global translation keys |

Data-table infrastructure components (`SortButton`, `TableFilters`, `TableExport`, `ColumnToggle`)
are **dumb** regarding entity translations. They receive `LabeledColumn[]` with labels already
resolved.

### Reactive labels with `label` as function

`label` accepts `string | (() => string)`. When a `TranslocoService` is available, use a function to
make translations reactive:

```typescript
label: () => translator?.translate('iam.tag.Name') ?? 'Name',
```

The function is called at render time — inside `*transloco` which re-renders on language change. The
fallback (`?? 'Name'`) covers the case where the scope isn't loaded yet.

---

## List Component Pattern

The list component passes `TranslocoService` to column definitions and exposes column helpers as
**functions** so they re-execute on each render inside `*transloco`:

```typescript
export default class TagListComponent {
  private readonly transloco = inject(TranslocoService);

  // columns — label functions close over transloco
  private readonly baseColumns = getTagBaseColumns({ translator: this.transloco });

  // lazy functions — re-execute on each render for reactive translations
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);

  // table columns — baseColumns spread directly, useDataTable handles sort headers
  protected readonly columns: GridColumnDef<Entity>[] = [...actionColumns, ...this.baseColumns];
}
```

### CRITICAL

- `filterableColumns`, `exportableColumns`, `toggleableColumns` MUST be **functions** (arrow
  functions), not static properties. They are called in the template inside `*transloco`, which
  re-renders on language change. Each call resolves `label()` with the current language.
- `searchColumns` can be static — search column IDs don't change with language.

---

## Template Binding Pattern

Inside `*transloco="let t; scope: 'scopeName'"`, the column functions are called on each render:

```html
<div *transloco="let t; scope: 'iam'">
  <au-table-filters
    [columns]="filterableColumns()"
    [relationSources]="relationFilterSources"
    [value]="paginated.filters.value()"
    (filtersChange)="paginated.setFilters($event)"
  />
  <au-column-toggle
    #columnToggle
    [tableId]="tableId"
    [table]="table"
    [columns]="toggleableColumns()"
  />
  <au-table-export
    [table]="table"
    [columns]="exportableColumns()"
  />
  <au-table-search [placeholder]="t('FilterPlaceholder')" />
</div>
```

`au-column-toggle` and `au-table-export` receive `LabeledColumn[]` (`{ key: string; label: string }`).
`au-table-filters` receives `FilterableColumn[]`: the same pair plus the column's `filter` spec and
its allowed `operators`. `[relationSources]` is only needed when a column has `filter.type:
'relation'`.

---

## Infrastructure Types

Shared types from `@aurora/components/data-table/types.ts`, all exported from the `@aurora` barrel:

```typescript
export interface LabeledColumn {
  key: string;
  label: string;
}

// Label + declared filter type + operators the column accepts (what au-table-filters reads).
export type FilterableColumn = LabeledColumn & {
  readonly filter: ColumnFilterSpec;
  readonly operators: readonly FilterOperator[];
};

// The filter is a tree: a root group of leaves and subgroups.
export interface FilterLeaf { readonly c: string; readonly o: string; readonly v: string | readonly string[] }
export type FilterGroup = { readonly and: readonly FilterNode[] } | { readonly or: readonly FilterNode[] };
export type FilterNode = FilterGroup | FilterLeaf;
export type FilterTree = FilterGroup; // the root is always a group
```

`ServerTableState.filter` is a `FilterTree | null`. The legacy flat `ColumnFilter` type survives only
as the input of a custom-field `resolveFilter` (see "Custom-field columns").

---

## Column Helper Functions

All in `@aurora/components/data-table/lib/`:

| Function                          | Returns                       | Used by                                           |
| --------------------------------- | ----------------------------- | ------------------------------------------------- |
| `resolveLabel(label)`             | `string`                      | Internal — resolves `string \| (() => string)`    |
| `applySortHeaders(columns)`       | `GridColumnDef[]`             | Internal — called by `useDataTable`               |
| `getFilterableColumns(columns)`   | `FilterableColumn[]`          | List component → `au-table-filters`               |
| `filterOperatorsOf(column)`       | `readonly FilterOperator[]`   | Internal — operators of a column (filter UI and parser) |
| `getExportableColumns(columns)`   | `LabeledColumn[]`             | List component → `au-table-export`                |
| `getToggleableColumns(columns)`   | `LabeledColumn[]`             | List component → `au-column-toggle`               |
| `getSearchableColumnIds(columns)` | `string[]`                    | List component → search logic                     |
| `getRelationsNode(columns)`       | `RelationsBlock \| undefined` | List component / resolver → query DSL `relations` |

---

## Relation Columns

A column that displays / sorts / filters / searches a field from an **associated entity** (not from
the row's own table) is a relation column. Two pieces describe it:

1. The column id uses dot notation (e.g. `'boundedContext.name'`) — TanStack uses it as the accessor
   and the data-table builders translate it into an Aurora Query DSL nested `where` object /
   dot-path `order` field.
2. The column declares its association explicitly via `relation: { association }` — used by
   `getRelationsNode` to derive the DSL `relations` node (the successor of the Sequelize `include`
   tree).

### How to declare one

```typescript
// One-level relation (most common case)
{
  // TanStack supports dot notation in `accessorKey` for nested objects.
  // The explicit `id` MUST be set when `accessorKey` contains a dot.
  accessorKey: 'boundedContext.name',
  id: 'boundedContext.name',
  // Explicit declaration: this column reads from the `boundedContext` relation.
  // The string MUST match the relation name the backend schema declares (the
  // DSL whitelist validator rejects unknown relations).
  relation: { association: 'boundedContext' },
  label: () => translator?.translate('iam.permission.BoundedContext') ?? 'Bounded Context',
  sortable: true,
  searchable: true,
  filterable: true,
  exportable: true,
  cell: (info) => `${info.getValue<string>() ?? ''}`,
}

// Deep chain (nested relations) — same shape as the old Sequelize `include`
{
  accessorKey: 'account.user.name',
  id: 'account.user.name',
  relation: {
    association: 'account',
    include: [{ association: 'user' }],
  },
  label: () => translator?.translate('OAuth.UserName') ?? 'User',
  sortable: true,
  searchable: true,
  cell: (info) => `${info.getValue<string>() ?? ''}`,
}
```

### What the builders do automatically

| Builder            | Flat id (`'name'`)                | Relation id (`'boundedContext.name'`)            |
| ------------------ | --------------------------------- | ------------------------------------------------ |
| `buildSearchWhere` | `{ name: { iLike: '%v%' } }`      | `{ boundedContext: { name: { iLike: '%v%' } } }` |
| `buildFilterWhere` | `{ name: { iLike: '%v%' } }` (a text `contains` leaf) | `{ boundedContext: { name: { iLike: '%v%' } } }`; a `relation`-typed column filters `{ <field>: { in } }` instead |
| `buildSortOrder`   | `[{ field: 'name', dir: 'asc' }]` | `[{ field: 'boundedContext.name', dir: 'asc' }]` |

Bare operator keys (`iLike`, `eq`, `in`, …) with NO `[...]` bracket wrapping and NO `$`-prefix are
the Aurora Query DSL leaf grammar. A relation predicate nests as a plain object keyed by the
relation name (`{ boundedContext: { name: { iLike } } }`) — an EXISTS-style filter, not a join
column reference. `order` stays a dot-path STRING on the `field` key (`'boundedContext.name'`); the
backend resolves the join transparently — there is no array-tuple form (`['assoc','col',dir]`)
anymore.

### Wiring the `relations` node

For the DSL to eager-load the relation (so its columns come back on each row), derive the
`relations` node from the columns with `getRelationsNode` and pass it on every paginate query
(initial resolver and subsequent fetches):

```typescript
// permission-list.component.ts / permission.resolvers.ts
const relations = getRelationsNode(getPermissionStandaloneColumns());

queryPaginate<IamPermission>(queryPagination, paginationKey, fields, {
  query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]), relations },
});
```

`getRelationsNode` reads the column's `relation` field (it does NOT scan ids), so the dependency is
visible at the column definition site. It also **deep-merges** relation trees: two columns
referencing the same root association share an entry
(`{ account: { relations: { user: true, tenant: true } } }`), and their nested chains are unioned
without duplicates. Source column objects are never mutated. Returns `undefined` when no column
declares a relation, so callers pass the result straight through (no length/emptiness checks
needed).

### Limitations

- The dot in the column id is reserved for "relation field." Don't use a literal dot in an id for
  any other purpose.
- The `relation` field expresses the chain to **load**, not the field path itself — keep them in
  sync. Mismatched declarations (e.g. `id: 'account.user.name'` paired with
  `relation: { association: 'account' }` only) will produce a query whose `relations` node doesn't
  reach as deep as the `where`/`order` dot-path references.
- Sorting by a to-MANY relation column is rejected by the backend with a descriptive error (it would
  duplicate parent rows per child) — only to-ONE relation columns are safe to mark `sortable: true`.
  This is why the generated m2m column (`relation: { association: '<rel>' }` over a many-to-many
  property) never carries `sortable`, regardless of the target's display field.
- A relation column whose target aggregate is `table`-i18n (companion table, e.g. `country.name`) IS
  safe to mark `sortable`/`searchable`/`filterable`: the column's own `relation` chain is still a
  to-ONE hop (the FK into the target), and the backend resolves the translated field through the
  target's companion internally — the generator emits it exactly like any other text relation column
  (`__module_name__.columns.ts.eta`, the FK branch has no `table`-i18n special case).

---

## Column Filters

A filterable column declares HOW it is filtered with `filter: ColumnFilterSpec`. The type fixes the
control the user sees, the operators it offers, the value format the URL parser accepts and the Query
DSL `where` it compiles to.

```typescript
{ id: 'invoiceDate', filterable: true, filter: { type: 'date' } }
{ id: 'status', filterable: true,
  filter: { type: 'enum', options: ['draft', 'posted'], i18nPrefix: 'bpp.purchaseInvoiceHeader.Status' } }
{ id: 'legalEntity.name', relation: { association: 'legalEntity' }, filterable: true,
  filter: { type: 'relation', field: 'legalEntityId' } }
```

| `filter.type` | Extra fields              | Operators                                   | Control                           | Compiles to (`where`)                          |
| ------------- | ------------------------- | ------------------------------------------- | --------------------------------- | ---------------------------------------------- |
| `text`        | —                         | `contains` `equals` `startsWith` `endsWith` | text input                        | `{ iLike }` with wildcards, or `{ eq }`        |
| `number`      | —                         | `equals` `between`                          | number input, or from–to pair     | `{ eq }` (a `Number`), or `{ gte, lte }`       |
| `date`        | —                         | `between`                                   | two `au-date-picker`              | `{ gte, lte }`                                 |
| `dateTime`    | —                         | `between`                                   | two `au-datetime-picker`          | `{ gte, lte }`                                 |
| `boolean`     | —                         | `equals`                                    | select: empty / Yes / No          | `{ eq: true }` or `{ eq: false }`              |
| `enum`        | `options`, `i18nPrefix`   | `in` `notIn`                                | `au-multiple-search-select`       | `{ in }` / `{ notIn }`                         |
| `enumArray`   | `options`, `i18nPrefix`   | `overlap`                                   | `au-multiple-search-select`       | `{ overlap }`                                  |
| `textArray`   | —                         | `contains`                                  | text input                        | `{ contains: [value] }`                        |
| `id`          | —                         | `equals`                                    | text input                        | `{ eq }` for a uuid, nothing otherwise         |
| `relation`    | `field` (the FK property) | `in` `notIn`                                | `au-async-multiple-search-select` | `{ <field>: { in } }` / `{ <field>: { notIn } }` |

The table is `FILTER_OPERATORS_BY_TYPE` (`types.ts`); `filterOperatorsOf` reads it.

- **`id` is for a hand-written column over a `uuid` column that is not a foreign key** (an
  `auditableId`, a correlation id): the user pastes one id. Do not use `text` there: its partial-match
  operators compile to `ILIKE`, and Postgres has no `ILIKE` on `uuid` (`operator does not exist`,
  measured), so the query fails. `id` offers `equals` only and compiles a value that is not a uuid to
  no condition at all, so a half-typed id never reaches the database. The generator never emits `id`.

- `i18nPrefix` is the `EnumCell` prefix (`<bc>.<module>.<PropPascal>`): chips and options label the
  values with `resolveEnumLabel`, the same function the cells use.
- `between` is inclusive. An empty bound is open (`v: ['2026-01-01', '']` is "from that day on");
  both empty is invalid.
- `relation` filters by the foreign key itself, never by the display field, so the compiled `where`
  is NOT nested under the relation name. The column keeps its dot-path id for sort and search.
- A custom-field column keeps free text: its `filter` is `{ type: 'text' }` but its operators are
  `CUSTOM_FIELD_FILTER_OPERATORS` (the six free-text ones, `greaterThan`/`lessThan` included) and
  its leaf goes through `resolveFilter` (see "Custom-field columns").
- `FilterOperator` has ten members (`FILTER_OPERATORS`); each type accepts the subset above.
  `buildFilterWhere` throws on a leaf with an unknown column, an operator its type lacks or a value
  of the wrong shape: only the builder and the parser produce leaves, so that is a wiring bug.

### The filter tree

A filter is a tree of groups and leaves. A leaf is one condition; `v` is a string for the single
operators (`contains`, `equals`, `startsWith`, `endsWith`, `greaterThan`, `lessThan`) and a string
list for `in`, `notIn`, `overlap` and the `[from, to]` pair of `between`.

```typescript
// status is draft or posted, AND (amount is 100 OR the invoice is not paid)
{ and: [
    { c: 'status', o: 'in', v: ['draft', 'posted'] },
    { or: [
        { c: 'amount', o: 'equals', v: '100' },
        { c: 'isPaid', o: 'equals', v: 'false' },
    ] },
] }
```

| Rule           | Value                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------- |
| Depth          | root group + one level of subgroups (`MAX_FILTER_DEPTH` = 2); subgroups only under the root |
| Group operator | one per group, `and` or `or`; groups are non-empty                                          |
| Compilation    | `buildFilterWhere(tree, columns, resolveFilter?)`: a group is a bare `and`/`or`; a group with one child is unwrapped; an empty one disappears |

### The filter UI

`au-table-filters` is the toolbar host: a split button (`hlmButtonGroup`) and a side panel
(`hlm-sheet`) holding `au-filter-builder`. The first part of the button opens the panel. The second
part exists only while a filter is applied: it shows the node count and opens an `hlm-popover` with
**one chip per root node** and "Clear" (emits `null`; same `Clear` label as the panel). The toolbar shows no chips, so the
table never shifts when a filter changes. The builder sits in a `@defer` block, so
it and its controls (pickers, selects) load when the panel first opens, not in the initial bundle.
`au-filter-builder` and `au-filter-condition` are internal to `au-table-filters` and are NOT exported
from the barrel: a re-export would pull them back into every eager import of the data table.

- A chip is a whole root node: a leaf reads `<column> <operator> <value>` (a range reads
  `<column> <from> – <to>`, one-sided `≥ <from>` / `≤ <to>` when a bound is open); a subgroup reads its
  conditions joined by its own operator, in parentheses. The text comes from the pure
  `describeFilterNode`. Removing a chip removes the node; the operator joining the rest never changes.
- The builder edits a DRAFT copy and emits `apply` only from its Apply button. Its Clear is the one
  exception: it empties the draft and emits `cleared`, and the host removes the applied filter at
  once while the panel stays open. Closing the panel any other way changes nothing. Apply is enabled exactly when the working-state parser
  (`parseWorkingState`) would accept the draft, so the URL can always restore what the user applied.
- "+ group" adds a subgroup whose operator is the opposite of the root's (that is why a subgroup
  exists) and is offered only at the root. Each condition row is `au-filter-condition`: column, operator
  and the control of the column's type.
- `au-table-filters` takes `[value]` as a controlled value (it never emits `filtersChange` for it), so
  the host hydrates or clears the filter. The list wires
  `[value]="paginated.filters.value()"` and `(filtersChange)="paginated.setFilters($event)"`.

### Relation filters

A column with `filter.type: 'relation'` needs a data source. The list component owns it, because the
target's `LIST_CONFIG` comes in as data. `useRelationFilterSource` (injection context) builds a
`RelationFilterSource`:

```typescript
protected readonly legalEntityFilterSource =
  useRelationFilterSource<BusinessPartnerPortalLegalEntity>({
    listConfig: LEGAL_ENTITY_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(getLegalEntityStandaloneColumns({ translator: this.transloco })),
    displayFieldTemplate: '{name}', // the target's front.displayField
  });
// keyed by the column id
protected readonly relationFilterSources = { 'legalEntity.name': this.legalEntityFilterSource };
```

The map goes to `<au-table-filters [relationSources]>` and to `useUrlWorkingState({ relationSources })`.
A relation leaf with no entry in the map throws (builder, chips and restore alike).

`RelationFilterSource` exposes `options`, `loading`, `onSearch`, `onLoadMore`, `findByIds(ids)` (the
subset that still exists) and `labels`: the single owner of the names of the ids a filter holds. Chips,
the builder and the URL restore read `labels()`; no name travels in the tree or the URL.

**Restore from the URL.** A relation leaf holds ids that may have been deleted since the URL was saved,
so the parser reports the filter as `deferred` with the ids to look up (`pendingRelationIds`, by column
id) and the resolver sets `skipFetch`. `useUrlWorkingState` then calls `findByIds` for each column and
re-parses with the ids found (`relationIds`):

- every id exists: the filter is applied and the table fetches once;
- any id is missing: the WHOLE filter is discarded with the `InvalidFilterDiscarded` notice, and the
  table fetches once without it.

`urlState.pending()` is true meanwhile: show the table's loading state. A failed lookup is not caught:
it surfaces and the table keeps loading.

---

## Table Identity and Working State

### `tableId`

Every table that persists anything has a `tableId`: `<bc>.<module>.<variant>[.<dataKey>]`, camelCase
like the permission names (`iam.tag.list`, `businessPartnerPortal.businessPartner.list`).

- `<variant>` tells apart the tables of one module (`list`, `viewer`, ...). Generated lists emit
  `<bc>.<module>.list`.
- `<dataKey>` is optional and comes from DATA, only for a table whose columns depend on a record:
  the report viewer uses `reporting.report.viewer.<reportId>`.
- The id never derives from the URL or the router state.
- The first two segments plus `get` name the module's read permission (`iam.tag` → `iam.tag.get`),
  whatever follows. This is a naming rule that keeps the id aligned with the permission names; no
  code reads the permission from the id.
- `au-column-toggle` takes `tableId` as a required input (`input.required<string>()`).

### URL params

| Param    | Value                                                              |
| -------- | ------------------------------------------------------------------ |
| `search` | free text                                                          |
| `sort`   | column id; `-col` = descending                                     |
| `page`   | 0-based non-negative integer                                       |
| `size`   | one of the table's page-size options (`DEFAULT_PAGE_SIZE_OPTIONS`) |
| `filter` | base64url of a compact JSON tree (below)                           |
| `view`   | id of the active saved view; owned only when a views store is available |

`view` names the view the list is on. Without a views store (`DataTableViewsStore.available` false)
it stays inert: read and preserved, never applied, and not counted as an entry param.

Only the route-owning list binds the URL. Embedded lists, m2m managers and dialogs keep their state
in memory (`enabled: () => false` in `useUrlWorkingState`). Writes replace the history entry.

### The `filter` param

Base64url of the compact JSON of the filter tree (see "The filter tree"): `{and:[…]}` / `{or:[…]}` /
leaf `{c,o,v}` (column id, operator, `v` string or string list). The root is always a group.

```
filter = base64url({"and":[{"c":"status","o":"in","v":["draft","posted"]},
                           {"c":"invoiceDate","o":"between","v":["2026-01-01",""]}]})
```

| Limit                  | Value                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| Encoded length         | 2000 chars (`MAX_FILTER_PARAM_LENGTH`)                                                                |
| Nodes                  | 32 (`MAX_FILTER_NODES`)                                                                               |
| Chars per string value | 256 (`MAX_FILTER_VALUE_LENGTH`); non-empty, except a `between` bound, where empty is open             |
| Depth                  | 2 (`MAX_FILTER_DEPTH`); groups must be non-empty                                                      |
| Per-table grammar      | `groupOperators` (default `['and', 'or']`) and `maxDepth` (default 2) in `buildWorkingStateMetadata`  |

A leaf is valid only if, in this order: `c`, `o`, `v` are its exact keys; `o` is in `FILTER_OPERATORS`;
`v` has the shape the operator needs (string, non-empty list, or a pair for `between`); the column is
`filterable`; the operator is allowed for it (the `operators` option, else `filterOperatorsOf`); and each
non-empty value passes the value rule of its filter type:

| Filter type         | Value rule                                                                  |
| ------------------- | --------------------------------------------------------------------------- |
| `number`            | `-?\d+(\.\d+)?`                                                             |
| `date`              | `YYYY-MM-DD` and a real calendar day                                        |
| `dateTime`          | ISO instant `YYYY-MM-DDTHH:mm:ss(.sss)Z` (what `au-datetime-picker` writes) |
| `boolean`           | `true` or `false`                                                           |
| `enum`, `enumArray` | one of the declared `options`                                               |
| `relation`          | a uuid, and (once looked up) an id that exists                              |
| `id`                | a uuid                                                                      |
| `text`, `textArray` | any string                                                                  |

A saved URL with a leaf that does not fit is discarded whole, with the usual notice. These are
rejected: `greaterThan`/`lessThan` on a text column; a free-text operator on a relation column (for
example `contains` on `legalEntity.name`); `contains` or `greaterThan` on a number or date column.
`equals` on a number and the text operators on a text column stay valid. Custom-field columns keep
their six operators, so their saved URLs are unaffected.

### Invalid input

- An invalid part of `filter` discards the WHOLE filter (dropping one branch of an `or` would change
  the result), with a notice and a URL rewrite to the canonical form. So does a relation id that no
  longer exists.
- An invalid scalar (`sort`, `page`, `size`) is dropped to its default, with a notice.
- Notices are shown by the component after the route activates, never by the resolver.

### Session copy and the column layout port

Both live in `sessionStorage`: they survive a reload of the tab and end with the browser session.

| Key                                     | Holds                                                                                                              |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `au-data-table-working-state:<tableId>` | the URL form of the state (including `view`); restored when the list is entered with no working-state params, through the same parser |
| `au-data-table-state:<tableId>`         | column layout (`columnPinning`, `columnVisibility`, `columnOrder`), written by `SessionStorageDataTableLayoutStore` |

`au-column-toggle` persists the column layout through the `DataTableLayoutStore` port (`load(tableId)`
returns an observable, `save` and `clear` are fire-and-forget; none throws). The declared defaults
apply first and the stored layout when `load` emits. A layout equal to the one the store already
holds is not saved back, and `reset()` calls `clear`.

- The scaffold binds `SessionStorageDataTableLayoutStore` (`aurora-port.providers.ts`); it degrades to
  "no layout" when storage fails. No package replaces it: the column layout never goes to the server
  as the account's own state.
- Entry order of a list: URL params, else the session copy, else (with a views store) the active
  view of the account (see "Saved views"), else the declared defaults.
- The filter, the sort and the page never go through the layout port: they live in the URL.
- `ColumnToggle` exposes `declaredLayout()` (the layout declared at first render: what a default view
  is), `applyLayout(layout)` (applies a stored layout, ignores unknown column ids and returns them;
  declared sticky columns stay pinned and declared visibility holds for the columns the layout does
  not name) and `reset()` (restores the declared layout and clears the stored one).

### Resolver and component flow

```typescript
// tag.resolvers.ts — the route resolver parses the entry once
const workingState = resolveListWorkingState(route, {
  tableId: 'iam.tag.list',
  metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
});
// returns { pagination, workingState }; workingState.skipFetch = true when the first fetch must wait

// tag-list.component.ts — atoms are created hydrated, then the URL is bound
protected readonly paginated = usePaginatedDataTable<IamTag>({
  // ...
  initialState: this.dataResolved?.workingState.state,
});
protected readonly urlState = useUrlWorkingState({
  tableId: this.tableId,
  paginated: this.paginated,
  metadata: buildWorkingStateMetadata(this.baseColumns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  resolved: this.dataResolved?.workingState,
  enabled: () => true,
});
```

`useUrlWorkingState` rewrites the URL to the canonical form, shows the notices, follows external
query changes and keeps the stored copy in sync. It returns the `UrlWorkingStateBinding`:
`pending`, `activeViewId`, `views`, `entryView`, `params`, `applyView`, `markActive` and
`reloadViews`. Pass `relationSources` when the list has relation filters, so a view's relation
filter resolves. In the template, bind loading as `paginated.loading() || urlState.pending()`:
`pending` is also true on a new session while the first fetch waits for the active view.

---

## Saved Views

A saved view holds a filter, a sort and a column layout. Search, page and page size never belong to
a view. «Vista predeterminada» is the declared state of the list (no filter, no sort,
`declaredLayout()`); it is not a stored view.

### The port

`DataTableViewsStore` (`list`, `create`, `update`, `delete`, `setActive`, and `available`):

- `list(tableId)` emits `{ views, activeViewId }`: the views visible to the account and the one it
  last chose (`null` is the default view). The account's default row never appears as a view.
- `NoDataTableViewsStore` is the scaffold default (`available` false): the manager does not render,
  `view` stays inert, and the write methods error so a wiring mistake is visible.
- `TableViewToolsStore` is the `tools` adapter (`blueprint/packages/tools.yaml` `frontend.bindings`;
  the last binding wins): views and the active-view pointer live on the server, so they follow the
  account across browsers. Sharing needs a permission; editing a shared view needs `iam.sudo`.

### The component

```html
<au-data-table-views
  [tableId]="tableId"
  [workingState]="urlState"
  [columnToggle]="columnToggle"
  [columns]="filterableColumns()"
  [relationSources]="relationFilterSources"
/>
```

| Input             | Meaning                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| `tableId`         | the table the views belong to                                                   |
| `workingState`    | the `useUrlWorkingState` binding (applies filter and sort, marks the active view) |
| `columnToggle`    | the `#columnToggle` reference of `au-column-toggle` (applies and resets columns)  |
| `columns`         | the `filterableColumns()`: they name the leaves of a filter in the summary      |
| `relationSources` | optional; the list's `relationFilterSources` when it has relation filters       |

Generated lists place it beside `au-table-search`; a list that supports embedding renders it only
inside `@if (mode() === 'standalone')`, so an embedded list shows no manager. Hand-written lists
(`tools/procedure`, `tools/migration`) carry the same toolbar.

### Behavior

- Choosing a view applies its filter and sort (search, page and size stay) and its columns
  (`applyLayout`); choosing the default view clears filter and sort and calls `reset()`. Both record
  the choice through `setActive`.
- A new session (no URL params, no session copy) starts from the active view: filter and sort through
  the working state (`entryView`), columns through the manager; the first fetch waits meanwhile
  (`urlState.pending()`). The default view starts from the declared columns.
- The trigger shows a modified mark when the current state differs from the active view; saving
  creates a view or updates the active one.
- Notices (toasts, in the account's language): `TableViews.InvalidFilterDiscarded` (the filter of a
  view was invalid and was not applied), `TableViews.UnknownColumnsDropped` (columns of a view no
  longer exist), `TableViews.ActiveViewUnavailable` (the active view was deleted: the default view
  is restored) and `TableViews.Saved`.

### Custom-field columns

Their columns exist only after the catalog loads. A module with custom fields passes
`deferredColumnPrefixes` and `deferSearch: true` to `buildWorkingStateMetadata` (in resolver AND
component) and `deferredMetadata` to `useUrlWorkingState`, returning the metadata with the late
columns or `undefined` while they have not loaded:

- a `filter` on an unknown column with a deferred prefix is `deferred`, not invalid; a non-empty
  search is held too (`deferSearch`). The rest of the tree is still validated, so an invalid part
  elsewhere discards at once;
- the resolver then sets `skipFetch`; the component fetches once `deferredMetadata()` returns
  (`paginated.refetch()`);
- `urlState.pending()` is true meanwhile: show the table's loading state. See
  `fixture/custom-field-parent/features/custom-field-parent-list.component.ts`.

---

## Component Responsibilities

| Component         | Entity labels                       | UI text                                | Notes                                           |
| ----------------- | ----------------------------------- | -------------------------------------- | ----------------------------------------------- |
| `SortButton`      | Via `input()` — already translated  | None                                   | Completely dumb                                 |
| `TableFilters`    | Via `[columns]` — `FilterableColumn[]` | `*transloco` (Filters, And, Or, Contains, etc.) | Operator labels are UI text; enum values use `resolveEnumLabel`, relation names `labels()` |
| `TableExport`     | Via `[columns]` — `LabeledColumn[]` | `*transloco` (Export, CSV, Excel)      |                                                 |
| `ColumnToggle`    | Via `[columns]` — `LabeledColumn[]` | `*transloco` (Columns, Reset)          | Uses `effect` + `untracked`; requires `tableId`; exposes `applyLayout`/`reset`/`declaredLayout` |
| `DataTableViews`  | Via `[columns]` — `FilterableColumn[]` | `*transloco` (`TableViews.*`)       | Needs `DataTableViewsStore` and `CurrentAccountService`; renders only when the store is `available` |
| `TablePagination` | None                                | `*transloco` (Rows per page, etc.)     |                                                 |
| `TableSearch`     | Placeholder via `input()`           | None                                   | Completely dumb                                 |

---

## ColumnToggle Reactivity

`ColumnToggle` maintains internal state (visibility, sticky, drag order) that must survive language
changes. It uses `effect` + `untracked` to sync labels without infinite loops:

```typescript
effect(() => {
  const table = this.table();                              // tracked
  const labelMap = new Map(this.columns().map(...));        // tracked

  untracked(() => {
    const current = this.toggleItems();                    // NOT tracked
    if (current.length === 0) {
      // initialize from table
    } else {
      // only update if labels actually changed
      const needsUpdate = current.some(item => {
        const newLabel = labelMap.get(item.key);
        return newLabel && newLabel !== item.label;
      });
      if (needsUpdate) { this.toggleItems.set(...); }
    }
  });
});
```

### CRITICAL

- `untracked()` prevents reading `toggleItems` from becoming a dependency of the effect.
- The `needsUpdate` check prevents writing when labels haven't changed, avoiding re-render loops.
- Without both guards, the component enters an infinite loop.

---

## Anti-patterns

| Anti-pattern                                        | Why it fails                                | Correct approach                                                |
| --------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------- |
| Static `filterableColumns` property                 | Captures one language at init time          | Use arrow function: `() => getFilterableColumns(...)`           |
| `translator.translate()` at init time               | Returns key if scope not loaded             | Use `label: () => translator?.translate(...) ?? fallback`       |
| `TranslocoPipe` in `SortButton`                     | Adds transloco dependency to dumb component | `SortButton` receives translated string from `applySortHeaders` |
| `t(col.label)` in infrastructure for entity data    | Mixes UI and entity responsibilities        | Receive translated labels via `input()`                         |
| Signal read + write in `effect` without `untracked` | Infinite loop                               | Wrap in `untracked()` + guard with `needsUpdate`                |
| Inferring sortable from `label` presence            | Opaque, implicit behavior                   | Use explicit `sortable: true`                                   |
| HTML string for interactive cells                   | No Angular bindings or events               | Use `auroraRenderComponent` with Angular component                |
