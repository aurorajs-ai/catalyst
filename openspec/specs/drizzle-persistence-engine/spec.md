# drizzle-persistence-engine Specification

## Purpose

The Drizzle persistence engine is the set of repository adapters living under `src/infrastructure/persistence/drizzle/` that implement the existing `IRepository<Aggregate>` port — covering paginate/find/findById/get/count/max/min/sum/create/insert/updateById/update/updateAndIncrement/upsert/deleteById/delete — as a new adapter behind the same port Sequelize implements, without changing the port signature (HR-PORTS-001 COMPLY). All Aurora Query DSL to Drizzle RQB v2 translation is concentrated in a single class implementing the `ICriteria` port (the successor of `SequelizeCriteria`), so the whole engine has exactly one seam that understands RQB v2 internals, absorbing any GA adjustment of the release-candidate driver in one place; `mergeQueryConstraintStatement` combines a `queryStatement` and a `constraint` with the same logical-AND semantics the Sequelize criteria provides. Because Drizzle does not return instances implicitly, every write path uses `.returning()` to recover the affected row, feeding both the auditing path and the `IRepository` result contract. `paginate()` preserves the `distinct` counting semantics of Sequelize's `findAndCountAll` so joined relations never inflate the total. Queries RQB v2 cannot express — ordering the parent by a relation column, and any aggregation — are routed transparently to Drizzle's core select builder, returning the same DSL result shape regardless of which builder served the query. Postgres unique-constraint violations (`23505`) are mapped to `ConflictException` with the same translation payload the Sequelize repositories emit today, preserving the Aurora GraphQL error pipeline. The engine is added alongside the Sequelize engine, both exported from the same persistence barrel; no consumer is switched to it in this phase, and the Sequelize implementation stays untouched.

## Requirements

### Requirement: Drizzle repositories implement IRepository behind the port

The Drizzle engine SHALL provide a base repository and a catalyst repository that implement the existing `IRepository<Aggregate>` port, covering every method (paginate/find/findById/get/count/max/min/sum/create/insert/updateById/update/updateAndIncrement/upsert/deleteById/delete). The port signature does not change; the Drizzle classes are new adapters behind it (HR-PORTS-001 COMPLY).

#### Scenario: A Drizzle repository satisfies the IRepository contract

- **WHEN** a Drizzle-backed repository is used through the `IRepository` port
- **THEN** every port method resolves with the same result contract the Sequelize implementation provides for the same operation

#### Scenario: The catalyst repository stamps timestamps explicitly

- **WHEN** the Drizzle catalyst repository creates or updates a row on a model with `timestamps: false`
- **THEN** it hand-stamps `createdAt`/`updatedAt` in the write, preserving the behavior of the Sequelize catalyst repository

### Requirement: Single DSL to RQB v2 translation seam

The engine SHALL concentrate all DSL to RQB v2 translation in one class implementing the `ICriteria` port (`implements` + `mergeQueryConstraintStatement`), the successor of `SequelizeCriteria`. All RQB v2 knowledge lives in this seam so GA adjustments of the release candidate are absorbed in one place. The seam MUST normalize DSL date-filter values by `cQMetadata.timezone` before compiling the `where`, matching the Sequelize incumbent (closes F1 limitation (f): `DrizzleCriteria.implements()` no longer ignores `cQMetadata`).

#### Scenario: Translation is confined to the criteria seam

- **WHEN** a DSL query is translated for execution
- **THEN** the mapping from Aurora operators/blocks to RQB v2 happens only inside the criteria class, and no other engine file references RQB operator internals

#### Scenario: Query and constraint are merged

- **WHEN** both a `queryStatement` and a `constraint` are supplied
- **THEN** `mergeQueryConstraintStatement` combines them so both filter sets apply together (logical AND at the top level), matching the Sequelize criteria merge semantics

#### Scenario: Date filters are normalized by cQMetadata timezone

- **WHEN** a DSL query carries a date filter and `cQMetadata.timezone` is present
- **THEN** the criteria seam normalizes the timestamp filter values by that timezone before compiling the `where`, producing the same result as the Sequelize incumbent

