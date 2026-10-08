# rules-engine Specification

## Purpose

Gives any bounded context a configurable, cumulative rules engine: the consumer registers its
comparable fields and its actions in code, the client edits rules, conditions, actions and mail
destinations in tables without a deploy, and the engine evaluates an item and runs every action of
every matching rule in priority order, returning a result the consumer can log.

## Requirements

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

### Requirement: Pluggable operators

The engine SHALL evaluate every condition through an operator registry. It SHALL register the four
PRD operators through the same registration path any consumer uses: `EXISTS` and `NOT_EXISTS`
(take no value) and `EQUALS` and `NOT_EQUALS` (take a value). A fact exists when it is neither
null, undefined, an empty string nor an empty array. `EQUALS` holds when the fact is a string,
number or boolean whose text form equals the condition value exactly; any other fact never equals.
`NOT_EQUALS` holds exactly when `EQUALS` does not. Registering a new operator SHALL make it
available to conditions with no change to the evaluator.

#### Scenario: Existence of a field

- **WHEN** a condition `CHANNEL EXISTS` is evaluated for an item whose channel is empty
- **THEN** the condition does not hold
- **AND** `CHANNEL NOT_EXISTS` holds for the same item

#### Scenario: Equality compares text forms

- **WHEN** a condition `CODE EQUALS "A-1"` is evaluated for an item whose code is `A-1`
- **THEN** the condition holds
- **AND** `CODE NOT_EQUALS "A-1"` does not hold

#### Scenario: A missing fact is not equal

- **WHEN** a condition `CHANNEL NOT_EQUALS "5"` is evaluated for an item with no channel
- **THEN** the condition holds

#### Scenario: A new operator needs no evaluator change

- **WHEN** a test registers an operator `STARTS_WITH` and a rule uses it
- **THEN** the evaluation applies it to the rule's condition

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

### Requirement: Cumulative evaluation rule by rule in priority order

The evaluator SHALL take the active rules of the item's entity, ordered by ascending priority and,
for equal priority, by ascending `rowId`, and SHALL process them one at a time in that order (hit
policy COLLECT, in RULE ORDER). For each rule it SHALL evaluate every one of its conditions and, if
the rule matches, run its actions by ascending execution order then `rowId` before moving to the
next rule. A rule SHALL match when every one of its conditions holds; a rule with no conditions
SHALL always match. Actions SHALL run one at a time, never in parallel. An inactive rule SHALL be
neither evaluated nor reported. Because a rule is evaluated after the actions of the rules before
it, priority order is semantic: the effects of earlier actions are visible to later rules (see
"Facts are memoized and refreshed after a rule acts"). The evaluation SHALL be a single pass: a
rule already evaluated SHALL NOT be evaluated again in the same run, and an action SHALL NOT
trigger a new evaluation.

#### Scenario: Every matching rule runs

- **WHEN** rules R1 (priority 20) and R2 (priority 10) both match an item and R3 does not
- **THEN** the actions of R2 run, then the actions of R1, and no action of R3 runs

#### Scenario: Equal priority runs in creation order

- **WHEN** two matching rules share priority 10
- **THEN** the rule with the lower `rowId` runs its actions first

#### Scenario: Rule with no conditions

- **WHEN** an active rule has no conditions
- **THEN** it matches every item of its entity

#### Scenario: Inactive rule ignored

- **WHEN** a matching rule is inactive
- **THEN** its actions do not run and it does not appear in the result

#### Scenario: A later rule sees an earlier rule's effect

- **WHEN** rule A (priority 1) matches an item in `RECEIVED` and moves it to `READY`, and rule B
  (priority 2) has the condition `STATE EQUALS "READY"`
- **THEN** B matches on the changed value and its actions run after A's

#### Scenario: An earlier rule is not re-evaluated

- **WHEN** rule B (priority 1) has the condition `STATE EQUALS "READY"` and the item is in
  `RECEIVED`, and rule A (priority 2) matches and moves the item to `READY`
- **THEN** B is reported once, as not matched, and its actions do not run in that evaluation

