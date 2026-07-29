## ADDED Requirements

### Requirement: List columns auto-include FK relations

The `<mod>.columns.ts` template SHALL emit, for each property in the aggregate that is a many-to-one relationship (`relationship.type: 'many-to-one'`), an additional column entry that displays the related entity's `name` field via dot-notation accessor.

The emitted column SHALL include:

- `accessorKey: '<targetCamel>.name'` and `id: '<targetCamel>.name'` (dot-notation).
- `relation: { association: '<targetCamel>' }` so that `getRelationIncludes(columns)` derives the Sequelize include tree automatically.
- `label: () => translator?.translate('<bcKebab>.<modKebab>.<TargetPascal>') ?? '<TargetPascal>'`.
- `sortable: true`, `searchable: true`, `filterable: true`, `exportable: true`.
- `cell: (info) => \`${info.getValue<string>() ?? ''}\``.

The column is emitted in the same position the FK property declares in the YAML — preserving the developer's declarative order.

The original `<rel>Id` property does NOT generate a column (existing rule: `property.type !== 'id'` excludes it); this SPEC adds the related-entity column alongside.

#### Scenario: many-to-one FK generates an auto-include column

- **WHEN** the codegen processes a property with `type: 'id'` and `relationship: { type: 'many-to-one', modulePath: '<bc>/<mod>' }`
- **THEN** `<mod>.columns.ts` includes a column entry with `accessorKey: '<targetCamel>.name'`
- **AND** the entry has `relation: { association: '<targetCamel>' }`
- **AND** the entry's id label key is `<bcKebab>.<modKebab>.<TargetPascal>`
- **AND** the entry has `searchable: true`, `filterable: true`, `sortable: true`, `exportable: true`

#### Scenario: aggregate without FK emits no relation column

- **WHEN** the aggregate has no many-to-one relationship properties
- **THEN** `<mod>.columns.ts` is byte-identical to the pre-SPEC-17 baseline (no relation columns added)

### Requirement: Resolver pre-loads first page with relation includes

The `<mod>.resolvers.ts` template SHALL, when the aggregate has at least one many-to-one relationship:

- Import `getRelationIncludes` from `@aurora`.
- Import `get<OwnPascal>StandaloneColumns` from the local `<mod>.columns`.
- In the list resolver (and the no-relational variant), compute `const include = getRelationIncludes(get<OwnPascal>StandaloneColumns())` and pass `include: include.length > 0 ? include : undefined` to the `queryPaginate` call's `query`.

When the aggregate has NO many-to-one relationships, the resolver SHALL NOT import or compute `include` — byte-identical to pre-SPEC-17 baseline.

#### Scenario: List resolver pre-loads with include

- **WHEN** the codegen processes an aggregate with a many-to-one relationship
- **THEN** the list resolver imports `getRelationIncludes` and `get<OwnPascal>StandaloneColumns`
- **AND** the resolver computes `include` and passes it in `queryPaginate`'s query
- **AND** the first page returned by the route resolver carries the related entity's data (no flicker on first render)

### Requirement: List-component wires `getRelationIncludes` into paginate query

The `<mod>-list.component.ts` template SHALL, when the aggregate has at least one many-to-one relationship:

- Import `getRelationIncludes` from `@aurora`.
- Declare a private field `private readonly relationIncludes = getRelationIncludes(this.baseColumns)`.
- Pass `include` in both `query` and `constraint` of the `paginate()` call inside `fetchData()`:
  ```typescript
  const include = this.relationIncludes.length > 0 ? this.relationIncludes : undefined;
  this.list.paginate({
    query: { where, order, offset, limit, include },
    constraint: where ? { where, include } : undefined,
  });
  ```

When the aggregate has NO many-to-one relationships, the import and field SHALL NOT be emitted; the `paginate()` call remains byte-identical to the pre-SPEC-17 baseline.

#### Scenario: list-component without FK relations is unchanged

- **WHEN** the codegen processes an aggregate with no many-to-one relationships
- **THEN** `<mod>-list.component.ts` does NOT import `getRelationIncludes`
- **AND** the `paginate()` call does NOT include the `include` field
- **AND** the file is byte-identical to the pre-SPEC-17 baseline for that aggregate

#### Scenario: list-component with FK relations passes include to paginate

- **WHEN** the codegen processes an aggregate with one or more many-to-one relationships
- **THEN** `<mod>-list.component.ts` imports `getRelationIncludes` from `@aurora`
- **AND** the class declares `private readonly relationIncludes = getRelationIncludes(this.baseColumns)`
- **AND** the `paginate()` call inside `fetchData()` passes `include` derived from `relationIncludes` in both `query` and `constraint`

### Requirement: Search and filter on FK columns work via dot-path translation

The `searchable: true` flag on FK columns combined with the dot-path id (`'<rel>.name'`) SHALL produce Sequelize-compatible nested where clauses via the existing `buildSearchWhere`/`buildFilterWhere` helpers. No additional codegen logic is required — the helpers already translate dot-paths via `toSequelizeWhereKey`.

The list-component template SHALL NOT introduce any custom search-clause logic for FK columns — it relies entirely on the existing `getSearchableColumnIds(this.baseColumns)` + `buildSearchWhere(query, this.searchColumns)` flow.

#### Scenario: General search matches across FK columns

- **WHEN** the user types `'iam'` in the global search input
- **AND** the list has both a local `name` column (searchable) and a `boundedContext.name` FK column (searchable)
- **THEN** `getSearchableColumnIds(baseColumns)` returns `['name', 'boundedContext.name']`
- **AND** `buildSearchWhere('iam', [...])` produces a where clause with `{ [Op.or]: [{ name: { iLike: '%iam%' } }, { '$boundedContext.name$': { iLike: '%iam%' } }] }`
- **AND** the backend returns rows where either column matches

#### Scenario: Per-column filter on FK column

- **WHEN** the user adds a filter `boundedContext.name contains 'iam'` via the table-filters UI
- **THEN** `buildFilterWhere([{ column: 'boundedContext.name', value: 'iam', operator: 'contains' }])` produces `{ '$boundedContext.name$': { iLike: '%iam%' } }`
- **AND** the backend returns matching rows
