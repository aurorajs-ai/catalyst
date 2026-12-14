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

The engine SHALL evaluate every condition through an operator registry. Every operator SHALL declare
a `valueKind`: `NONE` (the condition carries no value), `SINGLE` (it carries one `value`) or `LIST`
(it carries a list `values`). Every operator SHALL also declare `valueTypes`: the non-empty list of
field value types it accepts. The engine SHALL NOT assume a default list or infer one from the
`valueKind`: an operator accepts exactly the types it declares. It SHALL register its built-in
operators through the same registration path any consumer uses: `EXISTS` and `NOT_EXISTS` (`NONE`),
`EQUALS` and `NOT_EQUALS` (`SINGLE`), and `IN` and `NOT_IN` (`LIST`). `EQUALS` and `NOT_EQUALS` SHALL
declare `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` and `BOOLEAN`; `EXISTS`, `NOT_EXISTS`, `IN` and
`NOT_IN` SHALL declare `TEXT`, `NUMBER`, `OPTIONS` and `REFERENCE`. A fact exists when it is neither
null, undefined, an empty string nor an empty array. `EQUALS` holds when the fact is a string, number
or boolean whose text form equals the condition value exactly; any other fact never equals, so a
boolean fact `true` equals the value `true` and a null fact equals neither `true` nor `false`.
`NOT_EQUALS` holds exactly when `EQUALS` does not. `IN` holds when the fact is a string, number or
boolean whose text form equals exactly one element of the condition's list, with the same text
comparison as `EQUALS` (no trimming, no case folding); a non-scalar fact never equals an element.
`NOT_IN` holds exactly when `IN` does not. The four scalar operators keep their previous semantics,
and `IN` and `NOT_IN` work on a scalar field and, position by position, on a line field (see "Line
fields are evaluated per position"). Registering a new operator SHALL make it available to conditions
on the declared value types with no change to the evaluator.

#### Scenario: Existence of a field

- **WHEN** a condition `CHANNEL EXISTS` is evaluated for an item whose channel is empty
- **THEN** the condition does not hold
- **AND** `CHANNEL NOT_EXISTS` holds for the same item

#### Scenario: Equality compares text forms

- **WHEN** a condition `CODE EQUALS "A-1"` is evaluated for an item whose code is `A-1`
- **THEN** the condition holds
- **AND** `CODE NOT_EQUALS "A-1"` does not hold

#### Scenario: Equality on a boolean fact

- **WHEN** a condition `IS_URGENT EQUALS "true"` on a `BOOLEAN` field is evaluated for an item whose
  resolver returns `true`
- **THEN** the condition holds
- **AND** `IS_URGENT EQUALS "false"` does not hold and `IS_URGENT NOT_EQUALS "false"` holds

#### Scenario: A null boolean fact equals neither value

- **WHEN** a condition `IS_URGENT EQUALS "false"` on a `BOOLEAN` field is evaluated for an item whose
  resolver returns `null`
- **THEN** the condition does not hold
- **AND** `IS_URGENT NOT_EQUALS "true"` holds

#### Scenario: A missing fact is not equal

- **WHEN** a condition `CHANNEL NOT_EQUALS "5"` is evaluated for an item with no channel
- **THEN** the condition holds

#### Scenario: IN on a header field

- **WHEN** a condition `CODE IN ["A-1", "B-2"]` is evaluated for an item whose code is `A-1`
- **THEN** the condition holds
- **AND** `CODE NOT_IN ["A-1", "B-2"]` does not hold for the same item

#### Scenario: IN compares exact text

- **WHEN** a condition `CODE IN ["a-1"]` is evaluated for an item whose code is `A-1`
- **THEN** the condition does not hold
- **AND** `CODE NOT_IN ["a-1"]` holds

#### Scenario: A missing fact is not in the list

- **WHEN** a condition `CHANNEL NOT_IN ["5"]` is evaluated for an item with no channel
- **THEN** the condition holds

#### Scenario: Built-in operators declare their value kind

- **WHEN** the operator catalog is read after boot
- **THEN** `EXISTS` and `NOT_EXISTS` read `NONE`, `EQUALS` and `NOT_EQUALS` read `SINGLE`, and `IN`
  and `NOT_IN` read `LIST`

#### Scenario: Built-in operators declare their value types

- **WHEN** the operator catalog is read after boot
- **THEN** `EQUALS` and `NOT_EQUALS` read `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` and `BOOLEAN`
- **AND** `EXISTS`, `NOT_EXISTS`, `IN` and `NOT_IN` read `TEXT`, `NUMBER`, `OPTIONS` and `REFERENCE`

#### Scenario: A new operator needs no evaluator change

- **WHEN** a test registers an operator `STARTS_WITH` declaring `TEXT` and a rule uses it on a `TEXT`
  field
- **THEN** the evaluation applies it to the rule's condition

### Requirement: Conditions and actions stay inside their rule's entity

A condition's field SHALL belong to the entity of the condition's rule, and an action's action type
SHALL belong to the entity of the action's rule. A condition SHALL carry exactly what its operator's
`valueKind` asks for: a `value` when it is `SINGLE`, a list `values` when it is `LIST`, and neither
when it is `NONE`; any other combination (a missing one, a superfluous one, or both) is invalid
(implements BR-AUTOMATION-RULES-ENGINE-017). These guards SHALL be enforced when a decision table is
saved, on its columns and cells, so every generated condition and action satisfies them (implements
BR-AUTOMATION-RULES-ENGINE-007). A save breaking any of them SHALL be rejected with a translated
error before any write.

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

#### Scenario: Value on a LIST operator rejected

- **WHEN** a row fills the cell of a column `CODE IN` with `value` `A-1` instead of `values`
- **THEN** the save is rejected with a translated error

#### Scenario: Values on a SINGLE operator rejected

- **WHEN** a row fills the cell of a column `CODE EQUALS` with `values` `["A-1"]`
- **THEN** the save is rejected with a translated error

#### Scenario: Empty values rejected

- **WHEN** a row fills the cell of a column `CODE IN` with an empty `values` list
- **THEN** the save is rejected with a translated error

#### Scenario: Action type of another entity rejected

- **WHEN** a `FixtureStatefulItem` definition declares an action column whose type belongs to
  another entity
- **THEN** the save is rejected with a translated error

### Requirement: The evaluation returns a loggable result

`evaluate` SHALL return, for the entity and the item, one result per evaluated rule in the order
the rules were evaluated, with the rule's id, the id of its definition and of its definition row, its
name, priority and whether it matched; one result per condition with its field code, operator code,
value or values (by the operator's `valueKind`) and its outcome (held, not held, error); and, for a
matching rule, one result per action with its action type code, parameters, status (succeeded, failed
or excluded) and either the action's output or the error. The result SHALL carry `facts`: a map from
field code to the value of every field resolved during the step, by a condition or by an action (for
a line field, the list of its positions); a field whose resolution failed, or that nothing read, SHALL
NOT appear in it. A condition result SHALL NOT carry its fact: it is found in `facts` by its field
code. The result SHALL also carry `stoppedAtRuleId`: the id of the matching flagged rule that ended
the collection, or `null` when the evaluation processed every active rule. Rules after the stop are
not evaluated and SHALL NOT appear in the result. The engine SHALL record the decision the result
describes (see "Every evaluation records one decision").

#### Scenario: Result describes what ran

- **WHEN** an item matches one rule with two actions that both succeed
- **THEN** the result lists that rule as matched with both actions succeeded and their outputs
- **AND** lists every other active rule of the entity as not matched with no actions
- **AND** `stoppedAtRuleId` is `null`

#### Scenario: Result of a list condition carries its values

- **WHEN** a condition `LOCATOR IN ["A", "B"]` on a line field is evaluated
- **THEN** its result carries the values `["A", "B"]` and the outcome, and `facts.LOCATOR` is the list
  of positions

#### Scenario: Result of a stopped evaluation

- **WHEN** the second of four active rules is flagged to stop and matches
- **THEN** the result lists the first two rules only, the second as matched with its actions, and
  `stoppedAtRuleId` is the id of the second rule

#### Scenario: Result of an excluded action

- **WHEN** an action of a matching rule is excluded by another action collected in the same step
- **THEN** the result lists it under its rule with status `excluded` and the error `ACTION_EXCLUDED`
  naming the excluding action types and their rules, and with no output

#### Scenario: Facts hold what conditions and actions read

- **WHEN** the conditions read fields `CODE` and `CHANNEL` and an action reads `STATE` for the first
  time through its context
- **THEN** `facts` holds `CODE`, `CHANNEL` and `STATE` with the values the step resolved, and no other
  field

#### Scenario: A failed resolution is not a fact

- **WHEN** the resolver of field `CODE` throws
- **THEN** the conditions on `CODE` are errors and `facts` has no `CODE` entry

#### Scenario: Each rule names its definition

- **WHEN** an item is evaluated against a rule generated from row R of definition D
- **THEN** the rule's result carries the id of D and the id of R

### Requirement: A failing action does not stop the others

Each applied action SHALL run inside its own savepoint of the evaluation's transaction. An action
that throws SHALL be rolled back to its savepoint, reported as failed with its error message, and
SHALL NOT prevent the remaining actions of the same rule, or of the other collected rules, from
running and being reported. A failure SHALL neither end the evaluation nor cancel the stop of a
matching rule flagged `isStopsEvaluation`, and SHALL NOT change which actions a declared exclusion
removes. Actions already executed SHALL keep their effects and their results.

#### Scenario: Failure in the middle of a run

- **WHEN** a matching rule runs actions A, B and C in that order and B throws
- **THEN** A is reported succeeded, B failed with its message, and C runs and is reported
- **AND** the writes of A and C persist while those of B do not

#### Scenario: A failure in a rule without the flag does not end the evaluation

- **WHEN** a matching rule not flagged to stop runs an action that throws, and a later rule matches
- **THEN** the later rule's actions run and are reported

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

Every call to `evaluate` SHALL run the actions of every matching rule it reaches again, whatever
earlier evaluations ran; a matching rule flagged `isStopsEvaluation` bounds which rules a call reaches.
The engine SHALL read the configuration on every call, so a rule edited between two evaluations,
including its `isStopsEvaluation` flag, applies to the second one.

#### Scenario: Evaluating twice runs twice

- **WHEN** an item is evaluated twice and one matching rule has one action
- **THEN** the action runs once per evaluation and each result reports it

#### Scenario: A flag set between two evaluations applies to the second

- **WHEN** an item is evaluated, then the first matching rule is saved flagged to stop, then the item
  is evaluated again
- **THEN** the first result runs every matching rule and the second stops at that rule

### Requirement: Move to state through the state machine

The built-in `MOVE_TO_STATE` action SHALL declare one required parameter `stateCode` of type
`OPTIONS`, whose options are the states of every machine the entity binds in its `stateMachines`
declaration, one binding per `field`. Each option code is `<field>:<code>` and its label is
`<machine label>: <state name>`. It SHALL split the parameter on its first `:`, pick the binding of
that field, resolve the state through the state machine reader port and move the item through the
state machine transition port as an automatic transition from the state stored in that field, with
no account. On success it SHALL have the consumer write the new state through that binding, in the
same savepoint as the history row (BR-AUTOMATION-STATE-MACHINE-004,
BR-AUTOMATION-STATE-MACHINE-011, BR-AUTOMATION-RULES-ENGINE-031). A value without `:` or with a
field the entity does not bind SHALL fail the action. When the item is already in the target state it SHALL succeed
without calling the transition port. An unknown state code or a transition the machine rejects
(BR-AUTOMATION-STATE-MACHINE-003) SHALL fail the action. Two `MOVE_TO_STATE` actions in one
evaluation SHALL each start from the state the previous one left.

#### Scenario: State options come from the machine

- **WHEN** the options of parameter `stateCode` of `MOVE_TO_STATE` are requested for
  `FixtureStatefulItem`
- **THEN** they are the states of the fixture's machine, among them `stateId:RECEIVED` and
  `stateId:READY`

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

Every field declaration SHALL carry a value type: `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` or
`BOOLEAN`, and MAY carry `isLine` (default `false`; see "Line fields are evaluated per position"). A
`BOOLEAN` field's resolver SHALL return `true`, `false` or `null` when the item has no value; a
`BOOLEAN` line field returns one of those per position. Every action declaration MAY carry parameters,
each with a code unique within the action, a label, a type (`TEXT`, `MULTILINE_TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE`
or `EMAIL_LIST`) and a required flag; `BOOLEAN` SHALL NOT be a parameter type. A `MULTILINE_TEXT`
parameter is a text whose line breaks are part of the value; `MULTILINE_TEXT` SHALL be a parameter
type only and SHALL NOT be a field value type. A field or parameter of
type `OPTIONS` or `REFERENCE` SHALL declare an options resolver that returns `{ code, label }` pairs
for a search text or for a list of codes; any other type, `BOOLEAN` included, SHALL NOT declare one.
Values and parameters SHALL store codes, never foreign aggregate ids. A declaration that breaks any of
these SHALL fail the boot naming the entity and the offending entry before any write, through the
registration port (per HR-BRIDGES-003).

#### Scenario: Typed declaration accepted

- **WHEN** a consumer registers field `STATE` of type `OPTIONS` with a resolver and action `HOLD`
  with the required `NUMBER` parameter `days`
- **THEN** the boot succeeds and the catalog exposes `STATE` as `OPTIONS` and `HOLD` with its
  parameter `days`

#### Scenario: BOOLEAN field declaration accepted

- **WHEN** a consumer registers field `IS_URGENT` of type `BOOLEAN` without an options resolver
- **THEN** the boot succeeds and the catalog exposes `IS_URGENT` as `BOOLEAN`

#### Scenario: BOOLEAN field with an options resolver fails the boot

- **WHEN** a consumer registers field `IS_URGENT` of type `BOOLEAN` with an options resolver
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: BOOLEAN parameter fails the boot

- **WHEN** an action declares a parameter of type `BOOLEAN`
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing

#### Scenario: Line field declaration accepted

- **WHEN** a consumer registers field `LOCATOR` of type `TEXT` with `isLine` true
- **THEN** the boot succeeds and the catalog exposes `LOCATOR` as a line field

#### Scenario: A field without isLine is not a line field

- **WHEN** a consumer registers field `CODE` of type `TEXT` without `isLine`
- **THEN** the catalog exposes `CODE` as not a line field

#### Scenario: Missing value type fails the boot

- **WHEN** a field declaration carries no value type
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: Options type without resolver fails the boot

- **WHEN** a parameter of type `REFERENCE` declares no options resolver
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing

#### Scenario: Duplicated parameter code fails the boot

- **WHEN** an action declares parameter `days` twice
- **THEN** registration throws naming the entity, the action and `days`, and writes nothing

#### Scenario: MULTILINE_TEXT parameter declaration accepted

- **WHEN** an action declares the optional parameter `body` of type `MULTILINE_TEXT` without an options
  resolver
- **THEN** the boot succeeds and the catalog exposes `body` as a `MULTILINE_TEXT` parameter

#### Scenario: MULTILINE_TEXT field fails the boot

- **WHEN** a consumer registers a field of type `MULTILINE_TEXT`
- **THEN** registration throws naming the entity and the field, and writes nothing

#### Scenario: MULTILINE_TEXT parameter with an options resolver fails the boot

- **WHEN** an action declares a parameter of type `MULTILINE_TEXT` with an options resolver
- **THEN** registration throws naming the entity, the action and the parameter, and writes nothing

### Requirement: Registration ensures the catalog and syncs code-owned metadata

Registration SHALL record each entity, field, action type and operator in a catalog table, found by
code and created when missing, on every boot. For an existing row it SHALL rewrite the metadata the
code owns (the field's value type and `isLine`, the action type's parameters, the operator's
`valueKind` and `valueTypes`) when it differs from the declaration, and SHALL NOT write when it is
equal (implements BR-AUTOMATION-RULES-ENGINE-020, persisted delta per HR-PERSISTENCE-001). It SHALL NOT
update the label of an existing row and SHALL NOT delete any row, so a client-edited label survives a
reboot and a code the declaration dropped stays in the catalog with its last metadata. Code-owned
metadata SHALL be read-only for clients. A declaration with an empty or duplicated code, or a
consumer action using the reserved code `MOVE_TO_STATE`, SHALL fail the boot naming the entity and
the offending entry before any write. An operator declaration whose `valueTypes` is missing, empty,
or holds a type that is not a field value type SHALL fail the boot naming the operator before any
write. Registering the same `entityType` or the same operator code twice in one process SHALL fail
the boot. The client SHALL NOT create or delete catalog rows through the API or the admin screens; it
MAY edit their label.

#### Scenario: Reboot preserves the client's label

- **WHEN** the client renamed the label of field `CODE` and the application reboots
- **THEN** the field keeps the client's label and no duplicate row exists

#### Scenario: Changed value type follows the code

- **WHEN** a field stored as `TEXT` is declared `OPTIONS` and the application reboots
- **THEN** the catalog row reads `OPTIONS` and its label is unchanged

#### Scenario: A field becomes BOOLEAN on reboot

- **WHEN** a field stored as `TEXT` is declared `BOOLEAN` and the application reboots
- **THEN** the catalog row reads `BOOLEAN`, its label is unchanged and the rules that use it are kept

#### Scenario: Changed isLine follows the code

- **WHEN** a field stored as not a line field is declared with `isLine` true and the application
  reboots
- **THEN** the catalog row reads as a line field and its label is unchanged

#### Scenario: Changed valueKind follows the code

- **WHEN** an operator stored as `SINGLE` is declared `LIST` and the application reboots
- **THEN** the catalog row reads `LIST` and its label is unchanged

#### Scenario: Changed valueTypes follow the code

- **WHEN** operator `EQUALS` is stored with `TEXT`, `NUMBER`, `OPTIONS` and `REFERENCE` and is
  declared with those four plus `BOOLEAN`, and the application reboots
- **THEN** the catalog row reads the five declared types and its label is unchanged

#### Scenario: Invalid valueTypes fail the boot

- **WHEN** an operator is declared with no `valueTypes`, with an empty list, or with `EMAIL_LIST`
- **THEN** registration throws naming the operator, and writes nothing

#### Scenario: Unchanged metadata writes nothing

- **WHEN** every declared field, action type and operator already holds the declared metadata
- **THEN** registration writes no catalog row

#### Scenario: A field removed from the code stays in the catalog

- **WHEN** a consumer stops declaring field `CHANNEL` and the application reboots
- **THEN** the `CHANNEL` catalog row still exists with its last value type

#### Scenario: Client cannot write code-owned metadata

- **WHEN** a client updates a field sending a value type or `isLine`, or an operator sending a
  `valueKind` or `valueTypes`
- **THEN** the write is rejected and the stored metadata is unchanged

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
row), conditions (rule, field, operator, `value` or list `values`) and actions (rule, action type,
parameters as a JSON object, execution order) as rows written only by the decision-table operations
of the `rules-engine-decision-tables` capability. The API SHALL expose reads of rules, conditions and
actions for debugging and tracing, and SHALL NOT expose any create, update or delete operation on
them, over GraphQL or REST. The admin frontend SHALL offer no screen for them.

#### Scenario: No write operation on rules

- **WHEN** a client looks for a create, update or delete operation on rules, conditions or actions
- **THEN** none is exposed: GraphQL rejects the field and REST answers 404

#### Scenario: Reading a generated rule

- **WHEN** a client with the read permission paginates the rules of an entity with their
  conditions and actions
- **THEN** it receives them, each rule with its definition and its definition row

#### Scenario: Reading a list condition

- **WHEN** a client reads a condition generated from a `LIST` operator column
- **THEN** it receives the condition's `values` list

### Requirement: Line fields are evaluated per position

A field declaration MAY set `isLine` (default `false`) to mark a line field: a field whose resolver
returns one value per position of a list (for example, the lines of an invoice). The engine SHALL
treat a field as a line field only when its declaration sets `isLine`; it SHALL NOT infer it from a
fact that happens to be an array. A condition on a line field SHALL hold when AT LEAST ONE position
satisfies the condition's operator, every operator applying to each position on its own: `EQUALS`
holds on a position whose text equals the value, `NOT_EQUALS` on a position that differs, `EXISTS` on
a position that has a value, `NOT_EXISTS` on a position that has none, `IN` and `NOT_IN` as defined
by "Pluggable operators". Each condition SHALL find its own position: the engine SHALL NOT correlate
the line conditions of one rule, so two line conditions of a rule MAY hold on different positions.
A line field with no positions SHALL never hold, for every operator, including `NOT_EQUALS`,
`NOT_EXISTS` and `NOT_IN`. A rule's conditions keep combining with AND (implements
BR-AUTOMATION-RULES-ENGINE-032); a line condition is one condition with its own "some position"
quantifier. A field not declared as a line field SHALL keep the scalar semantics of "Pluggable
operators", whatever its resolver returns. When the resolver of a line field returns anything other
than a list (`null` and `undefined` included), the condition's outcome SHALL be an error with the
code `LINE_FACT_NOT_A_LIST`; the engine SHALL NOT read it as one position or as no positions. A
`null` inside the list is one position with no value.

