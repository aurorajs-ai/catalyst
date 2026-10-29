## MODIFIED Requirements

### Requirement: Order supports dot-path relation columns

The `order` block SHALL accept dot-path fields to relation columns, e.g. `[{ field: 'role.name', dir: 'asc' }]`. The engine orders the parent by the related column transparently to the caller, with the same result shape as any other query. A dot-path through to-one relations SHALL accept exactly one relation hop before the column.

A top-level dot-path whose relation chain ends in a to-many relation SHALL also be accepted when it
has the shape "at most one to-one relation, then one to-many relation, then a column of that
relation" (e.g. `countryI18n.name`, `country.countryI18n.name`). The parent SHALL be ordered by the
column of the ONE child row selected by the `where` of the same relation node in the statement's
`relations` block (`relations: { countryI18n: { where: … } }`, or the nested node for the longer
path). Such an order SHALL NOT duplicate parent rows. When that relation node is absent or carries no
`where`, the request SHALL fail with an error that names the order field. When the `where` selects
more than one child row for a parent, the request SHALL fail rather than pick one. Any other shape
that crosses a to-many relation SHALL be rejected. The wire shape of `order` does not change.

Every rejection of an order dot-path (unknown relation, unknown column, more than one to-one hop,
unsupported to-many shape, many-to-many relation) SHALL happen before any SQL is sent, SHALL name the
order field, and SHALL NOT depend on the other clauses of the same `order` list.

#### Scenario: Ordering the parent by a relation column

- **WHEN** a query sets `order: [{ field: 'role.name', dir: 'asc' }]`
- **THEN** the parent rows come back ordered by the related `role.name`, with the same DSL result shape as a query without a relation order

#### Scenario: Ordering by a to-many column scoped to one child row

- **WHEN** a query on countries sets `relations: { countryI18n: { where: { langId: { eq: '<en id>' } } } }`
  and `order: [{ field: 'countryI18n.name', dir: 'asc' }]`
- **THEN** the countries come back ordered by their `en` name, each country once

#### Scenario: Ordering through a to-one hop into a scoped to-many column

- **WHEN** a query on administrative areas sets
  `relations: { country: { relations: { countryI18n: { where: { langId: { eq: '<en id>' } } } } } }`
  and `order: [{ field: 'country.countryI18n.name', dir: 'asc' }]`
- **THEN** the areas come back ordered by their country's `en` name, each area once

#### Scenario: Unscoped to-many order is rejected

- **WHEN** a query orders by `countryI18n.name` and its `relations` block has no `countryI18n` node,
  or the node is `true`
- **THEN** the request fails with an error that names `countryI18n.name`

#### Scenario: Unsupported to-many shape is rejected

- **WHEN** a query orders by a dot-path with two to-many relations, or with a to-one relation after
  the to-many one
- **THEN** the request fails with an error that names the order field

#### Scenario: A to-one clause beside a scoped to-many clause accepts one hop

- **WHEN** an `order` list carries a scoped to-many clause and another clause whose dot-path crosses
  more than one to-one relation (for example a to-one cycle `accessToken.refreshToken.accessToken…`)
- **THEN** the request fails, before any SQL is built, with an error that names that order field,
  so no column beyond the first to-one hop can drive the row order

#### Scenario: A to-one dot-path accepts one hop in every order list

- **WHEN** an `order` list carries no to-many clause and a dot-path that crosses more than one
  to-one relation
- **THEN** the request fails, before any SQL is built, with an error that names that order field,
  so no column beyond the first to-one hop can drive the row order

#### Scenario: An unknown relation in an order dot-path is rejected

- **WHEN** a query orders by a dot-path whose first segment is not a relation of the queried
  aggregate, with or without other clauses in the same list
- **THEN** the request fails with an error that names the order field, and the rows are never
  ordered by a root column instead

#### Scenario: A many-to-many relation in an order dot-path is rejected

- **WHEN** a query orders by a dot-path that crosses a many-to-many (`through`/pivot) relation
- **THEN** the request fails with an error that names the order field
