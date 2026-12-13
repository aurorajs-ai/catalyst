# rules-engine-decision-tables Specification

## Purpose
Lets an administrator author the rules of a rules-engine entity as decision tables: a definition
with condition and action columns and one row per rule, saved and reordered atomically, from which
the engine's ordinary rules are generated.

## Requirements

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

### Requirement: A definition is saved atomically

The save operation SHALL receive the complete desired state of one definition (name, columns, rows
and cells, with client-generated identifiers) and SHALL write the definition, its columns, rows,
cells and generated rules, and renumber the priorities of the entity, inside one transaction. Any
rejection or failure SHALL leave the database exactly as it was. A column or row that the payload no
longer contains SHALL be deleted with its cells and its rules. Deleting a definition SHALL delete its
columns, rows, cells and generated rules in one transaction and renumber the entity.

#### Scenario: A failure in the middle writes nothing

- **WHEN** a save with three rows fails while generating the rule of the third row
- **THEN** no definition, column, row, cell or rule of that save is persisted, and the rules that
  existed before are unchanged

#### Scenario: Deleting a column deletes its cells

- **WHEN** an administrator saves a definition without its column `CHANNEL EXISTS`
- **THEN** no cell of that column remains and no generated rule has a condition on `CHANNEL`
  coming from it

#### Scenario: Deleting a definition

- **WHEN** an administrator deletes a definition with two rows
- **THEN** the definition, its columns, rows and cells and both rules no longer exist, and the
  priorities of the other definitions are renumbered

### Requirement: Columns and cells are validated before any write

A save SHALL be rejected with a translated error before any write when: a column's field, operator
or action type does not exist or belongs to another entity; a condition column's operator does not
declare its field's value type among its `valueTypes` (for example `IN` or `EXISTS` on a `BOOLEAN`
field), whatever the cells of that column hold; a condition column of an operator that takes no value
declares allowed values; allowed values are declared for a field whose type is not `TEXT` or `NUMBER`
(`OPTIONS`, `REFERENCE` or `BOOLEAN`), or are empty, blank or duplicated; a cell refers to a column of
another definition or two cells of a row target the same column; a condition cell does not carry
exactly what its operator's `valueKind` asks for, that is it lacks the `value` of a `SINGLE` operator,
lacks the `values` of a `LIST` operator, or carries a `value` or `values` its operator forbids
(implements BR-AUTOMATION-RULES-ENGINE-023); a `values` list is empty; a condition value, or any
element of a `values` list, is longer than 255 characters, is not a number for a `NUMBER` field, is
neither `true` nor `false` (exact, lower case) for a `BOOLEAN` field, is not one of its column's
allowed values, or is not an existing option code for an `OPTIONS` or `REFERENCE` field (implements
BR-AUTOMATION-RULES-ENGINE-022); an action cell lacks a required parameter, carries an unknown
parameter, or carries a value that does not match its declared type (`NUMBER` a finite number, `TEXT` or
`MULTILINE_TEXT` a string, `EMAIL_LIST` a non-empty list of valid distinct email addresses, `OPTIONS` or `REFERENCE` an
existing option code).

#### Scenario: Operator that does not accept the field type

- **WHEN** a definition declares a condition column `IS_URGENT IN` on a `BOOLEAN` field
- **THEN** the save is rejected with a translated error naming the column, the operator and the
  field's value type, and nothing is persisted

#### Scenario: Operator rejected even with every cell empty

- **WHEN** a definition declares a condition column `IS_URGENT EXISTS` on a `BOOLEAN` field and no row
  fills it
- **THEN** the save is rejected with the same translated error

#### Scenario: Operators of every type keep working

- **WHEN** a definition declares the columns `CODE IN` and `CHANNEL EXISTS` on `TEXT` fields and
  `IS_URGENT EQUALS` on a `BOOLEAN` field
- **THEN** the save succeeds

#### Scenario: BOOLEAN value accepted

- **WHEN** a row fills the cell of a column `IS_URGENT EQUALS` on a `BOOLEAN` field with `true`, and
  another row with `false`
- **THEN** the save succeeds and the generated conditions hold the values `true` and `false`

#### Scenario: BOOLEAN value other than true or false rejected

- **WHEN** a row fills the cell of a column `IS_URGENT EQUALS` on a `BOOLEAN` field with `yes`, `1` or
  `TRUE`
- **THEN** the save is rejected with a translated error naming the column and the value, and nothing is
  persisted