#### Scenario: One position outside the list among good ones holds

- **WHEN** a condition `LOCATOR NOT_IN ["A", "B", "C"]` on a line field is evaluated for an item
  whose positions are `A`, `B` and `Z`
- **THEN** the condition holds, because position `Z` is outside the list

#### Scenario: Every position inside the list does not hold

- **WHEN** the same condition is evaluated for an item whose positions are `A`, `B` and `C`
- **THEN** the condition does not hold

#### Scenario: Two line conditions may match on different positions

- **WHEN** a rule has the conditions `LOCATOR EQUALS "A"` and `AMOUNT EQUALS "10"` on line fields,
  and the item has position 1 with locator `A` and amount `5` and position 2 with locator `B` and
  amount `10`
- **THEN** both conditions hold and the rule matches

#### Scenario: A line field with no positions never holds

- **WHEN** the line field `LOCATOR` has an empty list of positions
- **THEN** `LOCATOR EQUALS "A"`, `LOCATOR NOT_EQUALS "A"`, `LOCATOR EXISTS`, `LOCATOR NOT_EXISTS`,
  `LOCATOR IN ["A"]` and `LOCATOR NOT_IN ["A"]` all do not hold

#### Scenario: NOT_EXISTS means some position has no value

- **WHEN** `LOCATOR NOT_EXISTS` is evaluated for a line field whose positions are `A` and an empty
  string
