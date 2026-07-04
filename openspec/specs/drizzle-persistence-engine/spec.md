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

### Requirement: Core select builder fallback for order and aggregation

The engine SHALL route to Drizzle's core select builder the queries RQB v2 cannot express: ordering the parent by a relation column, and any aggregation. The routing is transparent to the caller and produces the same DSL result shape. When re-attaching relations onto the flat core-fallback rows, the engine MUST resolve the primary key from the table metadata rather than assuming a column named `id` (closes F1 limitation (b): tables with a composite or non-`id` primary key no longer silently skip the relation on the core-fallback path).

#### Scenario: Order-by-relation-column falls back to a join

- **WHEN** a query orders the parent by a relation column that RQB v2 cannot express
- **THEN** the engine executes it via the core select builder with a join and returns the normal DSL result

#### Scenario: Relation re-attachment resolves the primary key from metadata

- **WHEN** the core-fallback path re-attaches relations onto flat rows for a table whose primary key is composite or not named `id`
- **THEN** the engine resolves the primary key from the table metadata and attaches the relation correctly, instead of silently skipping it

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