### Requirement: Explicit returning on all write paths

Every Drizzle write path SHALL use `.returning()` to recover the affected row, because Drizzle does not return instances implicitly like Sequelize. This applies to create/insert/updateById/update/updateAndIncrement/upsert/deleteById/delete.

#### Scenario: A create returns the persisted row

- **WHEN** the repository creates a row
- **THEN** the write uses `.returning()` and the persisted row is available to the auditing path and to the port's result contract

### Requirement: paginate preserves distinct count semantics

The `paginate()` method SHALL return a `Pagination<Aggregate>` whose total is computed preserving the `distinct` semantics of Sequelize's `findAndCountAll`, so joins do not inflate the total. The count uses `db.$count` or the core select builder.

#### Scenario: Pagination total is not inflated by joined relations

- **WHEN** `paginate()` runs a query that loads a to-many relation
- **THEN** the returned `total` counts distinct parent rows, not the joined row product

### Requirement: Unique-constraint error maps to ConflictException

The engine SHALL map a Postgres unique-violation to a `ConflictException` with the same translation payload the Sequelize repositories emit today, by inspecting `DrizzleQueryError.cause` for PostgresError code `23505`.

#### Scenario: A duplicate key surfaces as a conflict

- **WHEN** a write violates a unique constraint (Postgres `23505`)
- **THEN** the engine throws a `ConflictException` carrying the translation payload, preserving the Aurora GraphQL error pipeline

### Requirement: Drizzle engine coexists with Sequelize in F1

The Drizzle engine SHALL be added alongside the Sequelize engine under `src/infrastructure/persistence/drizzle/`, both behind the same abstract ports, and MUST NOT switch any consumer in F1. The Sequelize implementation stays untouched.

#### Scenario: Both engines are exported and neither consumer is switched

- **WHEN** F1 lands
- **THEN** both `drizzle/` and `sequelize/` are exported from the persistence barrel, the Sequelize code is unchanged, and no consumer's `ICriteria` binding is switched to Drizzle

### Requirement: One read path for order and aggregation

The engine SHALL select the parent rows of every multi-row and single-row read (`paginate`, `get`, `find`, `findById`, and the pre-reads of the write methods) with Drizzle's core select builder, whatever the `order` contains. The result SHALL have the same DSL shape for every query. When re-attaching relations onto the parent rows, the engine MUST resolve the primary key from the table metadata rather than assuming a column named `id` (closes F1 limitation (b)).

Every `order` dot-path SHALL be classified by one rule, the same for every read:

- a path with one to-one relation hop and a column SHALL order through a join to that relation;
- a path whose relation chain ends in a scoped to-many relation (per the `aurora-query-dsl` requirement "Order supports dot-path relation columns") SHALL order by a correlated scalar subquery correlated to the parent row and filtered by the relation node's `where`. Every value of that `where` SHALL reach the database as a bound parameter, never as interpolated SQL text. If the `where` selects more than one row for a parent, the database SHALL fail the read; the engine SHALL NOT pick one row;
- an unknown relation, an unknown column, a to-one chain of more than one hop, or a many-to-many (pivot) relation SHALL be rejected before any SQL is sent, with an error that names the order field.

The classification SHALL NOT depend on the other clauses of the same `order` list. The pagination count SHALL be unaffected by the order. A to-many relation SHALL never be joined, so a parent row is never duplicated; an aggregation or `groupBy` over a to-many relation column SHALL keep being rejected with a message naming the relation.

Aggregation (the `aggregation` block, and `max`/`min`/`sum`) SHALL keep its current behavior: same SQL shape, same numeric coercion of aggregate values, same rejection of `aggregation` combined with `relations`.

#### Scenario: Order by a to-one relation column uses a join

- **WHEN** a query orders the parent by `country.name`, a to-one relation column
- **THEN** the engine joins the relation once, returns each parent row once in that order, and returns the normal DSL result

#### Scenario: Scoped to-many order compiles as a subquery on the same path

- **WHEN** a query orders by `countryI18n.name`, scoped by `relations.countryI18n.where`, followed by a plain `rowId` clause
- **THEN** the engine serves it with the same read path as any other query, orders by the scoped child column and then by `rowId`, the scope value is a bound parameter, and each parent row appears once

