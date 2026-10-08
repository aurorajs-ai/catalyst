## MODIFIED Requirements

### Requirement: The consumer registers its entity at boot

A consuming bounded context SHALL register, at application bootstrap and through the registration
token exported by `BridgesModule` (per HR-BRIDGES-002), its `entityType`, a label, its comparable
fields (each a code, a label, a value type and a resolver that reads the value from the item) and
its actions (each a code, a label, its typed parameters and an asynchronous handler). For every field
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

### Requirement: Fixture proof

The `fixture` bounded context SHALL prove the capability on `fixture/stateful-item`, with no
business logic: it registers fields `CODE` (`TEXT`), `CHANNEL` (`TEXT`, a nullable column) and
`STATE` (`OPTIONS`, the code of the item's persisted state, read through the given options, with the
machine's states as options); actions that imitate PRD F8 without side effects — `FORWARD` (required
`EMAIL_LIST` parameter `recipients`), `HOLD` (required `NUMBER` parameter `days`) and
`ASSOCIATE_PARTNER` (required `REFERENCE` parameter `partnerCode`, searched in a fixed in-code list
of fake partners) — each returning its parameters as output; an action that always fails; and
`MOVE_TO_STATE` bound to the item's own state machine. An acceptance test SHALL cover registration
and reboot, metadata sync, the options query, every operator, priority order, a later rule matching
on the effect of an earlier rule, an earlier rule not re-evaluated, a failing action between two
succeeding ones, an unregistered code, re-evaluation and moving to a state, with the rules authored
as decision tables.

#### Scenario: End-to-end evaluation

- **WHEN** a fixture item with code `A-1` in state `RECEIVED` is evaluated against a definition
  whose row has the condition cell `CODE EQUALS "A-1"` and the action cells `FORWARD` to
  `1@contoso.com` and `2@contoso.com`, `FAIL` and `MOVE_TO_STATE` to `READY`
- **THEN** the result lists `FORWARD` succeeded with both recipients as output, `FAIL` failed, and
  the move succeeded
- **AND** the item is in `READY` with one automatic history row
