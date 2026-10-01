## MODIFIED Requirements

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
