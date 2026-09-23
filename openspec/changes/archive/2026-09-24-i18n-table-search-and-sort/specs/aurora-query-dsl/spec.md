## MODIFIED Requirements

### Requirement: Order supports dot-path relation columns

The `order` block SHALL accept dot-path fields to relation columns, e.g. `[{ field: 'role.name', dir: 'asc' }]`. When RQB v2 cannot express ordering the parent by a relation column, the engine routes the query to the core select builder with a join, transparently to the caller.

A top-level dot-path whose relation chain ends in a to-many relation SHALL also be accepted when it
has the shape "at most one to-one relation, then one to-many relation, then a column of that
relation" (e.g. `countryI18n.name`, `country.countryI18n.name`). The parent SHALL be ordered by the
column of the ONE child row selected by the `where` of the same relation node in the statement's
`relations` block (`relations: { countryI18n: { where: … } }`, or the nested node for the longer
path). Such an order SHALL NOT duplicate parent rows. When that relation node is absent or carries no
`where`, the request SHALL fail with an error that names the order field. When the `where` selects
more than one child row for a parent, the request SHALL fail rather than pick one. Any other shape
that crosses a to-many relation SHALL be rejected. The wire shape of `order` does not change.

#### Scenario: Ordering the parent by a relation column

- **WHEN** a query sets `order: [{ field: 'role.name', dir: 'asc' }]`
- **THEN** the parent rows come back ordered by the related `role.name`, and the caller receives the same DSL result shape regardless of whether RQB or the core builder served it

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
