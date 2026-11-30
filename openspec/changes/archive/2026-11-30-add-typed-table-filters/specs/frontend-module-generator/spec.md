## RENAMED Requirements

- FROM: `### Requirement: A relation column over a non-text target is emitted neither searchable nor filterable`
- TO: `### Requirement: A foreign-key relation column is always filterable and searchable only over a text target`

## MODIFIED Requirements

### Requirement: A foreign-key relation column is always filterable and searchable only over a text target

A relation column SHALL be emitted with `searchable` only when the target aggregate's `displayField` resolves to a text-shaped column — `varchar`, `text`, `char`, `enum` (the Drizzle mapping emits a Postgres `varchar` for it, so `iLike` works exactly as on any other varchar), or a masked-on-read text clone (`secret`, `password`). A foreign-key relation column (many-to-one, or BelongsTo one-to-one, a one-to-one with a `field`) is always emitted `filterable` with the `relation` filter type, whatever its display field is, because it filters by its foreign key and not by the display text. A HasOne (one-to-one without a `field`) or many-to-many column is emitted `filterable` only under the same text-shaped condition. The search box always builds an `iLike` predicate, and Postgres has no `iLike` operator against a non-text column: issuing the paginate query the search box builds for `access-token.columns.ts`'s `refreshToken.id` column — `where: { refreshToken: { id: { iLike: '%a%' } } }` — raises `operator does not exist: uuid ~~* unknown` (Postgres `42883`) against the real database. That column's target `displayField` is a `uuid` because `mask-oauth-token-columns` moved `refresh-token`'s `front.displayField` off its now-masked `token`, which is the common way a relation ends up labelled by an `id`.

The three relation branches — FK owner, HasOne navigation, and many-to-many — apply the `searchable` rule. Nothing else about the column changes: it SHALL still be emitted, labelled, `exportable`, and `sortable` wherever it is today. The target's declared type is already resolved per relation by the template's display-field lookup, so no new schema vocabulary is required and `aurora-2.0.json` is untouched. The embedded-i18n branch is out of scope: its search column is a derived text column by construction.

#### Scenario: A relation labelled by a uuid drops both flags

- **GIVEN** an aggregate with a HasOne or many-to-many relation whose target `displayField` resolves to a `uuid` column
- **WHEN** the frontend module codegen runs
- **THEN** that relation's column in `<module>.columns.ts` declares neither `searchable` nor `filterable`
- **AND** it is still emitted, labelled and `exportable`

#### Scenario: A relation labelled by a varchar keeps both flags

- **GIVEN** an aggregate with a relation whose target `displayField` resolves to a `varchar` column
- **WHEN** the frontend module codegen runs
- **THEN** that relation's column declares `searchable: true` and `filterable: true`, and a foreign-key relation also declares the `relation` filter type

#### Scenario: The rule applies to every relation branch

- **GIVEN** an aggregate declaring a many-to-one, a BelongsTo one-to-one, a HasOne and a many-to-many relation, each labelled by a non-text column
- **WHEN** the frontend module codegen runs
- **THEN** the many-to-one and BelongsTo one-to-one columns declare `filterable: true` with the `relation` filter type and no `searchable`
- **AND** the HasOne and many-to-many columns declare neither `searchable` nor `filterable`

#### Scenario: A foreign-key relation over a non-text target is filterable but not searchable

- **GIVEN** a many-to-one relation whose target `displayField` resolves to a `uuid` column
- **WHEN** the frontend module codegen runs
- **THEN** its column declares `filterable: true` with the `relation` filter type and no `searchable`, and is still emitted, labelled, `sortable` and `exportable`

### Requirement: Search and filter on FK columns work via dot-path translation

The `searchable: true` flag on FK columns combined with the dot-path id (`'<rel>.name'`) SHALL produce nested where clauses via the existing `buildSearchWhere` helper. The filter on a foreign-key column is different: its filter type is `relation` and it filters by the FK field (`<rel>Id`) with `in` or `notIn` over the picked uuids, not by the display text of the dot-path. No additional codegen logic is required for the search.

The list-component template SHALL NOT introduce any custom search-clause logic for FK columns — it relies entirely on the existing `getSearchableColumnIds(this.baseColumns)` + `buildSearchWhere(query, this.searchColumns)` flow.

#### Scenario: General search matches across FK columns

- **WHEN** the user types `'iam'` in the global search input
- **AND** the list has both a local `name` column (searchable) and a `boundedContext.name` FK column (searchable)
- **THEN** `getSearchableColumnIds(baseColumns)` returns `['name', 'boundedContext.name']`
- **AND** `buildSearchWhere('iam', [...])` produces a where clause with an `or` of `{ name: { iLike: '%iam%' } }` and `{ boundedContext: { name: { iLike: '%iam%' } } }`
- **AND** the backend returns rows where either column matches

