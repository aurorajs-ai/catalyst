## ADDED Requirements

### Requirement: List-component sources table state from `usePaginatedDataTable`

The `<mod>-list.component.ts` template SHALL emit a component that delegates all server-paginated table state to the `usePaginatedDataTable<T>` composable preset from `@aurora`. The component SHALL NOT emit:

- A `searchValue` signal, a `columnFilters` signal, or a `pagination` signal for the table data.
- A call to `useDataTable({...})` with manual `onSortingChange` / `onPaginationChange` callbacks.
- A `private async fetchData(...)` method.
- Imports for `buildSortOrder`, `buildSearchWhere`, `buildFilterWhere`, `Operator`, or `type SortingState`.

The component SHALL emit a `paginated` field defined as:

```typescript
protected readonly paginated = usePaginatedDataTable<T>({
  paginate: (input) => /* this.shell.list.paginate(input) | this.list.paginate(input) */,
  columns: this.columns,
  searchableColumnIds: this.searchColumns,
  defaultPageSize: DEFAULT_PAGE_SIZE,
  // optional: constraint, relationIncludes (see modified requirement)
});
```

The HTML template SHALL bind `<au-table-search>`, `<au-table-pagination>`, `<au-column-toggle>`, and `<au-table-export>` against `paginated.table` (the TanStack `Table<T>` exposed by the composable) and `paginated.search.value()` (current search atom) — not against an internal `table` field of the component.

#### Scenario: List-component does not emit manual fetchData scaffolding

- **WHEN** the codegen processes any aggregate (with or without dialog mode, with or without relations)
- **THEN** the emitted `<mod>-list.component.ts` does NOT contain `private async fetchData`, `searchValue`, `columnFilters`, `useDataTable`, or imports of `buildSortOrder`, `buildSearchWhere`, `buildFilterWhere`, `Operator`, or `type SortingState`

#### Scenario: List-component declares paginated composable

- **WHEN** the codegen processes any aggregate
- **THEN** the emitted `<mod>-list.component.ts` imports `usePaginatedDataTable` from `@aurora` and declares `protected readonly paginated = usePaginatedDataTable<T>({ paginate, columns, searchableColumnIds, defaultPageSize: DEFAULT_PAGE_SIZE, ... })`
- **AND** the `paginate` callback delegates to `this.shell.list.paginate(input)` when `detailMode === 'dialog'` or to `this.list.paginate(input)` when `detailMode === 'view'`

#### Scenario: HTML toolbar binds to the composable surface

- **WHEN** the codegen emits the toolbar markup for the list
- **THEN** `<au-table-search>` declares `[value]="paginated.search.value()"` and `(search)="paginated.setSearch($event)"`
- **AND** `<au-table-filters>` declares `(filtersChange)="paginated.setFilters($event)"`
- **AND** `<au-column-toggle>`, `<au-table-export>`, and `<au-table-pagination>` consume `[table]="paginated.table"`

### Requirement: List-component resolver prefetch via `paginated.seed()`

The `<mod>-list.component.ts` template SHALL consume the route resolver's first page by calling `this.paginated.seed(seed)` from the component's `constructor()`, where `seed` is read from `this.route.snapshot.data['pagination']`. The component SHALL NOT initialize a `pagination` signal from the resolver data.

When the resolver returns a relational shape `{ pagination, <rel>Options }` (modules with relational widgets), only `pagination` SHALL be passed to `seed()`; `<rel>Options` SHALL continue to feed signal-backed inputs as before.

When the component runs in `embed` mode (and `supportsEmbed === true`), `paginated.seed()` SHALL NOT be called (the resolver is not consulted in embed); instead the component SHALL call `void this.paginated.refetch()` from `ngOnInit()`.

#### Scenario: Standalone list seeds first page from resolver

- **WHEN** a list component is rendered as a standalone route with a resolver-provided pagination
- **THEN** the constructor reads `route.snapshot.data['pagination']` and calls `this.paginated.seed(seed)` if defined

#### Scenario: Embed list refetches on init instead of seeding

- **WHEN** a list component runs with `mode() === 'embed'` (a host detail shell embeds it)
- **THEN** the constructor does NOT call `paginated.seed()` and `ngOnInit` invokes `void this.paginated.refetch()`

#### Scenario: Resolver with relational options seeds only pagination

- **WHEN** the aggregate has at least one relational widget and the resolver returns `{ pagination, <rel>Options }`
- **THEN** the constructor calls `paginated.seed(dataResolved.pagination)` and the `<rel>Options` signals are initialized from `dataResolved.<rel>Options`

### Requirement: Direct template bindings without handler methods

The `<mod>-list.component.ts` template SHALL NOT emit `onSearch(value)` or `onFiltersChange(filters)` methods on the component class. Search and filter state changes SHALL flow directly from the toolbar HTML bindings to the composable's mutators (`paginated.setSearch`, `paginated.setFilters`).

