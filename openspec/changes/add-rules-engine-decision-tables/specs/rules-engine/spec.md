## ADDED Requirements

### Requirement: Typed vocabulary

Every field declaration SHALL carry a value type: `TEXT`, `NUMBER`, `OPTIONS` or `REFERENCE`.
Every action declaration MAY carry parameters, each with a code unique within the action, a label,
a type (`TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` or `EMAIL_LIST`) and a required flag. A field or
parameter of type `OPTIONS` or `REFERENCE` SHALL declare an options resolver that returns
`{ code, label }` pairs for a search text or for a list of codes; any other type SHALL NOT declare
one. Values and parameters SHALL store codes, never foreign aggregate ids. A declaration that breaks
any of these SHALL fail the boot naming the entity and the offending entry before any write, through
the registration port (per HR-BRIDGES-002).

#### Scenario: Typed declaration accepted

- **WHEN** a consumer registers field `STATE` of type `OPTIONS` with a resolver and action `HOLD`
  with the required `NUMBER` parameter `days`
- **THEN** the boot succeeds and the catalog exposes `STATE` as `OPTIONS` and `HOLD` with its
  parameter `days`

#### Scenario: Missing value type fails the boot

- **WHEN** a field declaration carries no value type
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: Options type without resolver fails the boot

- **WHEN** a parameter of type `REFERENCE` declares no options resolver
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing

#### Scenario: Duplicated parameter code fails the boot

- **WHEN** an action declares parameter `days` twice
- **THEN** registration throws naming the entity, the action and `days`, and writes nothing

### Requirement: Registration ensures the catalog and syncs code-owned metadata

Registration SHALL record each entity, field, action type and operator in a catalog table, found by
code and created when missing, on every boot. For an existing field or action type it SHALL rewrite
the metadata the code owns (the field's value type, the action type's parameters) when it differs
from the declaration, and SHALL NOT write when it is equal. It SHALL NOT update the label of an
existing row and SHALL NOT delete any row, so a client-edited label survives a reboot and a code the
declaration dropped stays in the catalog with its last metadata. Code-owned metadata SHALL be
read-only for clients. A declaration with an empty or duplicated code, or a consumer action using
the reserved code `MOVE_TO_STATE`, SHALL fail the boot naming the entity and the offending entry
before any write. Registering the same `entityType` or the same operator code twice in one process
SHALL fail the boot. The client SHALL NOT create or delete catalog rows through the API or the admin
screens; it MAY edit their label.

#### Scenario: Reboot preserves the client's label

- **WHEN** the client renamed the label of field `CODE` and the application reboots
- **THEN** the field keeps the client's label and no duplicate row exists

#### Scenario: Changed value type follows the code

- **WHEN** a field stored as `TEXT` is declared `OPTIONS` and the application reboots
- **THEN** the catalog row reads `OPTIONS` and its label is unchanged

#### Scenario: Unchanged metadata writes nothing

- **WHEN** every declared field and action type already holds the declared metadata
- **THEN** registration writes no catalog row

#### Scenario: A field removed from the code stays in the catalog

- **WHEN** a consumer stops declaring field `CHANNEL` and the application reboots
- **THEN** the `CHANNEL` catalog row still exists with its last value type

#### Scenario: Client cannot write code-owned metadata

- **WHEN** a client updates a field sending a value type
- **THEN** the write is rejected and the value type is unchanged

#### Scenario: Client cannot create a catalog row

- **WHEN** a client looks for a create or delete operation on entities, fields, operators or
  action types
- **THEN** none is exposed

### Requirement: Options query

The engine SHALL expose one query that, for an entity, returns the options of either one of its
fields or one parameter of one of its action types, as `{ code, label }` pairs produced by the
declared resolver. The query SHALL accept a search text or a list of codes and SHALL return at most
50 options. The target SHALL be looked up in the entity's catalog and in the running registration:
a field, action type or parameter that does not belong to the entity, that is not registered in the
running code, or whose type takes no options SHALL be rejected with a translated error. The query
SHALL require an authenticated account holding the permission to read rules-engine entities.

#### Scenario: Search a reference parameter

- **WHEN** the panel asks for the options of parameter `partnerCode` of action `ASSOCIATE_PARTNER`
  of entity `FixtureStatefulItem` with search `acm`
- **THEN** it receives the matching partners as code and label pairs

#### Scenario: Resolve stored codes to labels

- **WHEN** the panel asks for the same parameter with codes `P-1` and `P-2`
- **THEN** it receives exactly those two partners with their labels

#### Scenario: Field of another entity rejected

- **WHEN** the query targets a field code that the entity does not have
- **THEN** it is rejected with a translated error

#### Scenario: Type without options rejected

- **WHEN** the query targets a parameter of type `NUMBER`
- **THEN** it is rejected with a translated error

#### Scenario: Anonymous caller rejected

- **WHEN** the query is called without a valid token
- **THEN** it answers 401 and no resolver runs

### Requirement: Rules, conditions and actions are read-only through the API

The engine SHALL store rules (entity, name, numeric priority, active flag, definition, definition
row), conditions (rule, field, operator, value) and actions (rule, action type, parameters as a JSON
object, execution order) as rows written only by the decision-table operations of the
`rules-engine-decision-tables` capability. The API SHALL expose reads of rules, conditions and
actions for debugging and tracing, and SHALL NOT expose any create, update or delete operation on
them, over GraphQL or REST. The admin frontend SHALL offer no screen for them.

#### Scenario: No write operation on rules

