## MODIFIED Requirements

### Requirement: The consumer registers its entity at boot

A consuming bounded context SHALL register, at application bootstrap and through the registration
token exported by `BridgesModule` (per HR-BRIDGES-002), its `entityType`, a label, its comparable
fields (each a code, a label, a value type, an optional `isLine` flag and a resolver that reads the
value from the item) and its actions (each a code, a label, its typed parameters and an asynchronous
handler). A field declared with `isLine` SHALL have a resolver that returns one value per position;
a field without it is a scalar field and its resolver returns one value. For every field
or parameter of type `OPTIONS` or `REFERENCE` the consumer SHALL provide the options resolver,
which returns only `{ code, label }` pairs and is answered by the consumer's own code and data. The
consumer SHALL NOT import `automation` application code. When its entity has a state machine, the
consumer MAY opt in to `MOVE_TO_STATE` by declaring how to read the item's stored state and how to
write a new one; the write SHALL go through the consumer's own persistence, so the consumer keeps
owning its `stateId`. A field whose value earlier actions of the same evaluation can change SHALL be
resolved from the persisted item, read with the repository options the engine passes, not from the
in-memory item, so that the refreshed fact reflects those actions. An action handler SHALL read its
recipients, amounts and references from its own `parameters`; the engine offers no destination
resolution.

#### Scenario: Registration through the port

- **WHEN** the fixture registration runs at boot
- **THEN** the catalog holds the `FixtureStatefulItem` entity, its fields `CODE`, `CHANNEL` and
  `STATE` with their value types, its action types with their parameters, and `MOVE_TO_STATE`

#### Scenario: The consumer answers its own options

- **WHEN** the options of a `REFERENCE` parameter of a fixture action are requested
- **THEN** they come from the fixture's resolver and no `automation` code knows their source

#### Scenario: The consumer declares a line field

- **WHEN** a consumer registers field `LOCATOR` with `isLine` true and a resolver returning the
  locator of every line of the item
- **THEN** a condition on `LOCATOR` is evaluated per position of that list, and the consumer's
  scalar fields keep their single-value evaluation
