# backend-module-generator Delta Specification

## ADDED Requirements

### Requirement: Array SDL fields emit non-null elements

Generated GraphQL SDL array fields SHALL emit non-null elements (`[X!]`); the element type MUST NOT be nullable. This applies to every `type: array` field regardless of its `arrayOptions.type` (`id`, `enum`, `varchar`, `jsonb`, …) and to every many-to-many `...Ids` relationship field. The element non-null marker is unconditional and is independent of the field's `nullable` flag. The list-level nullability remains governed by the field's `nullable` flag (the template's trailing `!` marker) and is unchanged: a nullable list of non-null elements renders `[X!]`, a non-null list of non-null elements renders `[X!]!`.

#### Scenario: scalar array of ids emits non-null elements

- **WHEN** a module generates SDL for a `type: array` field whose `arrayOptions.type` is `id`
- **THEN** the emitted field type contains `[ID!]` and never the bare `[ID]` for that field

#### Scenario: scalar array of a non-id element type emits non-null elements

- **WHEN** a module generates SDL for a `type: array` field whose `arrayOptions.type` is `enum` or `varchar`
- **THEN** the emitted field type contains `[<MappedType>!]` and never a bare `[<MappedType>]` for that field

#### Scenario: many-to-many Ids field emits non-null elements

- **WHEN** a module generates SDL for a many-to-many relationship field
- **THEN** the emitted `<singular>Ids` field type contains `[ID!]` and never the bare `[ID]`

#### Scenario: element non-null is applied across aggregate type and input types

- **WHEN** a module with an array field generates its aggregate object type, its Create input, and its Update input(s)
- **THEN** the array field emits non-null elements (`[X!]`) in each of those SDL blocks

#### Scenario: list-level nullability is preserved independently of the element marker

- **WHEN** a `type: array` field is generated with `nullable: true` versus `nullable: false`
- **THEN** the nullable field emits `[X!]` and the non-null field emits `[X!]!` — the element `!` is present in both, and the list-level `!` continues to track the field's `nullable` flag

### Requirement: Relationship and non-array SDL types are unchanged

Generated GraphQL SDL for relationship list types and non-array fields SHALL keep their existing shape. The array-element non-null change MUST NOT alter the one-to-many list type (`[Aggregate]`), the many-to-one / one-to-one scalar relation type (`Aggregate`), or any non-array scalar field type.

#### Scenario: one-to-many relation keeps nullable-element list

- **WHEN** a module generates SDL for a one-to-many relationship field
- **THEN** the emitted type is `[Aggregate]` (unchanged; the element non-null change does not apply to object-relation projections)

#### Scenario: many-to-one relation keeps its scalar type

- **WHEN** a module generates SDL for a many-to-one relationship field
- **THEN** the emitted type is the bare `Aggregate` (unchanged)