- **THEN** the condition holds

#### Scenario: An undeclared field returning an array keeps the scalar behavior

- **WHEN** a field not declared as a line field resolves to the array `["A", "B"]`
- **THEN** `EQUALS "A"` does not hold and `NOT_EQUALS "A"` holds

#### Scenario: A line resolver that does not return a list is an error

- **WHEN** the resolver of the line field `LOCATOR` returns `undefined` (for example, because the
  positions relation was not loaded)
- **THEN** the condition's outcome is an error with the code `LINE_FACT_NOT_A_LIST`, and the rule
  does not match

### Requirement: A field code holds up to 128 characters

The catalog SHALL store a field code of up to 128 characters, unique within its entity and compared
exactly (case-sensitive), so a consumer can build codes from a prefix plus an identifier of up to 64
characters, such as `DISCREPANCY_LINE_CF_<key>`. The limit SHALL be the column length declared in the
field's schema and applied to existing databases by a migration, which keeps every stored code and
its rules.

#### Scenario: A long field code registers

- **WHEN** a consumer registers a field whose code has 84 characters
- **THEN** the boot succeeds and the catalog exposes the field with its full code

#### Scenario: Existing codes survive the migration

- **WHEN** the migration widens the column on a database with registered fields and stored rules
- **THEN** every field keeps its code and every rule condition still refers to its field

