## MODIFIED Requirements

### Requirement: One-to-one relations projected as GraphQL subfield blocks

The codegen SHALL emit a subfield block (`<navAlias> { id rowId <scalar1> <scalar2> ... }`) inside the aggregate fragment (`fragment <AggregateName>Fields on <AggregateName>`) of `<module>.graphql.ts` for every property whose `relationship.type` is `one-to-one`, identical in shape to the existing many-to-one block. The block MUST include `id` plus every non-timestamp non-relationship scalar of the related aggregate, in declaration order. (Prior to this change the block lived inside an `export const fields` string; the selection is byte-equivalent — only its container changed from the string to the real GraphQL fragment.)

The HasOne navigation variant (`type: relationship` + one-to-one + NO `relationship.field`) emits ONLY the navigation block. No FK scalar is emitted for the property name.

The BelongsTo variant (`type: id` + one-to-one + WITH `relationship.field`) emits the FK scalar (under the property name) AND the navigation block (under `relationship.field`), exactly as many-to-one does today.

Properties carrying a `widget` (e.g., `SELECT`, `SEARCH_SELECT`) are routed through the existing widget-typed relational path and are NOT covered by this requirement.

#### Scenario: HasOne navigation projects subfield block, no scalar leaf

- **GIVEN** an aggregate `OAuthAccessToken` declares property `refreshToken` with `type: relationship`, `relationship.type: one-to-one`, `relationship.aggregateName: OAuthRefreshToken`, NO `relationship.field`, and NO `widget`
- **AND** `OAuthRefreshToken` exposes scalars `id`, `rowId`, `token`, `isRevoked`, `expiresAt` (plus timestamps)
- **WHEN** the frontend module codegen runs for `OAuthAccessToken`
- **THEN** the generated `<module>.graphql.ts` fragment `OAuthAccessTokenFields` contains a block `refreshToken { id rowId token isRevoked expiresAt }`
- **AND** the fragment does NOT contain a bare `refreshToken` scalar leaf
- **AND** the resulting GraphQL document parses and validates against the backend schema (no `ScalarLeafsRule` violation when the fragment is spread into `findByIdQuery` or `updateByIdMutation`)

#### Scenario: BelongsTo one-to-one projects FK scalar plus subfield block

- **GIVEN** an aggregate `OAuthRefreshToken` declares property `accessTokenId` with `type: id`, `relationship.type: one-to-one`, `relationship.aggregateName: OAuthAccessToken`, `relationship.field: accessToken`, and NO `widget`
- **WHEN** the frontend module codegen runs for `OAuthRefreshToken`
- **THEN** the generated `<module>.graphql.ts` fragment `OAuthRefreshTokenFields` contains both `accessTokenId` (FK scalar) AND `accessToken { id rowId ... }` (navigation block)
- **AND** the navigation block follows the same subfield-selection rule as many-to-one

### Requirement: Async search refetch flow — form emits output, shell handles refetch

For async search-select variants (`async-search-select`, `async-multiple-search-select`), the form-component SHALL NOT generate an `onSearch<RelPascal>` private method. Instead, it SHALL emit an `output<string>()` named `<relSingular>Search`. The corresponding partial SHALL wire the wrapper's `(searchChange)` to `<relSingular>Search.emit($event)`.

The shell-component (detail or list, whichever hosts the form) SHALL generate a handler `async on<RelPascal>Search(query: string)` for each async relation, which:

1. Builds a `where` clause using `buildSearchWhere(query, this.<relSingular>SearchColumns)`.
2. Calls `queryPaginate<TargetAggregate>(LIST_CONFIG.queryPagination, LIST_CONFIG.paginationKey, { query: { where, offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } })` — the fetcher no longer takes a `fields` argument, but (unlike `queryFind`/`queryGet`/`queryFindById`) it still takes an explicit caller-supplied `<TargetAggregate>` generic for the row type: `paginationQuery`'s `rows` field is an untyped JSON scalar with no subselection, so there is nothing in the `TypedDocumentNode` to infer the row type from.
3. Updates the `<relSingular>Options` signal with the resulting rows.

The shell SHALL pre-compute `<relSingular>SearchColumns = getSearchableColumnIds(get<TargetPascal>StandaloneColumns({ translator: this.transloco }))` once at construction.

The frame partials (`view-frame.eta`, `view-frame-tabbed.eta`, `dialog-frame.eta`) SHALL forward `(<relSingular>Search)="on<RelPascal>Search($event)"` for each async relation.

Sync search-select variants do NOT need this flow — Spartan's built-in client-side filter handles the type-to-filter UX over the preloaded `<relSingular>Options`.

#### Scenario: Async search triggers a server-side refetch

- **WHEN** the user types into a `<au-async-search-select>` field
- **AND** the wrapper debounces and emits `(searchChange)` after 300ms
- **THEN** the form re-emits via its `<relSingular>Search` output to the shell
- **AND** the shell's `on<RelPascal>Search(query)` handler runs `queryPaginate` with the search where-clause (no `fields` argument)
- **AND** the shell's `<relSingular>Options` signal is updated with the new rows
- **AND** the form's `<au-async-search-select>` re-renders with the filtered options

#### Scenario: Sync search-select does not need a refetch flow

- **WHEN** the user types into a `<au-search-select>` field
- **THEN** Spartan's default combobox filter runs client-side over the preloaded `<relSingular>Options`
- **AND** no output is emitted from the form
- **AND** no handler is generated in the shell
