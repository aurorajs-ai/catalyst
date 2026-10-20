## ADDED Requirements

### Requirement: A matching rule flagged to stop ends the evaluation

A rule SHALL carry a `isStopsEvaluation` flag, `false` unless its decision-table row sets it. When a
rule whose flag is `true` matches, the engine SHALL run its actions exactly as for any matching rule
(one at a time, each in its own savepoint, a failure reported and rolled back alone) and SHALL then
end the evaluation: no rule of later priority SHALL be evaluated in that `evaluate` call, whichever
definition it was authored in, and none SHALL appear in the result. The stop SHALL depend on the
match only, never on the outcome of the actions: a flagged rule that matches stops the evaluation
when all its actions succeed, when some fail, and when it has no actions. A flagged rule that does not
match, including one whose conditions end in error, SHALL stop nothing, and an inactive flagged rule
SHALL stop nothing because it is not evaluated. The result SHALL record the rule that stopped the
evaluation (see "The evaluation returns a loggable result").

#### Scenario: A matching flagged rule stops later rules

- **WHEN** rules R1 (priority 10, flagged), R2 (priority 20) and R3 (priority 30) all match an item
- **THEN** the actions of R1 run, R2 and R3 are neither evaluated nor reported, and the result
  records that the evaluation stopped at R1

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
- **THEN** an evaluation runs and reports exactly the same rules, conditions and actions as before,
  and the result records no stop

## MODIFIED Requirements

### Requirement: Cumulative evaluation rule by rule in priority order

The evaluator SHALL take the active rules of the item's entity, ordered by ascending priority and,
for equal priority, by ascending `rowId`, and SHALL process them one at a time in that order (hit
policy COLLECT, in RULE ORDER), until a matching rule flagged `isStopsEvaluation` ends the evaluation
(see "A matching rule flagged to stop ends the evaluation"). For each rule it SHALL evaluate every one
of its conditions and, if the rule matches, run its actions by ascending execution order then `rowId`
before moving to the next rule. A rule SHALL match when every one of its conditions holds; a rule with
no conditions SHALL always match. Actions SHALL run one at a time, never in parallel. An inactive rule
SHALL be neither evaluated nor reported. Because a rule is evaluated after the actions of the rules
before it, priority order is semantic: the effects of earlier actions are visible to later rules (see
"Facts are memoized and refreshed after a rule acts"). The evaluation SHALL be a single pass: a rule
already evaluated SHALL NOT be evaluated again in the same run, and an action SHALL NOT trigger a new
evaluation. Without a matching flagged rule, every matching rule SHALL run (implements the successor
of BR-AUTOMATION-RULES-ENGINE-001).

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

#### Scenario: A later rule sees an earlier rule's effect

- **WHEN** rule A (priority 1) matches an item in `RECEIVED` and moves it to `READY`, and rule B
  (priority 2) has the condition `STATE EQUALS "READY"`
- **THEN** B matches on the changed value and its actions run after A's

#### Scenario: An earlier rule is not re-evaluated

- **WHEN** rule B (priority 1) has the condition `STATE EQUALS "READY"` and the item is in
  `RECEIVED`, and rule A (priority 2) matches and moves the item to `READY`
- **THEN** B is reported once, as not matched, and its actions do not run in that evaluation

### Requirement: The evaluation returns a loggable result

`evaluate` SHALL return, for the entity and the item, one result per evaluated rule in the order
the rules ran, with the rule's id, name, priority and whether it matched; one result per condition with its
field code, operator code, value or values (by the operator's `valueKind`), the resolved fact (for a
line field, the list of its positions) and its outcome (held, not held, error); and,
for a matching rule, one result per action with its action type code, parameters, status
(succeeded or failed) and either the action's output or the error. The result SHALL also carry
`stoppedAtRuleId`: the id of the matching flagged rule that ended the evaluation, or `null` when the
evaluation processed every active rule. Rules after the stop are not evaluated and SHALL NOT appear
in the result. The engine SHALL NOT persist this result; logging it is the consumer's responsibility.

#### Scenario: Result describes what ran

- **WHEN** an item matches one rule with two actions that both succeed
- **THEN** the result lists that rule as matched with both actions succeeded and their outputs
- **AND** lists every other active rule of the entity as not matched with no actions
- **AND** `stoppedAtRuleId` is `null`

#### Scenario: Result of a list condition carries its values

- **WHEN** a condition `LOCATOR IN ["A", "B"]` on a line field is evaluated
- **THEN** its result carries the values `["A", "B"]`, the list of positions as the fact, and the
  outcome

#### Scenario: Result of a stopped evaluation

- **WHEN** the second of four active rules is flagged to stop and matches
- **THEN** the result lists the first two rules only, the second as matched with its actions, and
  `stoppedAtRuleId` is the id of the second rule

### Requirement: A failing action does not stop the others

Each action SHALL run inside its own savepoint of the evaluation's transaction. An action that
throws SHALL be rolled back to its savepoint, reported as failed with its error message, and SHALL
NOT prevent the remaining actions of the same rule, or of the later rules the evaluation reaches,
from running and being reported. A failure SHALL neither end the evaluation nor cancel the stop of a
matching rule flagged `isStopsEvaluation`. Actions already executed SHALL keep their effects and their
results.

#### Scenario: Failure in the middle of a run

- **WHEN** a matching rule runs actions A, B and C in that order and B throws
- **THEN** A is reported succeeded, B failed with its message, and C runs and is reported
- **AND** the writes of A and C persist while those of B do not

#### Scenario: A failure in a rule without the flag does not end the evaluation

- **WHEN** a matching rule not flagged to stop runs an action that throws, and a later rule matches
- **THEN** the later rule is evaluated and runs its actions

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