- **WHEN** a client looks for a create, update or delete operation on rules, conditions or actions
- **THEN** none is exposed: GraphQL rejects the field and REST answers 404

#### Scenario: Reading a generated rule

- **WHEN** a client with the read permission paginates the rules of an entity with their
  conditions and actions
- **THEN** it receives them, each rule with its definition and its definition row

## MODIFIED Requirements

### Requirement: The core knows no concrete field or action

The `automation` rules engine SHALL contain no hard-coded field or consumer action. Every field and
action of an entity SHALL come from that entity's registration, made at boot through a port in
`@bridges/automation` (per HR-BRIDGES-002). The only action the engine itself provides is
`MOVE_TO_STATE`, and it SHALL exist for an entity only when that entity's registration opts in to
it.

#### Scenario: Fields and actions come only from the consumer

- **WHEN** a consumer registers `entityType` `FixtureStatefulItem` with fields `CODE` and
  `CHANNEL` and actions `FORWARD` and `FAIL`, without opting in to `MOVE_TO_STATE`
- **THEN** the catalog holds exactly those two fields and those two action types for
  `FixtureStatefulItem`

#### Scenario: Opting in to the built-in action

- **WHEN** the consumer's declaration also binds its state column and the application boots
- **THEN** the action types of `FixtureStatefulItem` also include `MOVE_TO_STATE`

### Requirement: Conditions and actions stay inside their rule's entity

A condition's field SHALL belong to the entity of the condition's rule, and an action's action type
SHALL belong to the entity of the action's rule. A condition SHALL carry a value when its operator
takes one and SHALL carry none when it does not. These guards SHALL be enforced when a decision
table is saved, on its columns and cells, so every generated condition and action satisfies them
(implements BR-AUTOMATION-RULES-ENGINE-007). A save breaking any of them SHALL be rejected with a
translated error before any write.

#### Scenario: Field of another entity rejected

- **WHEN** an administrator saves a `FixtureStatefulItem` definition with a condition column on a
  field of another entity
- **THEN** the save is rejected with a translated error and nothing is persisted

#### Scenario: Missing value rejected

- **WHEN** a row fills the cell of a column `CODE EQUALS` with an empty value
- **THEN** the save is rejected with a translated error

#### Scenario: Superfluous value rejected

- **WHEN** a row fills the cell of a column `CHANNEL EXISTS` with value `x`
- **THEN** the save is rejected with a translated error

#### Scenario: Action type of another entity rejected

- **WHEN** a `FixtureStatefulItem` definition declares an action column whose type belongs to
  another entity
- **THEN** the save is rejected with a translated error

### Requirement: Move to state through the state machine

The built-in `MOVE_TO_STATE` action SHALL declare one required parameter `stateCode` of type
`OPTIONS`, whose options are the states of the entity's state machine (code and name). It SHALL read
the state code from its parameters, resolve it through the state machine reader port and move the
item through the state machine transition port as an automatic transition from the item's stored
state, with no account. On success it SHALL have the consumer write the new state through the
consumer's own binding, in the same savepoint as the history row (BR-AUTOMATION-STATE-MACHINE-004,
BR-AUTOMATION-STATE-MACHINE-007). When the item is already in the target state it SHALL succeed
without calling the transition port. An unknown state code or a transition the machine rejects
(BR-AUTOMATION-STATE-MACHINE-003) SHALL fail the action. Two `MOVE_TO_STATE` actions in one
evaluation SHALL each start from the state the previous one left.

#### Scenario: State options come from the machine

- **WHEN** the options of parameter `stateCode` of `MOVE_TO_STATE` are requested for
  `FixtureStatefulItem`
- **THEN** they are the states of the fixture's machine, among them `RECEIVED` and `READY`

#### Scenario: Move accepted

- **WHEN** a matching rule moves an item in `RECEIVED` to `READY` and the automatic edge exists
- **THEN** the action succeeds, the item's state is `READY` and one automatic history row exists

#### Scenario: Move rejected by the machine

- **WHEN** a matching rule moves an item in `RECEIVED` to `SENT` and no automatic edge exists
- **THEN** the action is reported failed with the machine's rejection and the item stays in
  `RECEIVED`

#### Scenario: Already in the target state

- **WHEN** a matching rule moves an item already in `READY` to `READY`
- **THEN** the action succeeds, no history row is written and the state is unchanged

## REMOVED Requirements

### Requirement: Registration ensures the catalog and never overwrites it

**Reason**: Typed vocabulary metadata is owned by the code and must follow it; the registration now
rewrites that metadata while still never touching the label nor deleting rows
(BR-AUTOMATION-RULES-ENGINE-006 derogated).
**Migration**: Replaced by "Registration ensures the catalog and syncs code-owned metadata".

### Requirement: Rules, conditions, actions and destinations are editable configuration

**Reason**: Rules are now authored only as decision tables, and mail destinations leave the generic
engine (BR-AUTOMATION-RULES-ENGINE-010 derogated).
**Migration**: Author rules through the `rules-engine-decision-tables` operations; read them through
"Rules, conditions and actions are read-only through the API". Recipients become an inline
`EMAIL_LIST` action parameter.

### Requirement: Destination resolution

**Reason**: Mailboxes and destination codes are a consumer concept; the action context no longer
offers `destinations` (BR-AUTOMATION-RULES-ENGINE-010 derogated).
**Migration**: Declare recipients as an `EMAIL_LIST` parameter of the action and read them from
`parameters`. A consumer that needs a recipients master owns it in its own bounded context.
