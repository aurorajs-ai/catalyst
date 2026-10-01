# state-machine-consumer Specification

## Purpose

Defines how a consuming entity adopts the `automation` state machine: where its current state lives, how
it changes only through the transition port, and how its listing filters by category — proven end
to end by a `fixture` entity with no business logic.

## Requirements

### Requirement: The consumer owns its current state as a read-only relation

A consuming entity SHALL store its current state in a `stateId` column that is a many-to-one
relation to `automation/state-machine-state`, declared `readOnly: true` in its YAML. The generated
create, update and bulk writes SHALL therefore reject a payload carrying `stateId`. The column
SHALL change only through the consumer's own handlers calling the transition port.

#### Scenario: Generic update cannot set the state

- **WHEN** a client calls the consumer's generated update with a `stateId`
- **THEN** the request is rejected with a 400 and the stored state is unchanged

#### Scenario: Generic create cannot choose the state

- **WHEN** a client calls the consumer's generated create with a `stateId`
- **THEN** the request is rejected with a 400

#### Scenario: The state relation resolves to the automation type

- **WHEN** a client reads a fixture item requesting its `state` relation
- **THEN** the relation resolves to an `AutomationStateMachineState` carrying the stored state

### Requirement: The state change and its history share one transaction

The consumer SHALL call the transition port with the transaction it uses to update its own
`stateId`, so the history row and the state change are committed or rolled back together. On
create, the consumer SHALL call `enter` and persist the returned initial state as `stateId` in the
same transaction as the new row. On a transition, the consumer SHALL pass its stored `stateId` as
the from state.

#### Scenario: Create starts at the initial state

- **WHEN** a client creates a fixture item
- **THEN** the item's `stateId` is the machine's initial state
- **AND** one history row records the entry

#### Scenario: Rejected transition changes nothing

- **WHEN** the consumer requests a transition the port rejects
- **THEN** the item's `stateId` is unchanged and no history row is written

### Requirement: Transitions are requested through the bridges port

A consumer SHALL request entries and transitions only by injecting the `automation` state-machine
port tokens exported by `BridgesModule` (HR-BRIDGES-002), never by importing `automation`
application code. A consumer SHALL register its machine at boot through the registrar token.

#### Scenario: Fixture transition endpoint

- **WHEN** an account holding the endpoint permission and an authorized role requests a manual
  transition of a fixture item from its current state to a configured target
- **THEN** the item's `stateId` becomes the target and the history row records that account

#### Scenario: Fixture transition without role

- **WHEN** an account holding the endpoint permission but none of the transition's roles requests
  the same transition
- **THEN** the request fails with the translated rejection and the item keeps its state

### Requirement: Listing filters by category through the query DSL

A consumer listing SHALL filter by category with a query DSL relation predicate through the state
relation, `where: { state: { category: { code: { in: [...] } } } }`, including the paginated
count. No category-specific filter code SHALL exist in the consumer or in `automation`. The
cross-BC relation from the consumer to `automation/state-machine-state` SHALL be declared in the
relations assembly point (HR-BRIDGES-002 E2).

#### Scenario: Filter fixture items by category

- **WHEN** fixture items exist in states of categories `ENTRY` and `ERROR`, and a client paginates
  fixture items with `where: { state: { category: { code: { eq: 'ERROR' } } } }`
- **THEN** only the items whose state belongs to `ERROR` are returned
- **AND** the count matches that subset

### Requirement: Fixture proof entity

The `fixture` bounded context SHALL carry an entity `fixture/stateful-item` that adopts the
machine with no business logic: it registers a machine at boot declaring categories, minimum
states and an initial configuration that includes a state with no incoming transition, enters new
items at the initial state, exposes one transition operation, and is covered by an acceptance test
exercising registration, entry, a manual transition accepted and rejected, an automatic transition,
the unreachable state and the category filter. No other bounded context SHALL depend on it.

#### Scenario: Acceptance suite covers the capability

- **WHEN** the fixture acceptance suite runs
- **THEN** it proves registration, entry, accepted and rejected transitions, the unreachable state,
  history rows and the category filter against a real database
