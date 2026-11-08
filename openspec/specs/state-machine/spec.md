# state-machine Specification

## Purpose

Gives any bounded context a lifecycle whose states and transitions live in editable tables: the
consumer declares its entity and categories, the client edits states and transitions without a
deploy, and the machine validates every transition and records its history.

## Requirements

### Requirement: The core knows no concrete category

The `automation` state machine SHALL contain no hard-coded category, state or transition. Every
category code SHALL come from the consuming bounded context's registration, scoped to one machine
(one machine per `entityType` + `field`, where `field` is the consumer column that stores the state of
that machine; BR-AUTOMATION-STATE-MACHINE-009). Two machines MAY declare the same category code
independently.

#### Scenario: Categories come only from the consumer

- **WHEN** a consumer registers `entityType` `FixtureStatefulItem` with categories `ENTRY`,
  `READY` and `ERROR`
- **THEN** the machine for `FixtureStatefulItem` has exactly those three categories
- **AND** no category exists for that machine that the consumer did not declare

#### Scenario: Same code in two machines

- **WHEN** two consumers each register a category with code `ERROR`
- **THEN** each machine holds its own `ERROR` category and neither registration fails

### Requirement: States and transitions are editable configuration

The machine SHALL store states (code, name, category, color, initial flag, minimum flag, sort) and
transitions (from state, to state, automatic or manual, authorized roles) as rows administrable
through the generated API and admin screens, with no deploy. A transition row SHALL be unique on
(from state, to state, mode); an edge usable both automatically and manually SHALL be two rows.
Authorized roles SHALL be a many-to-many relation between a transition and `iam` roles, never an
array of role ids. The client SHALL NOT create or delete machines or categories; it MAY edit a
machine's label and a category's label and sort.

#### Scenario: Client adds a state and a transition

- **WHEN** an administrator creates a state `ON_HOLD` in category `READY` and a manual transition
  `ON_HOLD → READY` authorized for role R
- **THEN** both rows are persisted and are immediately usable by the transition port

#### Scenario: Duplicate edge rejected

- **WHEN** an administrator creates a second manual transition `ERROR → READY` while one already
  exists
- **THEN** the write is rejected and no row is added

#### Scenario: Same edge in both modes

- **WHEN** an administrator creates an automatic `ERROR → READY` next to an existing manual
  `ERROR → READY`
- **THEN** both rows coexist

#### Scenario: Client cannot create or delete a category

- **WHEN** a client calls the API to create or delete a category
- **THEN** no such operation is exposed and the category set is unchanged

### Requirement: Transition and state rows stay inside one machine

A transition's from state and to state SHALL belong to the transition's machine, and a state's
category SHALL belong to the state's machine. A create or update that breaks either condition SHALL
be rejected with a translated error before any write.

#### Scenario: Cross-machine transition rejected

- **WHEN** an administrator creates a transition whose from state belongs to machine A and whose to
  state belongs to machine B
- **THEN** the write is rejected with a translated error and nothing is persisted

#### Scenario: Foreign category rejected

- **WHEN** an administrator moves a non-minimum state of machine A to a category of machine B
- **THEN** the write is rejected with a translated error

### Requirement: Minimum states are protected

A state the consumer declares as minimum SHALL NOT be deletable, and its code and category SHALL
NOT change after creation. Its name and color SHALL remain editable. A delete or update breaking
this SHALL be rejected with a translated error and SHALL leave the row unchanged.

#### Scenario: Deleting a minimum state is rejected

- **WHEN** an administrator deletes the minimum state `ERROR`
- **THEN** the delete is rejected with a translated error
- **AND** the state still exists

#### Scenario: Renaming a minimum state is accepted

- **WHEN** an administrator changes the name and color of the minimum state `ERROR`
- **THEN** the update is persisted

#### Scenario: Changing a minimum state's category is rejected

- **WHEN** an administrator changes the category of the minimum state `ERROR`
- **THEN** the update is rejected with a translated error

#### Scenario: Non-minimum state can be deleted

- **WHEN** an administrator deletes a non-minimum, non-initial state with no references
- **THEN** the state is deleted

### Requirement: Exactly one initial state per machine