#### Scenario: Per-column filter on FK column

- **WHEN** the user filters the `boundedContext.name` column by picking one bounded context in the relation filter
- **THEN** the compiled where is `{ boundedContextId: { in: ['<id>'] } }`, with no condition on `boundedContext.name`
- **AND** the backend returns matching rows

## ADDED Requirements

### Requirement: The columns template emits the filter type of each filterable column

For every filterable column, `<mod>.columns.ts` SHALL declare its filter type as plain data, derived from the YAML `type` (the types are listed in `data-table-filters`). Columns of type json, jsonb, blob, password, secret, encrypted, timestamp, id, and arrays whose element type is neither enum nor varchar SHALL NOT be filterable. `columns.ts` MUST NOT import any other module to do this.

#### Scenario: Type per YAML type

- **GIVEN** an aggregate with an `int`, a `decimal`, a `date`, a `dateTime`, a `boolean`, an `enum` and a `varchar` property
- **WHEN** the frontend module codegen runs
- **THEN** their columns declare the filter types `number`, `number`, `date`, `dateTime`, `boolean`, `enum` and `text`

#### Scenario: Text-shaped types and relations with a text display field

- **GIVEN** `char` and `text` properties, an embedded-i18n property, and a many-to-many or HasOne relation with a text display field
- **WHEN** the codegen runs
- **THEN** each of their columns declares the `text` filter type

#### Scenario: Non-filterable types

- **GIVEN** an aggregate with a `jsonb`, a `password` and an array-of-`id` property
- **WHEN** the codegen runs
- **THEN** none of their columns is filterable

#### Scenario: Enum options are emitted

- **GIVEN** an `enum` property and an `array` property whose `arrayOptions.type` is `enum`
- **WHEN** the codegen runs
- **THEN** each column declares the options of its enum, so the filter can offer them without a request

#### Scenario: Array element type picks the filter

- **GIVEN** an `array` property with `arrayOptions.type: varchar` and another with `arrayOptions.type: enum`
- **WHEN** the codegen runs
- **THEN** the first declares the array-of-varchar filter type and the second the array-of-enum type

#### Scenario: A foreign-key column carries its FK field

- **GIVEN** a many-to-one property `legalEntityId` (a BelongsTo one-to-one with a `field` behaves the same)
- **WHEN** the codegen runs
- **THEN** the `legalEntity.name` column declares the `relation` filter type and the FK field name `legalEntityId`, and `columns.ts` imports nothing from the target module

### Requirement: The list component creates one data source per relation filter and mounts the side-panel builder

The `<mod>-list.component.ts` template SHALL, for each column with the `relation` filter type, create one asynchronous search data source over the target aggregate (through `useRelationFilterSource`, one per foreign-key relation) and pass the sources to the filter builder, which it mounts as a side panel. A module with no relation filter creates no data source.

#### Scenario: One data source per foreign-key relation

- **GIVEN** an aggregate with one many-to-one and one BelongsTo one-to-one relation
- **WHEN** the codegen runs
- **THEN** the emitted list component creates two data sources, one over each target, and passes both to the filter builder

#### Scenario: No relation, no data source

- **GIVEN** an aggregate with no foreign-key relation
- **WHEN** the codegen runs
- **THEN** the emitted list component creates no relation data source

#### Scenario: Builder opens in a side panel

- **WHEN** the codegen emits the list toolbar
- **THEN** the filter control opens the builder in a side panel and not in a popover

### Requirement: The resolvers template compiles the filter tree

The `<mod>.resolvers.ts` template SHALL build the `where` of the first page from the filter tree parsed from the URL or restored from the stored copy, with the same compiler the list uses. When the tree holds a relation leaf, whose ids cannot be checked without the relation sources of the list component, the resolver SHALL NOT fetch the first page and SHALL leave that fetch to the list component.

#### Scenario: Resolver compiles a typed tree

- **WHEN** the route is opened with a filter tree that holds a date range and an enum `in` leaf
- **THEN** the list resolver fetches the first page with the where compiled from that tree

#### Scenario: Resolver does not fetch while a relation leaf is pending

- **WHEN** the route is opened with a filter that holds a relation leaf
- **THEN** the resolver issues no fetch for the first page, and the list component resolves the ids with its relation sources and then runs the one first fetch, filtered if every id exists or unfiltered with a notice if the whole filter is discarded
