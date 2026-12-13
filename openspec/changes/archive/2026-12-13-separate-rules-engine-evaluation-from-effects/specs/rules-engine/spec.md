# Spec Delta

## MODIFIED Requirements

### Requirement: The evaluation returns a loggable result

`evaluate` SHALL return, for the entity and the item, one result per evaluated rule in the order
the rules were evaluated, with the rule's id, name, priority and whether it matched; one result per
condition with its field code, operator code, value or values (by the operator's `valueKind`), the
resolved fact (for a line field, the list of its positions) and its outcome (held, not held, error);
and, for a matching rule, one result per action with its action type code, parameters, status
(succeeded, failed or excluded) and either the action's output or the error. The result SHALL also
carry `stoppedAtRuleId`: the id of the matching flagged rule that ended the collection, or `null` when
the evaluation processed every active rule. Rules after the stop are not evaluated and SHALL NOT
appear in the result. The engine SHALL NOT persist this result; logging it is the consumer's
responsibility.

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

#### Scenario: Result of an excluded action

- **WHEN** an action of a matching rule is excluded by another action collected in the same step
- **THEN** the result lists it under its rule with status `excluded` and the error `ACTION_EXCLUDED`
  naming the excluding action types and their rules, and with no output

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

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Cumulative evaluation rule by rule in priority order

**Reason**: Chaining is replaced by one step that collects rules and then applies their actions; a
rule no longer sees the effect of an action of the same evaluation (BR-AUTOMATION-RULES-ENGINE-002
is derogated). Measured 2026-12-13: no real table depends on it.

**Migration**: Order, match, inactive rules and single pass move to "Rules are collected in priority
order"; the phases to "An evaluation is one step that collects rules and then applies their
actions"; the apply order to "Collected actions are applied in order, each in its own savepoint". A
consumer that needs one table to see another's effects evaluates them in two calls (two steps).

### Requirement: Facts are memoized and refreshed after a rule acts

**Reason**: No action runs while rules are evaluated, so there is nothing to refresh; the memo is a
frozen view of the whole step (BR-AUTOMATION-RULES-ENGINE-003 is derogated).

**Migration**: See "Facts are memoized for the whole step". An action that needs the current
persisted state reads it through the options of its savepoint.