#### Scenario: Codes that differ only in case are two fields

- **WHEN** a consumer registers `LINE_CF_Locator` and `LINE_CF_locator` on the same entity
- **THEN** the catalog holds two fields

### Requirement: A matching rule flagged to stop ends the evaluation

A rule SHALL carry a `isStopsEvaluation` flag, `false` unless its decision-table row sets it. When a
rule whose flag is `true` matches, the engine SHALL collect it like any matching rule and SHALL then
end the collection: no rule of later priority SHALL be evaluated in that `evaluate` call, whichever
definition it was authored in, and none SHALL appear in the result. The actions of every collected
rule, the flagged one included, SHALL then be applied (one at a time, each in its own savepoint, a
failure reported and rolled back alone). The stop SHALL depend on the match only, never on the outcome
of the actions: a flagged rule that matches stops the collection when all its actions succeed, when
some fail, when some are excluded, and when it has no actions. A flagged rule that does not match,
including one whose conditions end in error, SHALL stop nothing, and an inactive flagged rule SHALL
stop nothing because it is not evaluated. The result SHALL record the rule that stopped the
evaluation (see "The evaluation returns a loggable result").

#### Scenario: A matching flagged rule stops later rules

- **WHEN** rules R1 (priority 10, flagged), R2 (priority 20) and R3 (priority 30) all match an item
- **THEN** the actions of R1 run, R2 and R3 are neither evaluated nor reported, and the result
  records that the evaluation stopped at R1