### Requirement: Facts are memoized and refreshed after a rule acts

During one evaluation the engine SHALL keep the resolved facts in a memo (the run's almanac): while
no action runs, a field's resolver SHALL be called at most once, even when several conditions,
rules or actions read that field, and every reader SHALL see that same value. After every rule that
ran at least one action, whether the action succeeded or failed, the engine SHALL clear every
memoized fact, so the next reader resolves it again and sees the persisted effect of the earlier
actions. When an action failed and its savepoint was rolled back, the fresh resolution SHALL see the
rolled-back state. A resolver that throws SHALL mark every condition reading that field as an
error, and the rules owning those conditions SHALL not match.

#### Scenario: Shared fact resolved once while nothing acts

- **WHEN** three conditions in two rules read field `CODE` and neither rule matches
- **THEN** the `CODE` resolver runs exactly once

#### Scenario: Facts refreshed after a rule acts

- **WHEN** rule A matches and runs an action, and rule B after it reads field `CODE` already read
  by A
- **THEN** the `CODE` resolver runs again for B

#### Scenario: A rolled-back action is not seen

- **WHEN** rule A runs an action that writes and then throws, and rule B after it conditions on the
  written value
- **THEN** B sees the value as it was before A's action

#### Scenario: Failing resolver

- **WHEN** the resolver of a field throws during an evaluation
- **THEN** the conditions reading it are reported as errors, their rules do not match, and the
  other rules are evaluated normally

### Requirement: The evaluation returns a loggable result

`evaluate` SHALL return, for the entity and the item, one result per evaluated rule in the order
the rules ran, with the rule's id, name, priority and whether it matched; one result per condition with its
field code, operator code, value, the resolved fact and its outcome (held, not held, error); and,
for a matching rule, one result per action with its action type code, parameters, status
(succeeded or failed) and either the action's output or the error. The engine SHALL NOT persist
this result; logging it is the consumer's responsibility.

#### Scenario: Result describes what ran

- **WHEN** an item matches one rule with two actions that both succeed
- **THEN** the result lists that rule as matched with both actions succeeded and their outputs
- **AND** lists every other active rule of the entity as not matched with no actions

### Requirement: A failing action does not stop the others

Each action SHALL run inside its own savepoint of the evaluation's transaction. An action that
throws SHALL be rolled back to its savepoint, reported as failed with its error message, and SHALL
NOT prevent the remaining actions of the same rule or of later rules from running and being
reported. Actions already executed SHALL keep their effects and their results.

#### Scenario: Failure in the middle of a run

- **WHEN** a matching rule runs actions A, B and C in that order and B throws
- **THEN** A is reported succeeded, B failed with its message, and C runs and is reported
- **AND** the writes of A and C persist while those of B do not

### Requirement: Unregistered catalog codes are reported, never skipped

When a condition refers to a field or an operator, or an action to an action type, whose catalog
row exists but whose code is not registered in the running code, the evaluation SHALL report an
explicit error for that condition or action naming the code. A condition with such an error SHALL
make its rule not match. An action with such an error SHALL be reported failed while the other
actions still run. Evaluating an `entityType` that no registration declared SHALL throw.

#### Scenario: Field dropped from the code

- **WHEN** a rule has a condition on catalog field `LEGACY` that the consumer no longer registers
- **THEN** the condition result is an error naming `LEGACY` and the rule does not match

#### Scenario: Action type dropped from the code

- **WHEN** a matching rule has an action of catalog type `OLD_ACTION` that is no longer registered
- **THEN** that action is reported failed naming `OLD_ACTION` and the rule's other actions run

### Requirement: Re-evaluation re-runs the actions

Every call to `evaluate` SHALL run the actions of every matching rule again, whatever earlier
evaluations ran. The engine SHALL read the configuration on every call, so a rule edited between
two evaluations applies to the second one.

#### Scenario: Evaluating twice runs twice

- **WHEN** an item is evaluated twice and one matching rule has one action
- **THEN** the action runs once per evaluation and each result reports it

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
