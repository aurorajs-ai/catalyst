## REMOVED Requirements

### Requirement: Core select builder fallback for order and aggregation

**Reason**: The two read engines it describes (core select builder for a to-one order and for aggregation, RQB v2 for everything else, including a scoped to-many order) are unified into one read path; its behaviour is restated, without the routing, by "One read path for order and aggregation".
**Migration**: None for callers: the wire contract and the result shape do not change. See "One read path for order and aggregation".

### Requirement: Offset reads load relations only for the returned page

**Reason**: The two-step read it limited to offset reads becomes the shape of every read with relations; restated by "Reads with relations run in two steps", which drops the "one query without offset" guarantee.
**Migration**: None for callers. A read with relations and offset 0 now sends two statements instead of one.

## ADDED Requirements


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