#### Scenario: Rules collected before the stop still apply

- **WHEN** rule R0 (priority 5) matches, rule R1 (priority 10, flagged) matches and rule R2 (priority
  20) would match
- **THEN** the actions of R0 run, then those of R1, R2 is neither evaluated nor reported, and the
  result records that the evaluation stopped at R1

#### Scenario: The stop crosses definitions

- **WHEN** a flagged rule of the first definition of an entity matches, and a rule of the second
  definition would also match
- **THEN** the rule of the second definition is neither evaluated nor reported

#### Scenario: A flagged rule that does not match stops nothing

- **WHEN** rule R1 (priority 10, flagged) does not match an item and rule R2 (priority 20) matches
- **THEN** R1 is reported as not matched, R2 runs its actions, and the result records no stop

#### Scenario: A flagged rule whose condition errors stops nothing

- **WHEN** rule R1 (priority 10, flagged) has a condition whose resolver throws, and rule R2
  (priority 20) matches
- **THEN** R1 is reported as not matched with the error, R2 runs its actions, and the result records
  no stop

#### Scenario: A failed action does not cancel the stop

- **WHEN** rule R1 (priority 10, flagged) matches and runs actions A and B, B throws, and rule R2
  (priority 20) would match
- **THEN** A is reported succeeded and B failed and rolled back alone, R2 is neither evaluated nor
  reported, and the result records that the evaluation stopped at R1