#### Scenario: To-one and scoped to-many clauses in one list

- **WHEN** an `order` list carries `country.name` and `country.countryI18n.name` with its scoping `where`
- **THEN** both clauses apply in list order, and each parent row appears once

#### Scenario: A two-hop to-one order is rejected on its own

- **WHEN** an `order` list carries only a to-one dot-path with two relation hops, and no to-many clause
- **THEN** the read fails before any SQL is sent, with an error that names that order field

#### Scenario: An unknown relation in an order is rejected on its own

- **WHEN** an `order` list carries only `unknownRelation.name`
- **THEN** the read fails before any SQL is sent, with an error that names that order field, and never orders by a root column instead

#### Scenario: Relation re-attachment resolves the primary key from metadata

- **WHEN** the engine attaches relations onto parent rows of a table whose primary key is composite or not named `id`
- **THEN** it resolves the primary key from the table metadata and attaches the relations correctly, instead of silently skipping them

#### Scenario: To-many join still rejected for aggregation

- **WHEN** a query aggregates or groups by a column of a to-many relation
- **THEN** the read fails with a message naming the relation, as before this change

#### Scenario: Grouped aggregation keeps its result

- **WHEN** a query carries an `aggregation` block with `groupBy` and a `sum` over a numeric column
- **THEN** it returns one row per group with the aggregate value coerced to a number and the group column unchanged, as before this change

#### Scenario: max/min/sum keep their result

- **WHEN** `max`, `min` or `sum` runs over a column with a `where` filter
- **THEN** it returns the same value as before this change, and `null` over an empty result set

### Requirement: Reads with relations run in two steps

Every read that requests at least one relation SHALL run in two steps: first it SHALL select the parent rows with the filter, order, `limit` and `offset`; then it SHALL load the requested relations for those parent rows only. The result SHALL keep the order of the first step and SHALL have the same shape as before this change: every parent column, and every requested relation under its relation name, with the relation node's own `where`, `order`, `limit`, `offset` and nested relations applied. A read that requests no relation, or whose first step returns no row, SHALL run one statement.

The second step SHALL send a fixed number of bind parameters for the parent keys, independent of how many parent rows the first step returned, so a read without `limit` never exceeds the bind-parameter limit of the Postgres protocol (65 535).

#### Scenario: Deep page resolves relations for the page rows only

- **WHEN** a paginated read with `offset` 60 511, `limit` 10 and two relations runs over 60 521 parent rows
- **THEN** the engine resolves the relations for the 10 returned parent rows only, and returns those 10 rows in the requested order with both relations attached

#### Scenario: First page runs the same two steps

- **WHEN** a read requests relations with no `offset`, or an `offset` of zero
- **THEN** the engine selects the parent rows first and loads the relations for those rows in a second statement

#### Scenario: Page order is preserved across the two steps

- **WHEN** a read with relations orders the parent rows by a column in descending order
- **THEN** the returned rows keep that descending order, each with its own relations

#### Scenario: A read without relations keeps one statement

- **WHEN** a read requests no relation
- **THEN** the engine runs one statement

#### Scenario: A single-row read with relations

- **WHEN** `find` or `findById` requests a relation
- **THEN** the engine selects at most one parent row and loads its relations in a second statement, returning the same shape as a multi-row read

#### Scenario: Relations for more parent rows than the bind-parameter limit

- **WHEN** a read without `limit` requests a relation and its first step returns 70 000 parent rows of a single-column primary key table
- **THEN** the second step sends one bind parameter for the parent keys, and every row comes back with its relation attached

#### Scenario: Composite primary key keys are bound as arrays

- **WHEN** a read requests a relation on a table whose primary key has two columns
- **THEN** the second step sends one bind parameter per key column, whatever the number of parent rows

#### Scenario: A parent row removed between the two steps

- **WHEN** a parent row returned by the first step no longer exists when the relations are loaded, and the caller did not pass a transaction
- **THEN** the engine returns that row with its parent columns and without the relation properties