#### Scenario: Allowed values on a BOOLEAN field rejected

- **WHEN** a condition column `IS_URGENT EQUALS` on a `BOOLEAN` field declares allowed values
- **THEN** the save is rejected with a translated error

#### Scenario: Value outside the allowed list

- **WHEN** column `CHANNEL EQUALS` allows `1` and `2` and a row fills it with `3`
- **THEN** the save is rejected with a translated error naming the column and the value

#### Scenario: Value on a LIST operator rejected

- **WHEN** a row fills the cell of a column `CODE IN` with a `value` instead of `values`
- **THEN** the save is rejected with a translated error and nothing is persisted

#### Scenario: Empty values list rejected

- **WHEN** a row fills the cell of a column `CODE IN` with an empty `values` list
- **THEN** the save is rejected with a translated error and nothing is persisted

#### Scenario: One bad element rejected

- **WHEN** column `AMOUNT IN` is of a `NUMBER` field and a row fills it with the values `10` and `abc`
- **THEN** the save is rejected with a translated error naming the column and the element `abc`

#### Scenario: Element outside the allowed list

- **WHEN** column `CHANNEL IN` allows `1` and `2` and a row fills it with the values `1` and `3`
- **THEN** the save is rejected with a translated error naming the column and the element `3`

#### Scenario: Element too long

- **WHEN** a row fills the cell of a column `CODE IN` with an element of 256 characters
- **THEN** the save is rejected with a translated error

#### Scenario: Invalid email

- **WHEN** a `FORWARD` cell carries recipients `1@contoso.com` and `not-an-email`
- **THEN** the save is rejected with a translated error naming the parameter

#### Scenario: Unknown reference code

- **WHEN** an `ASSOCIATE_PARTNER` cell carries a partner code its resolver does not return
- **THEN** the save is rejected with a translated error

#### Scenario: Missing required parameter

- **WHEN** a `HOLD` cell carries no `days`
- **THEN** the save is rejected with a translated error

#### Scenario: MULTILINE_TEXT parameter with line breaks accepted

- **WHEN** a row fills a `FORWARD_PDF` action cell whose `body` parameter is `MULTILINE_TEXT` with
  `Hello,\n\nThe invoice is attached.\n\nRegards`
- **THEN** the save succeeds and the stored parameter keeps the same text, line breaks included

#### Scenario: MULTILINE_TEXT parameter that is not a string rejected

- **WHEN** a row fills a `MULTILINE_TEXT` parameter with the number `42`
- **THEN** the save is rejected with a translated error naming the column, the parameter and its type,
  and nothing is persisted

### Requirement: Priority is derived in two levels

The priority of every generated rule of an entity SHALL be derived from the position of its
definition among the definitions of the entity and the position of its row inside the definition,
ordering all rows of the first definition before all rows of the second, and SHALL be renumbered for
the whole entity, in steps of 10, by every save, definition deletion and reorder (for example,
definition 1 row 1 → 10, definition 1 row 2 → 20, definition 2 row 1 → 30). Rows of different
definitions SHALL NOT interleave; interleaving is expressed by another definition placed where it
must run. Rules of different entities SHALL never affect each other's priorities.

#### Scenario: A new row shifts later definitions

- **WHEN** an entity has definitions D1 (rows 10, 20) and D2 (row 30) and a row is appended to D1
- **THEN** the priorities are D1: 10, 20, 30 and D2: 40

#### Scenario: Another entity is untouched

- **WHEN** a definition of entity A is saved
- **THEN** no rule of entity B changes its priority

### Requirement: Definitions and rows are reordered atomically

The engine SHALL offer one operation that receives an entity and the complete ordered list of its
definitions, and one that receives a definition and the complete ordered list of its rows. Each SHALL
store the new positions and renumber the priorities of the entity in one transaction. A list that is
missing an element, repeats one, or contains one that does not belong to the entity or definition
SHALL be rejected with a translated error before any write.

#### Scenario: Moving a definition first

- **WHEN** definitions D1 (10, 20) and D2 (30) are reordered as D2, D1
- **THEN** the priorities are D2: 10 and D1: 20, 30

#### Scenario: Moving a row up

- **WHEN** the rows R1, R2 of a definition are reordered as R2, R1
- **THEN** R2's rule runs before R1's rule

#### Scenario: Incomplete list rejected

- **WHEN** a reorder of three definitions lists only two
- **THEN** it is rejected with a translated error and no position changes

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
