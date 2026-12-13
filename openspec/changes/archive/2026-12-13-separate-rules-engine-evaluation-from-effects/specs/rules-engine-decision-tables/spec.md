# Spec Delta

## MODIFIED Requirements

### Requirement: A definition is a decision table of one entity

A definition SHALL belong to exactly one rules-engine entity, fixed at creation, and SHALL have a
name and a position among the definitions of that entity. It SHALL hold ordered columns of two
kinds: a condition column (a field and an operator, and, only when the operator takes a value, that
is its `valueKind` is not `NONE`, and the field's value type is `TEXT` or `NUMBER`, an optional list
of allowed values) and an action column (an action type). It SHALL hold ordered rows; each row has an
active flag, a "stop here" flag (`isStopsEvaluation`, `false` unless the author sets it) and at most one
cell per column. A condition cell holds what its column's operator takes:
the `value` compared by a `SINGLE` operator, or the list `values` compared by a `LIST` operator, and
nothing for a `NONE` operator; an absent condition cell means "any value" and produces no condition.
An action cell holds the parameters of its column's action type; a present action cell means the row
runs that action, an absent one means it does not. Every definition SHALL be evaluated with hit
policy COLLECT, cut by the first matching rule whose row is flagged to stop, across all the
definitions of the entity (implements the successor of BR-AUTOMATION-RULES-ENGINE-001): the matching
rows of every definition are collected first, against the item as it was when the evaluation
started, and their actions are applied afterwards, so no row sees the effect of another row's
action in the same evaluation.

#### Scenario: A free rule is a one-row definition

- **WHEN** an administrator saves a definition with one condition column `CODE EQUALS`, one action
  column `HOLD` and one row with `A-1` and `days = 7`
- **THEN** exactly one rule exists for the entity, with condition `CODE EQUALS "A-1"` and action
  `HOLD` with parameters `{ "days": 7 }`

#### Scenario: A list cell holds values

- **WHEN** an administrator saves a definition with one condition column `CODE IN` and a row whose
  cell holds the values `A-1` and `B-2`
- **THEN** the row's rule has the condition `CODE IN ["A-1", "B-2"]`

#### Scenario: An empty condition cell matches any value

- **WHEN** a row leaves the cell of column `CHANNEL EQUALS` empty
- **THEN** its rule has no condition on `CHANNEL`

#### Scenario: An absent list cell matches any value

- **WHEN** a row leaves the cell of column `CODE IN` absent
- **THEN** its rule has no condition on `CODE`

#### Scenario: The entity of a definition cannot change

- **WHEN** an existing definition is saved with another entity
- **THEN** the save is rejected with a translated error and nothing changes

#### Scenario: A row flagged to stop cuts the rest of the entity

- **WHEN** the first row of the first definition of an entity is flagged to stop and matches an item,
  and a row of the second definition also matches it
- **THEN** only the first row's rule runs and the evaluation reports no rule of the second
  definition

#### Scenario: A row does not see another row's effect in the same evaluation

- **WHEN** the first row of a definition moves an item to `READY` and a later row has the condition
  `STATE EQUALS "READY"`
- **THEN** the later row is reported as not matched in that evaluation and the move is applied
