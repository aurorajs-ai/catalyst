## MODIFIED Requirements

### Requirement: Core select builder fallback for order and aggregation

The engine SHALL route to Drizzle's core select builder the queries RQB v2 cannot express: ordering the parent by a TO-ONE relation column, and any aggregation. The routing is transparent to the caller and produces the same DSL result shape. When re-attaching relations onto the flat core-fallback rows, the engine MUST resolve the primary key from the table metadata rather than assuming a column named `id` (closes F1 limitation (b): tables with a composite or non-`id` primary key no longer silently skip the relation on the core-fallback path).

An order list that contains a dot-path ending in a scoped to-many relation (per the `aurora-query-dsl`
requirement "Order supports dot-path relation columns") SHALL NOT be routed to the core select
builder. It SHALL stay on the RQB v2 path, and every clause of that list SHALL compile inside the RQB
v2 order callback: a plain column as that column, and a relation dot-path as a correlated scalar
subquery correlated to the parent row and filtered by the relation node's `where`. Every value of
that `where` SHALL reach the database as a bound parameter, never as interpolated SQL text. The
pagination count SHALL be unaffected by the order. The core select builder SHALL keep rejecting a
to-many join, so it never duplicates parent rows.

#### Scenario: Order-by-relation-column falls back to a join

- **WHEN** a query orders the parent by a to-one relation column that RQB v2 cannot express
- **THEN** the engine executes it via the core select builder with a join and returns the normal DSL result

#### Scenario: Relation re-attachment resolves the primary key from metadata

- **WHEN** the core-fallback path re-attaches relations onto flat rows for a table whose primary key is composite or not named `id`
- **THEN** the engine resolves the primary key from the table metadata and attaches the relation correctly, instead of silently skipping it

#### Scenario: Scoped to-many order stays on RQB

- **WHEN** a query orders by `countryI18n.name`, scoped by `relations.countryI18n.where`, followed by
  a plain `rowId` clause
- **THEN** the engine serves it through RQB v2 with both clauses in the order callback, the scope
  value is a bound parameter, and each parent row appears once

#### Scenario: To-many join still rejected on the core path

- **WHEN** a query aggregates or groups by a column of a to-many relation
- **THEN** the core select builder rejects it with a message naming the relation, as before this
  change
