## MODIFIED Requirements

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

### Requirement: Core select builder fallback for order and aggregation

The engine SHALL route to Drizzle's core select builder the queries RQB v2 cannot express: ordering the parent by a relation column, and any aggregation. The routing is transparent to the caller and produces the same DSL result shape. When re-attaching relations onto the flat core-fallback rows, the engine MUST resolve the primary key from the table metadata rather than assuming a column named `id` (closes F1 limitation (b): tables with a composite or non-`id` primary key no longer silently skip the relation on the core-fallback path).

#### Scenario: Order-by-relation-column falls back to a join

- **WHEN** a query orders the parent by a relation column that RQB v2 cannot express
- **THEN** the engine executes it via the core select builder with a join and returns the normal DSL result

#### Scenario: Relation re-attachment resolves the primary key from metadata

- **WHEN** the core-fallback path re-attaches relations onto flat rows for a table whose primary key is composite or not named `id`
- **THEN** the engine resolves the primary key from the table metadata and attaches the relation correctly, instead of silently skipping it