Each machine SHALL have exactly one state flagged initial once it is registered. Marking a state as
initial SHALL clear the flag on the previous initial state of the same machine in the same write.
Clearing the flag on the current initial state, or deleting it, SHALL be rejected with a
translated error.

#### Scenario: Moving the initial flag

- **WHEN** an administrator marks state `B` as initial while `A` is the initial state of the same
  machine
- **THEN** `B` is initial and `A` is not, both persisted in one transaction

#### Scenario: Unflagging the only initial state is rejected

- **WHEN** an administrator sets `isInitial` to false on the current initial state
- **THEN** the update is rejected with a translated error

#### Scenario: Deleting the initial state is rejected

- **WHEN** an administrator deletes the current initial state
- **THEN** the delete is rejected with a translated error

### Requirement: A state with no incoming transition is unreachable

The machine SHALL provide no path into a state other than `enter` (the initial state) and a
configured transition row. A state that is not initial and has no incoming transition row SHALL
therefore be reachable by no request, which is how a reserved state exists without anything
activating it. The machine SHALL NOT carry a dedicated "reserved" flag.

#### Scenario: Reserved state exists but cannot be reached

- **WHEN** the configuration holds a state `PENDING_APPROVAL` with no transition row targeting it
- **AND** a consumer requests a transition from any state to `PENDING_APPROVAL`, manual or automatic
- **THEN** the request is rejected as a non-existent transition
- **AND** `PENDING_APPROVAL` remains in the configuration

### Requirement: Consumer registration at boot

A consumer SHALL register its machine at boot through a port in `@bridges/automation` (per
HR-BRIDGES-002) with its `entityType`, its `field`, label, categories, minimum states and an initial
configuration (other states and transitions with their roles). On every boot the registration
SHALL ensure the machine, each declared category and each declared minimum state exist, found by
code and created when missing, and SHALL NOT overwrite any field of an existing row. The initial
configuration SHALL be seeded only when the machine did not exist before that call, all in one
transaction. A declaration whose initial states are not exactly one, or that references an unknown
category or state code, SHALL fail the boot naming the offending entry before any write. A minimum
state created on a later boot SHALL be created not initial.

#### Scenario: First boot seeds everything

- **WHEN** a consumer registers a machine that does not exist
- **THEN** the machine, its categories, its minimum states, and the initial states, transitions and
  transition roles are created in one transaction

#### Scenario: Later boot preserves client edits

- **WHEN** the client renamed a minimum state and deleted a seeded non-minimum state, and the
  application reboots
- **THEN** the minimum state keeps the client's name
- **AND** the deleted non-minimum state is not recreated

#### Scenario: New minimum state added in code

- **WHEN** the consumer adds a minimum state to its declaration and the application reboots
- **THEN** that state is created with `isInitial` false and the existing initial state is unchanged

#### Scenario: Invalid declaration fails boot

- **WHEN** a declaration flags two initial states
- **THEN** registration throws naming the machine and writes nothing

### Requirement: Entering the machine

The transition port SHALL offer `enter` for a new item: it resolves the machine's single initial
state, writes a history row with no from state, and returns that state, using the transaction the
consumer passes.

#### Scenario: Item enters at the initial state

- **WHEN** a consumer calls `enter` for item X of `FixtureStatefulItem`
- **THEN** the initial state is returned
- **AND** one history row exists for X with from state empty and to state the initial state

### Requirement: Transition validation and role authorization

The transition port SHALL execute a transition only when a transition row (from, to, mode) exists
for the machine. A manual transition SHALL require the requesting account to hold at least one of
the row's roles; a manual row with no roles SHALL be executable by nobody (fail-closed, same
criterion as BR-TOOLS-CUSTOM-FIELD-004). An automatic transition SHALL ignore roles and record no
account. A rejection SHALL be a translated error and SHALL write nothing. The from state SHALL be
the state the consumer currently stores, so a request based on a stale state is rejected when the
edge from the actual state does not exist.

#### Scenario: Non-existent transition rejected

- **WHEN** a consumer requests `ENTRY → SENT` and no such row exists
- **THEN** the port rejects with a translated error and no history row is written

#### Scenario: Manual transition without a matching role rejected

- **WHEN** a manual `ERROR → READY` row authorizes role R and the account holds only role S
- **THEN** the port rejects with a translated error and no history row is written

