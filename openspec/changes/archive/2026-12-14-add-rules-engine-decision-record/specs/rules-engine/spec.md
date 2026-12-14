## MODIFIED Requirements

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

## ADDED Requirements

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