The component SHALL still emit business handlers that are NOT pure pass-throughs: `onNew()`, `onEdit(row)`, `onDelete(row)`, `onConfirmDelete()`, and (in dialog mode) `onDialogSave(value)`. These are unchanged from the pre-migration template except that any awaited refresh SHALL invoke `await this.paginated.refetch()` rather than `await this.fetchData()`.

#### Scenario: No onSearch / onFiltersChange methods are emitted

- **WHEN** the codegen processes any aggregate
- **THEN** the emitted class does NOT declare `onSearch` or `onFiltersChange`

#### Scenario: Business handlers refresh via paginated.refetch

- **WHEN** the codegen emits `onConfirmDelete()` or (in dialog mode) `onDialogSave()`
- **THEN** the body awaits `this.paginated.refetch()` after the mutation succeeds, NOT `this.fetchData()`

### Requirement: List-component layout container via `listContainerClass`

The `<mod>-list.component.ts` template SHALL declare a `containerClass` field populated via the `listContainerClass(mode)` helper imported from `@aurora`. The outer `<div>` of the template SHALL apply it via `[class]="containerClass"`.

For modules without `front.embedSupport`, the field SHALL be `protected readonly containerClass = listContainerClass('standalone');`.

For modules with `front.embedSupport === true`, the field SHALL be `protected readonly containerClass = computed(() => listContainerClass(this.mode()));`.

#### Scenario: Standalone-only list emits static containerClass

- **WHEN** the codegen processes a module without `front.embedSupport`
- **THEN** the class declares `protected readonly containerClass = listContainerClass('standalone')`
- **AND** the outer `<div>` uses `[class]="containerClass"`

#### Scenario: Embed-aware list emits computed containerClass

- **WHEN** the codegen processes a module with `front.embedSupport: true`
- **THEN** the class imports `computed` from `@angular/core` and declares `protected readonly containerClass = computed(() => listContainerClass(this.mode()))`

### Requirement: Embed-mode parent filter passes via composable `constraint` callback

When `front.embedSupport === true`, the list-component template SHALL pass the parent filter to the composable via the `constraint` config callback rather than merging it manually inside a `fetchData` method:

```typescript
constraint: () => {
  const pf = this.parentFilter();
  return pf ? { [pf.field]: pf.value } : null;
}
```

The component SHALL NOT compute `parentWhere` / `userWhere` AND-merge logic in its own code. The composable's internal `buildFetchInput` AND-merges the constraint with the user-supplied search and filter clauses.

#### Scenario: Embed list passes parentFilter via constraint callback

- **WHEN** the codegen processes a module with `front.embedSupport: true`
- **THEN** the `usePaginatedDataTable` config includes `constraint: () => parentFilter() ? { [pf.field]: pf.value } : null`
- **AND** the component does NOT contain manual `Operator.and` merge code

#### Scenario: Standalone-only list omits the constraint callback

- **WHEN** the codegen processes a module without `front.embedSupport`
- **THEN** the `usePaginatedDataTable` config does NOT include the `constraint` field

## MODIFIED Requirements

### Requirement: List-component wires `getRelationIncludes` into paginate query

The `<mod>-list.component.ts` template SHALL, when the aggregate has at least one many-to-one relationship:

- Import `getRelationIncludes` from `@aurora`.
- Declare a private field `private readonly relationIncludes = getRelationIncludes(this.baseColumns)`.
- Pass `relationIncludes` to the `usePaginatedDataTable` config via the `relationIncludes` callback:

  ```typescript
  protected readonly paginated = usePaginatedDataTable<T>({
    paginate: (input) => /* ... */,
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    relationIncludes: () =>
      this.relationIncludes.length > 0 ? this.relationIncludes : [],
  });
  ```

The composable's internal `buildFetchInput` is responsible for forwarding `include` in both `query.include` and `constraint.include` when the array is non-empty. The component SHALL NOT compose the `include` argument manually nor invoke `paginate()` directly.

When the aggregate has NO many-to-one relationships, the import, field, and config callback SHALL NOT be emitted.

#### Scenario: list-component without FK relations omits relationIncludes config

- **WHEN** the codegen processes an aggregate with no many-to-one relationships
- **THEN** `<mod>-list.component.ts` does NOT import `getRelationIncludes`
- **AND** the `usePaginatedDataTable` config does NOT include the `relationIncludes` field
- **AND** no `private readonly relationIncludes` field is declared

#### Scenario: list-component with FK relations passes includes via composable callback

- **WHEN** the codegen processes an aggregate with one or more many-to-one relationships
- **THEN** `<mod>-list.component.ts` imports `getRelationIncludes` from `@aurora`
- **AND** the class declares `private readonly relationIncludes = getRelationIncludes(this.baseColumns)`
- **AND** the `usePaginatedDataTable` config includes `relationIncludes: () => this.relationIncludes.length > 0 ? this.relationIncludes : []`
- **AND** the component does NOT call `paginate()` directly nor compose `include` inline
