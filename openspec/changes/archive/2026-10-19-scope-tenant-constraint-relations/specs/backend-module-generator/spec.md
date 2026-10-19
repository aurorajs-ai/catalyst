## ADDED Requirements

### Requirement: The generated field schema describes auto-increment properties as read-only scalars

Every generated `*.field-schema.ts` SHALL contain one scalar entry per auto-increment property of the
aggregate (for example `rowId`), with its declared type and `readOnly: true`, so the field schema lists
every queryable column of the aggregate. Adding the entry SHALL NOT change what any read returns or
what any write accepts for that property: it is never client-writable, and it reads as it did before.

#### Scenario: rowId appears as a read-only scalar

- **GIVEN** an aggregate declaring `rowId` with `type: bigint` and `autoIncrement: true`
- **WHEN** its module is generated
- **THEN** its field schema SHALL contain a `rowId` entry of type `bigint` with `readOnly: true`

#### Scenario: A tenant-scoped read can sort by rowId

- **GIVEN** a `hasTenant: true` aggregate generated with that entry
- **WHEN** a caller sends `order: [{ field: 'rowId', dir: 'desc' }]`
- **THEN** the request SHALL be processed, not rejected as an unknown key

#### Scenario: Reads and writes are unchanged for rowId

- **WHEN** a record is read, created or updated through the generated endpoints after the entry is added
- **THEN** the `rowId` value returned SHALL equal the one returned before the change, and no write
  payload SHALL be able to set it

### Requirement: A relationship can be declared traversable in a tenant-scoped read

The module YAML SHALL accept an optional boolean `traversableInTenantScope` inside a property's
`relationship` block. `true` declares that a tenant-scoped read of this aggregate may cross that relation
one hop; absent or `false` declares nothing. The key SHALL be part of `aurora-2.0.json` in the
`aurora-json-schema` repository as a backward-compatible addition to `relationshipDefinition`, with a
`description` stating the one-hop semantics and that the target is not tenant-scoped by it, a positive
fixture using it, and a negative fixture with a non-boolean value. The generator SHALL NOT infer the
declaration from any other key, from the target having a tenant column, or from another module's flags.

#### Scenario: The grammar accepts the key

- **WHEN** a YAML declares `relationship.traversableInTenantScope: true` on a many-to-one property
- **THEN** it SHALL validate against `aurora-2.0.json`

#### Scenario: The grammar rejects a non-boolean value

- **WHEN** a YAML declares `relationship.traversableInTenantScope: 'yes'`
- **THEN** it SHALL NOT validate against `aurora-2.0.json`

#### Scenario: Nothing is traversable unless declared

- **GIVEN** a `hasTenant: true` aggregate whose relationships carry no `traversableInTenantScope`
- **WHEN** its read endpoints are generated
- **THEN** every emitted tenant read decorator SHALL declare no traversable relation

### Requirement: The tenant read decorator is emitted with the field schema, the declared relations and every statement position

Wherever the generator emits `@TenantConstraint` — the standard read and write endpoints of the `@api`
layer, the aggregation endpoints, and the `additionalApis` controllers and resolvers of a `hasTenant: true`
module — the emitted decorator SHALL carry, besides the arguments it carries today:

- the aggregate's own field schema, imported through the module's domain barrel (HR-BARRELS-004);
- the names of the relations declared `traversableInTenantScope: true`, spelled exactly as the
  aggregate's field schema names them, or an empty list when none is declared;
- the positional index of the caller's query statement in the signature it just generated, or an explicit
  "none" when that signature has no query argument;
- for `sum`, `max` and `min`, the positional index of the aggregated field argument.

All positions SHALL come from the generator's own knowledge of the signature it emitted, never from a
runtime inspection of the arguments.

#### Scenario: Declared relations are emitted by their field-schema names

- **GIVEN** a `hasTenant: true` aggregate declaring `traversableInTenantScope: true` on the relationships
  whose field-schema relation names are `tenant`, `businessPartner` and `account`
- **WHEN** its paginate endpoint is generated
- **THEN** the emitted decorator SHALL list exactly those three names and the aggregate's field schema

#### Scenario: A signature without a query argument declares none

- **WHEN** a `hasTenant: true` `find-by-id`, `update-by-id` or `delete-by-id` endpoint is generated
- **THEN** the emitted decorator SHALL declare that there is no query statement argument

#### Scenario: A bulk write declares its query position

- **WHEN** a `hasTenant: true` `update` endpoint is generated
- **THEN** the emitted decorator SHALL carry the index of its query statement argument

#### Scenario: An aggregation endpoint declares its field position

- **WHEN** a `hasTenant: true` `sum`, `max` or `min` endpoint is generated
- **THEN** the emitted decorator SHALL carry the index of the aggregated field argument

#### Scenario: Additional APIs of a tenant-scoped module carry the same arguments

- **WHEN** a query or mutation `additionalApis` entry of a `hasTenant: true` module is generated
- **THEN** its emitted `@TenantConstraint` SHALL carry the field schema, the declared relations and the
  statement positions of its own signature
