# query-dsl Specification

## Purpose

The Aurora Query DSL is the ORM-neutral JSON wire contract that replaces the Sequelize-shaped `QueryStatement` as the query language `aurora-core-back` exposes to its consumers (GraphQL, frontend, CLI). It is isomorphic to Drizzle's Relational Query Builder v2 (RQB v2) and carries no ORM-specific keys: `where` is a nested filter tree where a relation key expresses a parent-filtering EXISTS predicate (never a child-shaping filter); `relations` is a separate recursive block that shapes loaded children without touching the parent set, resolving the ambiguity Sequelize's `include` used to conflate (include/where/required in one option bag); `order` accepts dot-path fields to relation columns, falling back transparently to the core select builder when RQB v2 cannot express parent ordering by a relation column; and a dedicated aggregation block (count/sum/max/min/avg/group) is always routed to the core select builder because RQB does not support aggregations. A default-deny whitelist validator walks the whole DSL tree before any translation, rejecting unknown operators or keys, and the DSL exposes no raw SQL escape hatch (no RAW, `literal`, `fn`, or `col`) — closing the injection surface the current `QueryStatement` contract opens via `attributes: { literal: ... }`. The operator vocabulary (`iLike`, `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `between`, `isNull`, `contains`, `overlap`, and logical `and`/`or`/`not`) is owned by Aurora, dropping MySQL-only fossils such as `IndexHints`.

## Requirements

### Requirement: Aurora Query DSL wire contract

The wire query contract SHALL be an ORM-neutral JSON DSL, replacing the Sequelize-shaped `QueryStatement`. It exposes four top-level blocks: `where` (nested filter tree), `relations` (per-relation recursive load shape), `order` (array of `{ field, dir }`), and an aggregation block. The DSL is isomorphic to Drizzle RQB v2 and carries no ORM-specific keys.

#### Scenario: A DSL query is expressed without ORM-specific keys

- **WHEN** a caller builds a query with `where`, `relations`, `order`, and pagination (`limit`/`offset`)
- **THEN** the query is a plain JSON object with only Aurora-owned keys and operator names, containing no Sequelize `include`/`attributes`/`literal`/`col`/`fn` keys

### Requirement: Relation key inside where is an EXISTS parent filter

A relation key placed inside `where` SHALL filter the parent rows by an EXISTS on that relation, not shape the loaded children. `where: { role: { name: { iLike: '%admin%' } } }` returns only parents that have a matching related row.

#### Scenario: Filtering parents by a nested relation field

- **WHEN** a query sets `where: { role: { name: { iLike: '%admin%' } } }`
- **THEN** only parent rows that have at least one related `role` whose `name` matches are returned

### Requirement: relations node shapes children without filtering parents

The `relations` block SHALL declare, per relation, a recursive query node `true | { where, order, limit, offset, relations }` that shapes the loaded children WITHOUT filtering the parent rows. This separates the three concerns Sequelize's `include` conflated (include, where, required).

#### Scenario: Shaping loaded children leaves the parent set intact

- **WHEN** a query sets `relations: { role: { where: { active: { eq: true } } } }`
- **THEN** all parent rows are returned, and each parent's loaded `role` children are restricted to the active ones (parents with no active role still appear, with an empty relation)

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

### Requirement: Aggregation block routes to the core select builder

The aggregation block SHALL support count/sum/max/min/avg/group, and MUST be routed to Drizzle's core select builder because RQB does not support aggregations. The DSL exposes aggregation as Aurora-owned keys, never as raw SQL.

#### Scenario: A grouped aggregation is served by the core builder

- **WHEN** a query requests `avg` of a column grouped by another field
- **THEN** the engine executes it through the core select builder and returns the aggregated rows, without any raw SQL string in the DSL

### Requirement: DSL whitelist validator is default-deny

The DSL SHALL be validated by a whitelist walker that is a security boundary, rejecting any unknown operator or key by default (default-deny). It walks the whole tree (`where`/`relations`/`order`/aggregation) validating operators and shape before translation.

#### Scenario: An unknown operator is rejected

- **WHEN** a query contains an operator or key not in the Aurora whitelist
- **THEN** the validator rejects the query before any translation or execution, and no query reaches the database

#### Scenario: A well-formed query passes validation

- **WHEN** a query uses only whitelisted operators and the declared block shapes
- **THEN** the validator accepts it and it proceeds to translation

### Requirement: No raw escape hatches in the wire

The DSL MUST NOT provide any raw SQL escape hatch (no RAW, no `literal`, no `fn`, no `col`). This closes the injection surface of the current contract (`attributes: { literal: ... }`).

#### Scenario: A raw literal is not expressible

- **WHEN** a caller attempts to pass a raw SQL literal or function expression
- **THEN** there is no DSL key that accepts it and the whitelist validator rejects the attempt

### Requirement: Operator vocabulary owned by Aurora

The DSL operator vocabulary SHALL be owned by Aurora with names close to today's (`iLike`, `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `between`, `isNull`, `contains`, `overlap`, and logical `and`/`or`/`not`). MySQL-only fossils such as `IndexHints` are removed.

#### Scenario: Aurora operators translate to RQB operators

- **WHEN** a query uses an Aurora operator such as `iLike`
- **THEN** the translation seam maps it to the equivalent RQB v2 operator (an identity-like rename), and no removed MySQL-only operator is accepted

### Requirement: A statement cannot combine a non-empty relations block with aggregation

The DSL validator SHALL reject a statement that carries a non-empty `relations` block together with an `aggregation` block, on every read and for every caller, tenant-scoped or not. An aggregated row has no row identity, so shaping relations onto it is meaningless, and the caller-chosen `as` alias would decide the id the relations are loaded from. The rule applies to the statement the validator sees, that is, after the query and the client `constraint` are merged. An empty `relations: {}` shapes nothing and SHALL be accepted. The rejection SHALL use the validator's existing error (`QueryDslError`) located at `$.relations`.

#### Scenario: Aggregation with a relations block is rejected

- **WHEN** a statement carries `aggregation: { fields: [{ fn: 'max', field: 'notes', as: 'id' }] }` and `relations: { account: true }`
- **THEN** the validator SHALL reject it at `$.relations`
- **AND** no query SHALL be executed

#### Scenario: Relations arriving from the constraint are rejected too

- **GIVEN** a query that carries `aggregation` and a client constraint that carries `relations`
- **WHEN** the two are merged and the merged statement is validated
- **THEN** the statement SHALL be rejected

#### Scenario: An empty relations block with aggregation is accepted

- **WHEN** a statement carries `aggregation` and `relations: {}`
- **THEN** the validator SHALL accept it

#### Scenario: Either block alone is accepted

- **WHEN** a statement carries only `relations`, or only `aggregation`
- **THEN** the validator SHALL accept it