#### Scenario: Manual transition with no roles rejected for everyone

- **WHEN** a manual row has no roles and an account with any roles requests it
- **THEN** the port rejects with a translated error

#### Scenario: Manual transition with a matching role accepted

- **WHEN** the account holds role R and a manual `ERROR → READY` row authorizes R
- **THEN** the transition succeeds and a history row records the account and mode manual

#### Scenario: Automatic transition ignores roles

- **WHEN** an automatic `ERROR → READY` row exists with no roles and the consumer requests it as
  automatic
- **THEN** the transition succeeds and the history row records no account and mode automatic

#### Scenario: Stale automatic retry rejected

- **WHEN** a queued automatic retry requests `ERROR → READY` for an item a user already moved to
  `SENT`, and the consumer passes its stored state `SENT` as from
- **THEN** the port rejects because `SENT → READY` automatic does not exist

### Requirement: Every entry and transition leaves a history row

Every successful `enter` and `transition` SHALL write exactly one history row with machine, item,
from state (empty on entry), to state, account (empty when automatic), mode (manual or automatic)
and the instant, inside the consumer's transaction. History SHALL be append-only: the API SHALL
expose no create, update or delete for it.

#### Scenario: Rolled-back consumer write leaves no history

- **WHEN** the consumer's transaction fails after the port wrote the history row
- **THEN** neither the history row nor the consumer's state change is persisted

#### Scenario: History cannot be edited through the API

- **WHEN** a client looks for an update or delete operation on history
- **THEN** none is exposed; only reads are available

### Requirement: Reading a state by code

The machine SHALL offer a read port that resolves a state of a given `entityType` + `field` by its code,
returning its id, code, name, color, category code and initial flag, or nothing when it does not
exist.

#### Scenario: Resolve a state id by code

- **WHEN** a consumer asks for state `ERROR` of `FixtureStatefulItem` on field `stateId`
- **THEN** it receives that state's id and category code
### Requirement: The state machine is owned by the automation bounded context

The state machine SHALL be owned by the `automation` bounded context, and every name that carries
a bounded-context prefix SHALL carry `automation`. This covers the tables
(`automation_state_machine_*`), the permissions (`automation.stateMachine*.*`), the GraphQL types
and operations (`AutomationStateMachine*`, `automation*StateMachine*`), the REST paths and admin
routes (`/automation/state-machine-*`), and the translated error keys
(`automation.error.stateMachine*`). The `tools` bounded context SHALL expose no state-machine
table, permission, operation, route or port. Moving the machine SHALL NOT change what it
validates, authorizes or records (BR-AUTOMATION-STATE-MACHINE-001 to -007 are unchanged). A database
that held state-machine rows before the move SHALL hold the same rows afterwards, with the same
identifiers. The move SHALL purge the `tools.stateMachine*` permissions and their role links, so
no permission remains that guards no endpoint.

#### Scenario: Configuration and history survive the move

- **WHEN** a database holds a machine, its categories, states, transitions, transition roles and
  history rows under the `tools` tables, and the move's migrations run
- **THEN** the `automation_state_machine_*` tables hold the same rows with the same identifiers
- **AND** no `tools_state_machine_*` table exists

#### Scenario: Registration finds the existing machine after the move

- **WHEN** the application boots after the migrations with a consumer whose machine already
  existed before the move
- **THEN** the registration does not seed the initial configuration again
- **AND** the client's edits made before the move are kept

#### Scenario: The admin API answers under automation

- **WHEN** an account holding `automation.stateMachineState.get` paginates states through
  `automationPaginateStateMachineStates`
- **THEN** the states are returned
- **AND** no `toolsPaginateStateMachineStates` operation exists in the GraphQL schema

#### Scenario: The old permissions are gone

- **WHEN** the move's migrations have run and the application has booted
- **THEN** no `iam_permission` row is named `tools.stateMachine%` and no role link points to one
- **AND** the 36 `automation.stateMachine*` permissions exist under the `automation` bounded
  context

#### Scenario: Rejections carry automation error keys

- **WHEN** a client tries to delete a minimum state
- **THEN** the request is rejected with the translation key
  `automation.error.stateMachineMinimumNotDeletable`, and the error message is translated in the
  backend and the admin panel