#### Scenario: A flagged rule with no actions still stops

- **WHEN** rule R1 (priority 10, flagged) matches and has no actions, and rule R2 (priority 20) would
  match
- **THEN** R2 is neither evaluated nor reported and the result records that the evaluation stopped
  at R1

#### Scenario: An inactive flagged rule stops nothing

- **WHEN** rule R1 (priority 10, flagged) is inactive and would match, and rule R2 (priority 20)
  matches
- **THEN** R1 does not appear in the result, R2 runs its actions, and the result records no stop

#### Scenario: Rules without the flag evaluate as before

- **WHEN** an entity's rules were saved before the flag existed, so every one carries `false`
- **THEN** an evaluation collects and reports every active rule, applies the actions of every
  matching one, and the result records no stop

### Requirement: An evaluation is one step that collects rules and then applies their actions

One `evaluate` call SHALL be one step with two phases: COLLECT evaluates the rules and runs no
action; APPLY then runs the actions of the collected rules. No condition SHALL see the effect of an
action of the same step. A later step is a separate `evaluate` call the consumer makes, and it sees
the effects of the earlier one (replaces BR-AUTOMATION-RULES-ENGINE-002).

#### Scenario: No action runs before every rule of the step is evaluated

- **WHEN** rules A (priority 1) and B (priority 2) both match an item
- **THEN** every condition of A and of B is evaluated before the first action of A runs

#### Scenario: A later rule does not see an earlier rule's effect in the same step

- **WHEN** rule A (priority 1) matches an item in `RECEIVED` and moves it to `READY`, and rule B
  (priority 2) has the condition `STATE EQUALS "READY"`
- **THEN** B is reported as not matched, its actions do not run, and A's move is applied

#### Scenario: The next step sees the effect

- **WHEN** after the previous scenario the consumer calls `evaluate` again on the same item
- **THEN** B matches on `READY` and its actions run

### Requirement: Rules are collected in priority order

COLLECT SHALL take the active rules of the item's entity by ascending priority and, on a tie, by
ascending `rowId`, and SHALL evaluate every condition of each one. A rule SHALL match when every
condition holds; a rule with no conditions SHALL always match. An inactive rule SHALL be neither
evaluated nor reported. Each rule SHALL be evaluated once per call. Without a matching flagged rule,
every matching rule SHALL be collected (implements the successor of BR-AUTOMATION-RULES-ENGINE-001).

#### Scenario: Every matching rule runs

- **WHEN** rules R1 (priority 20) and R2 (priority 10) both match an item, R3 does not, and none is
  flagged to stop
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

#### Scenario: An earlier rule is not re-evaluated

- **WHEN** rule B (priority 1) has the condition `STATE EQUALS "READY"` and the item is in
  `RECEIVED`, and rule A (priority 2) matches and moves the item to `READY`
- **THEN** B is reported once, as not matched, and its actions do not run in that evaluation

### Requirement: Collected actions are applied in order, each in its own savepoint

