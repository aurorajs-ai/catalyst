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
definitions of the entity (implements the successor of BR-AUTOMATION-RULES-ENGINE-001).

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

### Requirement: Saving a definition generates its rules

Saving a definition SHALL make the persisted rules of that definition equal to its rows: one rule
per row, created for a new row, updated for an existing row, deleted with its conditions and actions
for a removed row. Each generated rule SHALL carry the definition's entity, the definition's name,
the row's active flag, the row's stop flag (`isStopsEvaluation`), the definition and the row it comes
from, one condition per present
condition cell (field and operator of its column, and the `value` or the `values` of the cell, copied
as the cell holds them, according to the operator's `valueKind`; implements
BR-AUTOMATION-RULES-ENGINE-012) and one action per present action cell (action type of its column,
parameters of the cell, execution order equal to the column's position). The save input SHALL require
the stop flag of every row. Generated rules SHALL be evaluated by the same evaluator as any rule.
Nothing other than the decision-table operations SHALL write rules, conditions or actions. Rows and
rules stored before the flag existed SHALL read as not flagged.

#### Scenario: Editing a row updates its rule

- **WHEN** an administrator changes the `CODE EQUALS` cell of a saved row from `A-1` to `B-2`
- **THEN** the same rule now has the condition `CODE EQUALS "B-2"` and no condition with `A-1`

#### Scenario: Cell values are copied to the condition

- **WHEN** an administrator saves a row whose `CODE IN` cell holds the values `A-1` and `B-2`
- **THEN** the generated condition holds the list `["A-1", "B-2"]` in `values` and no `value`

#### Scenario: Editing a list cell updates its condition

- **WHEN** an administrator changes the `CODE IN` cell of a saved row from `A-1`, `B-2` to `C-3`
- **THEN** the same rule now has the condition `CODE IN ["C-3"]`

#### Scenario: Removing a row removes its rule

- **WHEN** an administrator saves a definition without one of its previous rows
- **THEN** that row's rule, conditions and actions no longer exist

#### Scenario: Action order follows the columns

- **WHEN** a row has the action cells of columns `FORWARD` (first) and `MOVE_TO_STATE` (second)
- **THEN** its rule runs `FORWARD` before `MOVE_TO_STATE`

#### Scenario: Inactive row

- **WHEN** a row is saved inactive
- **THEN** its rule is inactive and an evaluation neither runs nor reports it

#### Scenario: The stop flag is copied to the rule

- **WHEN** an administrator saves a row flagged to stop
- **THEN** its generated rule is flagged to stop
- **AND** saving the same row again unflagged leaves the same rule unflagged

#### Scenario: A GraphQL save without the stop flag is rejected

- **WHEN** a GraphQL client sends a save whose row omits the stop flag
- **THEN** the request is rejected by the schema as invalid input and nothing is written

#### Scenario: Existing rows read as not flagged

- **WHEN** rows and rules saved before the flag existed are read after the migration
- **THEN** each of them carries the stop flag `false`

### Requirement: Structure and rows are guarded by two permissions

Changing the structure of a definition (creating it, its name, its columns and their allowed
values, the order of the definitions, deleting it) SHALL require the permission
`automation.rulesEngineDefinition.update`. Changing its rows (adding, editing, deactivating,
flagging or unflagging to stop, ordering or deleting rows and their cells) SHALL require the
permission `automation.rulesEngineDefinitionRow.update`. A save SHALL be accepted only when the
account holds the permission of every part it changes; deleting a column also deletes its cells under
the structure permission alone. A caller without a valid token SHALL be rejected with 401, and one
lacking a required permission SHALL be rejected before any write: the save rejects a missing part
permission with 403; an operation whose single permission is checked by the `@Auth` guard is
rejected the way that guard rejects: REST HTTP 403 with body `statusCode: 403`; GraphQL
`originalError.statusCode` 403 and `extensions.code` `FORBIDDEN`.

#### Scenario: Rows-only editor changes a row

- **WHEN** an account holding only the rows permission saves a definition changing one cell
- **THEN** the save is accepted

#### Scenario: Rows-only editor cannot add a column

- **WHEN** the same account saves the definition adding a condition column
- **THEN** the save is rejected with 403 and nothing changes

#### Scenario: Structure-only editor cannot edit a row

- **WHEN** an account holding only the structure permission saves a definition changing one cell
- **THEN** the save is rejected with 403 and nothing changes

#### Scenario: Reordering definitions needs the structure permission

- **WHEN** an account holding only the rows permission reorders the definitions of an entity
- **THEN** it is rejected by the permission guard

#### Scenario: Flagging a row to stop is a rows change

- **WHEN** an account holding only the structure permission saves a definition that only flags one
  row to stop
- **THEN** the save is rejected with 403 and nothing changes
- **AND** the same save from an account holding only the rows permission is accepted
