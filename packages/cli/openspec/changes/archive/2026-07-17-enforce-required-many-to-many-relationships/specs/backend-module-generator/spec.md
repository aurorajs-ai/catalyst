# backend-module-generator (delta)

## ADDED Requirements

### Requirement: Relationship navigation list fields are always nullable in SDL

Generated GraphQL SDL relationship NAVIGATION list fields SHALL always emit a nullable list (`[Target]`, without the trailing list-level `!`), regardless of the property's `nullable` flag. This applies to the object-list navigation field of `many-to-many` and `one-to-many` relationships — the field whose type is `[<AggregateName>]`. The rationale is that the navigation projection is hydrated only when the query constraint includes the relation; create/update handlers re-read the record with an empty constraint, so the navigation comes back `null`, and a non-null list marker (`[Target]!`) makes the GraphQL layer raise `Cannot return null for non-nullable field`. The list-level `!` MUST NOT be bound to the property's `nullable` flag for these navigation fields.

This requirement governs ONLY the list-level marker of the relation navigation object-list. It does NOT change the element non-null marker (governed by "Array SDL fields emit non-null elements"), the many-to-many write-side input field `<singular>Ids: [ID!]` (whose list-level `!` continues to track `nullable`, because it models the required-ness of the relation in the INPUT payload), or the denormalized read-side `<singular>Ids: [GraphQLString!]` field gated by `relationship.isDenormalized` (a stored column, always hydrated, whose `!` remains correct).

#### Scenario: many-to-many navigation field is a nullable list regardless of nullable flag

- **WHEN** a module generates the aggregate object type for a `many-to-many` relationship property, with `nullable: false`
- **THEN** the emitted navigation field type is `[<AggregateName>]` — without a trailing list-level `!` — and is identical to the `nullable: true` case

#### Scenario: one-to-many navigation field is a nullable list regardless of nullable flag

- **WHEN** a module generates the aggregate object type for a `one-to-many` relationship property, with `nullable: false`
- **THEN** the emitted navigation field type is `[<AggregateName>]` — without a trailing list-level `!` — and is identical to the `nullable: true` case

#### Scenario: many-to-many write-side input field keeps tracking the nullable flag

- **WHEN** a module generates the Create/Update input for a `many-to-many` relationship property with `nullable: false`
- **THEN** the write-side field remains `<singular>Ids: [ID!]!` (element `!` unconditional, list-level `!` present because `nullable: false`), unchanged by this requirement

#### Scenario: denormalized read-side ids field is unchanged

- **WHEN** a module generates the aggregate object type for a denormalized (`relationship.isDenormalized`) `many-to-many` relationship property
- **THEN** the emitted `<singular>Ids: [GraphQLString!]` field keeps its list-level marker tracking `nullable`, unchanged by this requirement
