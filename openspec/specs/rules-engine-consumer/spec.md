# rules-engine-consumer Specification

## Purpose

Defines how a consuming entity adopts the `automation` rules engine: what it registers at boot, when
it calls the evaluation and what it does with the result, and how it opts in to moving its state —
proven end to end by a `fixture` entity with no business logic.

## Requirements

### Requirement: The consumer registers its entity at boot

A consuming bounded context SHALL register, at application bootstrap and through the registration
token exported by `BridgesModule` (per HR-BRIDGES-002), its `entityType`, a label, its comparable
fields (each a code, a label and a resolver that reads the value from the item) and its actions
(each a code, a label and an asynchronous handler). The consumer SHALL NOT import `automation`
application code. When its entity has a state machine, the consumer MAY opt in to `MOVE_TO_STATE`
by declaring how to read the item's stored state and how to write a new one; the write SHALL go
through the consumer's own persistence, so the consumer keeps owning its `stateId`. A field whose
value earlier actions of the same evaluation can change SHALL be resolved from the persisted item,
read with the repository options the engine passes, not from the in-memory item, so that the
refreshed fact reflects those actions.

#### Scenario: Registration through the port

- **WHEN** the fixture registration runs at boot
- **THEN** the catalog holds the `FixtureStatefulItem` entity, its fields `CODE`, `CHANNEL` and
  `STATE`, its action types and `MOVE_TO_STATE`

### Requirement: The consumer calls the evaluation and logs the result

The consumer SHALL call `evaluate` with its `entityType`, the item and its repository options at
the moments its own process decides (for example after extraction or after a manual correction),
passing its transaction when it has one. The consumer SHALL log the returned result if it needs a
trace (PRD F14); the engine keeps none. An action handler SHALL signal success by returning and
failure by throwing, and MAY return an output object the result carries back to the consumer.

#### Scenario: Evaluation inside the consumer's transaction

- **WHEN** the consumer evaluates an item inside its transaction and that transaction rolls back
- **THEN** none of the actions' writes persist

#### Scenario: Failure is visible to the consumer

- **WHEN** an action handler throws
- **THEN** the consumer receives that action as failed with the thrown message in the result

### Requirement: Fixture proof

The `fixture` bounded context SHALL prove the capability on `fixture/stateful-item`, with no
business logic: it registers fields `CODE`, `CHANNEL` (a nullable column) and `STATE` (the code of the item's
persisted state, read through the given options), an action that
resolves its destinations by a fixed code or by a field and returns them as output, an action that
always fails, and `MOVE_TO_STATE` bound to the item's own state machine. An acceptance test SHALL
cover registration and reboot, every operator, priority order, a later rule matching on the
effect of an earlier rule, an earlier rule not re-evaluated, a failing action between two
succeeding ones, an unregistered code, re-evaluation, moving to a state, and destination resolution.

#### Scenario: End-to-end evaluation

- **WHEN** a fixture item with code `A-1` and channel `1` in state `RECEIVED` is evaluated against
  a rule `CODE EQUALS "A-1"` with actions `RECORD_DESTINATIONS` by field `CHANNEL`, `FAIL` and
  `MOVE_TO_STATE` to `READY`
- **THEN** the result lists the destinations of code `1`, the failure of `FAIL`, and the move
  succeeded
- **AND** the item is in `READY` with one automatic history row
