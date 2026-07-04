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

The `order` block SHALL accept dot-path fields to relation columns, e.g. `[{ field: 'role.name', dir: 'asc' }]`. When RQB v2 cannot express ordering the parent by a relation column, the engine routes the query to the core select builder with a join, transparently to the caller.

#### Scenario: Ordering the parent by a relation column

- **WHEN** a query sets `order: [{ field: 'role.name', dir: 'asc' }]`
- **THEN** the parent rows come back ordered by the related `role.name`, and the caller receives the same DSL result shape regardless of whether RQB or the core builder served it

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