APPLY SHALL run the actions of the collected rules in collection order and, within a rule, by
ascending execution order then `rowId`, one at a time and never in parallel, each in its own
savepoint, except the actions a declared exclusion removes. An action SHALL see, through its
savepoint options, the persisted writes of the actions applied before it.

#### Scenario: Apply order across and within rules

- **WHEN** rule R1 (priority 10) collects actions with `sort` 2 and 1, and rule R2 (priority 20)
  collects one action
- **THEN** the `sort` 1 action of R1 runs, then its `sort` 2 action, then the action of R2

#### Scenario: One savepoint per applied action

- **WHEN** three actions are applied in one step
- **THEN** each runs in a savepoint of its own and none runs outside one

### Requirement: Facts are memoized for the whole step

During one step the engine SHALL memoize each fact, value or failure, on its first read and never
clear the memo, so the conditions see one frozen view (no action runs while they are evaluated). A
field first read by an action SHALL resolve at that moment, against the run's options; facts are
never pre-resolved. A resolver that throws SHALL make every condition reading that field an error,
and their rules SHALL not match (replaces BR-AUTOMATION-RULES-ENGINE-003).

#### Scenario: Shared fact resolved once while nothing acts

- **WHEN** three conditions in two rules read field `CODE` and neither rule matches
- **THEN** the `CODE` resolver runs exactly once

#### Scenario: Shared fact resolved once even when a rule acts

- **WHEN** rule A matches and has an action, and rule B after it reads field `CODE` already read by A
- **THEN** the `CODE` resolver runs exactly once in the step and B sees the value A's conditions saw

#### Scenario: An action reads a fact a condition already read

- **WHEN** a condition read field `CODE`, rule A runs an action that writes `CODE`, and a later
  action of the same step reads `CODE` through its context
- **THEN** the later action gets the value the conditions saw, not A's write

#### Scenario: An action reads a fact no condition read

- **WHEN** no condition read field `CODE`, rule A runs an action that writes `CODE`, and a later
  action of the same step reads `CODE` through its context for the first time
- **THEN** `CODE` resolves at that moment and the later action gets A's write

#### Scenario: Failing resolver

- **WHEN** the resolver of a field throws during an evaluation
- **THEN** the conditions reading it are reported as errors, their rules do not match, and the
  other rules are evaluated normally

### Requirement: An action declares the action types that exclude it

A consumer's action declaration MAY list in `excludes` the action type codes that exclude it. Before
APPLY, the engine SHALL NOT run an action whose `excludes` names the type of any OTHER action
collected in the same step, whatever that action's outcome; it SHALL report it `excluded` with
`ACTION_EXCLUDED` naming each excluding action type and rule. The engine SHALL infer no exclusion.

#### Scenario: A declared exclusion removes the action

- **WHEN** type `APPROVE` declares `excludes: ["HOLD"]`, rule R1 (priority 10) collects a `HOLD` and
  rule R2 (priority 20) collects an `APPROVE`
- **THEN** the `HOLD` runs, the `APPROVE` does not run, and it is reported `excluded` with
  `ACTION_EXCLUDED` naming `HOLD` and R1

#### Scenario: The exclusion does not depend on the excluding action's outcome

- **WHEN** the `HOLD` of the previous scenario throws and is rolled back
- **THEN** the result reports the `HOLD` failed with its error and the `APPROVE` excluded, and no
  write of either persists

#### Scenario: Exclusion is decided on the collection, not on priority

- **WHEN** type `APPROVE` declares `excludes: ["HOLD"]`, rule R1 (priority 10) collects an `APPROVE`
  and rule R2 (priority 20) collects a `HOLD`
- **THEN** the `APPROVE` is excluded and the `HOLD` runs

#### Scenario: Exclusion inside one rule

- **WHEN** one matching rule has both a `HOLD` and an `APPROVE` that declares `excludes: ["HOLD"]`
- **THEN** the `APPROVE` is excluded and the `HOLD` runs

#### Scenario: Nothing declared, nothing excluded

- **WHEN** no collected action declares `excludes`
- **THEN** every action of every collected rule runs

#### Scenario: A rule cut by the stop excludes nothing

- **WHEN** rule R1 (priority 10, flagged) collects an `APPROVE` that declares `excludes: ["HOLD"]`
  and rule R2 (priority 20) has a `HOLD` and would match
- **THEN** R2 is not evaluated and the `APPROVE` runs

#### Scenario: A mutual exclusion removes both actions

- **WHEN** type `A` declares `excludes: ["B"]`, type `B` declares `excludes: ["A"]`, and one `A` and one
  `B` are collected in the same step
- **THEN** both are reported `excluded`, each naming the other

### Requirement: The registration rejects an invalid exclusion

The registrar SHALL reject at boot, before writing anything, an entity declaration in which an
action's `excludes` names the action's own code, or a code that is neither an action the entity
declares nor `MOVE_TO_STATE` of an entity that opts in to it. The error SHALL name the entity, the
action and the offending code.

#### Scenario: Unknown excluded code

- **WHEN** a consumer declares action `APPROVE` with `excludes: ["HODL"]` and no action `HODL`
- **THEN** the registration throws naming the entity, `APPROVE` and `HODL`, and the catalog is not
  written

