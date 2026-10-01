## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: The core knows no concrete category

The `automation` state machine SHALL contain no hard-coded category, state or transition. Every
category code SHALL come from the consuming bounded context's registration, scoped to one machine
(one machine per `entityType`). Two machines MAY declare the same category code independently.

#### Scenario: Categories come only from the consumer

- **WHEN** a consumer registers `entityType` `FixtureStatefulItem` with categories `ENTRY`,
  `READY` and `ERROR`
- **THEN** the machine for `FixtureStatefulItem` has exactly those three categories
- **AND** no category exists for that machine that the consumer did not declare

#### Scenario: Same code in two machines

- **WHEN** two consumers each register a category with code `ERROR`
- **THEN** each machine holds its own `ERROR` category and neither registration fails

### Requirement: Consumer registration at boot

A consumer SHALL register its machine at boot through a port in `@bridges/automation` (per
HR-BRIDGES-002) with its `entityType`, label, categories, minimum states and an initial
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