#### Scenario: Self exclusion

- **WHEN** a consumer declares action `APPROVE` with `excludes: ["APPROVE"]`
- **THEN** the registration throws naming the entity and `APPROVE`

#### Scenario: Excluding the built-in move

- **WHEN** a consumer that binds a state machine declares an action with `excludes: ["MOVE_TO_STATE"]`
- **THEN** the registration succeeds

### Requirement: Every evaluation records one decision

Each `evaluate` call SHALL write exactly one decision row, after its actions are applied and inside
the evaluation's transaction (the consumer's when given, the engine's own otherwise), so it commits or
rolls back with the actions it describes. The engine SHALL write it for every call, also when no rule
matched or the entity has no active rule, with no exception per consumer, and SHALL NOT read earlier
decisions to decide anything (successor of BR-AUTOMATION-RULES-ENGINE-008).

#### Scenario: One row per call

- **WHEN** an item is evaluated twice
- **THEN** two decision rows exist for that entity and item, each describing its own call

#### Scenario: No rule matched

- **WHEN** an item is evaluated and no active rule matches
- **THEN** one decision row records every evaluated rule as not matched and no action

#### Scenario: No active rule

- **WHEN** an item of an entity with no active rule is evaluated
- **THEN** one decision row records no rule and an empty set of facts

#### Scenario: The decision rolls back with the evaluation

- **WHEN** the consumer evaluates inside its transaction and that transaction rolls back
- **THEN** no decision row persists, as no write of any action persists

#### Scenario: An action that deletes the item

- **WHEN** a matching rule's action deletes the evaluated item
- **THEN** the decision row is written all the same

#### Scenario: Earlier decisions change nothing

- **WHEN** an item is evaluated again after a decision recorded its actions as succeeded
- **THEN** the actions of every matching rule run again

### Requirement: The decision stores the facts and every evaluated rule

The decision SHALL store the entity, the item id, the account the consumer passed (or none), the id
of the rule the collection stopped at (or none), the `facts` of the result and a snapshot of every
evaluated rule: its id, definition id, definition row id, name, priority and match; each condition's
field code, operator code, operand and outcome with its error; each action's type code, order,
parameters, status, output and error. It is a frozen copy: later edits of the rules do not change it.

#### Scenario: A rule that did not hold explains why

- **WHEN** rule R has the condition `CODE EQUALS "A-1"` and the item's code is `B-2`
- **THEN** the decision stores R as not matched, its condition with operand `A-1` and outcome
  not held, and `facts.CODE` as `B-2`

#### Scenario: A failed and an excluded action

- **WHEN** a matched `HOLD` fails and an `APPROVE` it excludes is collected in the same step
- **THEN** the decision stores the `HOLD` as failed with its error and the `APPROVE` as excluded with
  `ACTION_EXCLUDED`

#### Scenario: The snapshot survives an edit

- **WHEN** a rule recorded in a decision is later renamed, changed or deleted
- **THEN** the decision still shows the rule, its conditions and its actions as they were evaluated

#### Scenario: The account that caused it

- **WHEN** a consumer evaluates passing account A, and later passes no account
- **THEN** the first decision stores A and the second stores none

### Requirement: The decision references the content of the rules it used

The decision SHALL store a content hash: the SHA-256 of a canonical serialization of the active rules
loaded for that evaluation (rule id, definition id, definition row id, evaluation order (rank by priority, then row id), stop flag, and each
condition's field, operator and operands and each action's type, order and parameters). Equal content
SHALL give an equal hash whatever the row ids of conditions and actions or the order the rules were read.

#### Scenario: A save that changes nothing keeps the hash

- **WHEN** an item is evaluated, the definition is saved again with the same content (its conditions
  and actions recreated with new ids), and the item is evaluated again
- **THEN** both decisions carry the same hash

#### Scenario: An edit changes the hash

- **WHEN** an item is evaluated, the operand of one condition is edited, and the item is evaluated
  again
- **THEN** the two decisions carry different hashes

#### Scenario: An inactive rule is not part of the content

- **WHEN** an inactive rule is edited between two evaluations of an item
- **THEN** both decisions carry the same hash

### Requirement: Decisions are read-only, kept, and read by entity and item

Clients SHALL only read decisions, filtering them by entity and by item; the API SHALL offer no
create, update or delete of a decision. The engine SHALL never edit or delete a decision row, and
deleting the evaluated item SHALL NOT delete its decisions. Purge and archive policies are out of
scope.

#### Scenario: Read the decisions of one item

- **WHEN** a client with the read permission queries decisions filtered by entity and item id
- **THEN** it gets every decision of that item, newest last by insertion order

#### Scenario: No write through the API

- **WHEN** a client calls a create, update or delete operation on decisions
- **THEN** GraphQL answers that the field does not exist and REST answers 404

#### Scenario: Deleting the item keeps its decisions

- **WHEN** the evaluated item is deleted, by an action or through its own API
- **THEN** its decisions remain and can still be read by entity and item id
