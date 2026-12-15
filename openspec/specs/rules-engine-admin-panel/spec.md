# rules-engine-admin-panel Specification

## Purpose
Gives business administrators a list screen where they read the decision tables of an entity and
set their execution order by dragging, and a detail screen where they compose one decision table
with typed controls, without JSON and without help from the development team (PRD F16).

## Requirements

### Requirement: The panel works on one entity at a time

The panel SHALL let the user choose one rules-engine entity and SHALL show only that entity's
definitions. Every field, operator and action type it offers SHALL come from the catalog of the
chosen entity (operators are global), with the client-edited labels. The panel SHALL NOT compare
the catalog with the running registration: a code the running code no longer registers fails
visibly at evaluation (BR-AUTOMATION-RULES-ENGINE-005).

#### Scenario: Only the entity's vocabulary is offered

- **WHEN** the user chooses `FixtureStatefulItem` and adds a condition column
- **THEN** the field list holds exactly `CODE`, `CHANNEL` and `STATE`, and the action-type list of
  a new action column holds only the fixture's action types

#### Scenario: Switching entity

- **WHEN** the user switches to another entity
- **THEN** only the other entity's definitions are listed

### Requirement: Definitions are listed in execution order as compact tables

The panel SHALL list the definitions of the entity in their execution order, each rendered as a
compact decision table: its name, one header per column (field and operator, or action type, with
labels), and one line per row with each cell's value, inactive rows visibly distinguished, and rows
flagged to stop the evaluation marked with a translated "Stops here" badge, so the reader sees where
the evaluation can end.

#### Scenario: Reading a definition

- **WHEN** the entity has a definition with two condition columns, one action column and three
  rows
- **THEN** the panel shows its name, three column headers and three rows with their cell values

#### Scenario: Reading a row that stops the evaluation

- **WHEN** a definition has a row flagged to stop and another that is not
- **THEN** the flagged row shows the "Stops here" badge and the other does not

### Requirement: A definition is edited on its own detail screen with typed controls

Creating a definition, or selecting one in the list, SHALL open its detail screen, which has its own
address. The detail SHALL show the structure (the name, the condition columns and the action
columns) apart from the rules (the rows). Condition columns SHALL be grouped before action columns
and SHALL NOT be interleaved with them: the order of condition columns has no effect on evaluation,
and the order of action columns is the order in which a row runs its actions. The detail SHALL let
the user set the name, add, remove and order condition and action columns, set a condition column's
allowed values, and add, edit, deactivate and remove rows. The operator list of a condition column
SHALL offer only the operators whose declared value types include the value type of the column's
field (for a `BOOLEAN` field, `EQUALS` and `NOT_EQUALS`); while the column has no field, it SHALL
offer every operator. An operator the column already holds that does not accept its field's type (the
field was changed afterwards, or the stored definition predates the restriction) SHALL be kept and
marked as an error on the column, and the editor SHALL NOT submit the definition until the user picks
an accepted operator. Each cell SHALL use a control typed by its column: a single-line text input for `TEXT`
(a condition value or a parameter), a multi-line text area that keeps the line breaks the user types
for a `MULTILINE_TEXT` parameter, a
numeric input for `NUMBER`, a yes/no control for `BOOLEAN` whose choices are "any value" (no cell),
yes (`true`) and no (`false`), a selection list when the column declares allowed values or the field
is `OPTIONS`, an asynchronous search for `REFERENCE`, a toggle for an operator that takes no value, a
list input (chips) for an operator that takes a list of values, an email-list input for `EMAIL_LIST`,
and, for an action cell, one typed control per declared parameter. A `BOOLEAN` cell holding a value
other than `true` or `false` SHALL be marked as an error and SHALL block the submission, like the
other client checks that mirror the server's validation. When the user changes a condition column's
operator to one of a different `valueKind` (`NONE`, `SINGLE` or `LIST`), the panel SHALL empty every
cell of that column. The panel SHALL never show or ask for JSON. A stored reference code SHALL be
displayed with its label.

#### Scenario: Typed controls instead of JSON

- **WHEN** the user edits a row of a definition with columns `STATE EQUALS`, `FORWARD` and `HOLD`
- **THEN** the state is picked from a list of states, the recipients are typed as an email list and
  the days as a number, and no JSON text is shown

#### Scenario: A BOOLEAN field offers a yes/no control

- **WHEN** the user edits a row of a definition with a column `IS_URGENT EQUALS` on a `BOOLEAN` field
- **THEN** the cell offers "any value", yes and no; choosing yes stores `true`, choosing no stores
  `false`, and choosing "any value" leaves the cell absent

#### Scenario: A BOOLEAN field offers only its operators

- **WHEN** the user opens the operator list of a condition column whose field is `BOOLEAN`
- **THEN** only `EQUALS` and `NOT_EQUALS` are offered
- **AND** a column on a `TEXT` field offers the six built-in operators

#### Scenario: Changing the field to one the operator does not accept

- **WHEN** a column holds `CODE IN` on a `TEXT` field and the user changes its field to the `BOOLEAN`
  field `IS_URGENT`
- **THEN** the column keeps `IN`, it is marked as an error, and Save does not submit until the user
  picks `EQUALS` or `NOT_EQUALS`

#### Scenario: A list operator offers a list input

- **WHEN** the user edits a row of a definition with a column `CODE IN`
- **THEN** the cell of that column is a list input where the user adds and removes values as chips,
  and no JSON text is shown

#### Scenario: Changing the value kind empties the column's cells

- **WHEN** the user changes the operator of a column from `EQUALS` to `IN` and its rows held values
- **THEN** every cell of that column is emptied

#### Scenario: Changing between operators of the same value kind keeps the cells

- **WHEN** the user changes the operator of a column from `EQUALS` to `NOT_EQUALS` and its rows held
  values
- **THEN** the cells of that column keep their values

#### Scenario: A stored reference shows its label

- **WHEN** the user opens a definition whose `ASSOCIATE_PARTNER` cell holds code `P-1`
- **THEN** the cell shows the label of partner `P-1`

#### Scenario: A MULTILINE_TEXT parameter is edited in a text area

- **WHEN** the user edits the `body` parameter of a `FORWARD_PDF` action cell, declared as
  `MULTILINE_TEXT`, and types a greeting, a blank line, a paragraph and a signature
- **THEN** the control is a multi-line text area, the saved value keeps every line break, and opening
  the row again shows the text on the same lines

#### Scenario: TEXT keeps the single-line input

- **WHEN** the user edits the `subject` parameter of a `FORWARD_PDF` action cell, declared as `TEXT`,
  or the cell of a condition column on a `TEXT` field
- **THEN** the control is a single-line text input

### Requirement: One Save persists the whole definition

The editor SHALL have one Save action that sends the complete definition to the atomic save
operation. While saving, the editor SHALL prevent a second submission. On success it SHALL return to the
list, which shows the persisted definition; on rejection it SHALL keep the user's edits, show the translated error and
leave every persisted definition unchanged. Leaving the detail screen with unsaved changes SHALL
ask for confirmation.

#### Scenario: Successful save

- **WHEN** the user adds a row and presses Save
- **THEN** the definition is persisted in one request and the list shows the new row

#### Scenario: Leaving with unsaved changes

- **WHEN** the user edits a cell and navigates back to the list without saving
- **THEN** the panel asks for confirmation and stays on the detail if the user cancels

#### Scenario: Rejected save keeps the edits

- **WHEN** the user enters an invalid email and presses Save
- **THEN** the translated error is shown, the edits remain on screen and the persisted definition is
  unchanged

### Requirement: Order is changed by dragging

In the list, the user SHALL reorder the definitions of the entity, and the rows inside a
definition, by dragging a handle. In the detail, the row order is part of the definition and is
persisted by its Save. Each completed drag SHALL be persisted through the matching atomic reorder operation with
the complete ordered list; on failure the panel SHALL restore the previous order and show the error.
Rows SHALL NOT be dragged from one definition to another.

#### Scenario: Dragging a definition first

- **WHEN** the user drags the second definition above the first
- **THEN** the order is persisted and the rules of the dragged definition run first

#### Scenario: Failed reorder restores the order

- **WHEN** a row drag is rejected by the server
- **THEN** the rows return to their previous order and the error is shown

### Requirement: The panel honors the two permissions

The panel SHALL be reachable through one navigation entry "Reglas" in the automation group, shown
only to accounts holding `automation.rulesEngineDefinition.access`. Structure controls (name,
columns, allowed values, new and deleted definitions, definition drag) SHALL be available only with
`automation.rulesEngineDefinition.update`; row controls (cells, active flag, "stops here" flag, new
and deleted rows, row drag) only with `automation.rulesEngineDefinitionRow.update`. Without either,
the panel SHALL be read-only. The navigation SHALL no longer offer rules, conditions, actions,
mailboxes or destination codes. Every text specific to the panel SHALL be translated in the
automation translation scope; generic texts (cancel, delete, saved) reuse the global keys.

#### Scenario: Rows-only editor

- **WHEN** an account holding only the rows permission opens a definition
- **THEN** it can edit cells and rows but the column, name and definition-order controls are
  disabled

#### Scenario: Structure-only editor cannot flag a row

- **WHEN** an account holding only the structure permission opens a definition
- **THEN** the "stops here" switch of every row is disabled

#### Scenario: Navigation entry

- **WHEN** an account with access opens the sidebar
- **THEN** it sees "Reglas" and no entry for rules, conditions, actions, mailboxes or destination
  codes

### Requirement: A row can be flagged to stop the evaluation

The detail screen SHALL offer, for every row, a "stops here" switch next to its active switch. A new
row SHALL start with the switch off, and a stored row SHALL show its persisted flag. Toggling the
switch SHALL mark the definition as changed, so Save submits it and leaving asks for confirmation,
and Save SHALL send the flag of every row. The switch SHALL carry an accessible label naming the row
position, and every text it uses SHALL be translated in the automation translation scope.

#### Scenario: Flagging a row and saving

- **WHEN** the user turns on the "stops here" switch of the second row and presses Save
- **THEN** the save sends that row with the stop flag on and every other row with it off, and the
  list shows the second row as stopping the evaluation

#### Scenario: A new row starts unflagged

- **WHEN** the user adds a row
- **THEN** its "stops here" switch is off

#### Scenario: Toggling the flag is an unsaved change

- **WHEN** the user toggles the "stops here" switch of a stored row and navigates back without saving
- **THEN** the panel asks for confirmation

### Requirement: The decision record is listed with what decided and when

The automation admin SHALL offer a list of the rules-engine decisions, one row per decision, showing
its date and time, its entity, its item id, the account that caused it and the names of the rules
that matched, in evaluation order. A decision recorded with no account SHALL show an empty account,
and one where no rule matched SHALL show no rule names. It reads the record kept per
BR-AUTOMATION-RULES-ENGINE-035.

#### Scenario: A decision with two matched rules

- **WHEN** a decision of entity `FixtureStatefulItem`, item `I-1`, account `ana@example.com` recorded
  rules R1 (matched), R2 (not matched) and R3 (matched)
- **THEN** its row shows its date and time, `FixtureStatefulItem`, `I-1`, `ana@example.com` and the
  matched rules `R1, R3`

#### Scenario: A decision the system caused with no rule matched

- **WHEN** a decision was recorded with no account and every evaluated rule not matched
- **THEN** its row shows an empty account and no matched rule

### Requirement: The decision list is filtered by entity and by item

The list SHALL let the user filter decisions by entity, choosing one or more entities from the
rules-engine entity catalog, and by item, matching the item id exactly. The two filters SHALL combine.
An item value that is not a complete item id SHALL show an empty list, never a server error.

#### Scenario: Filtering by entity

- **WHEN** the user filters by the entity `FixtureStatefulItem`
- **THEN** only decisions of that entity are listed

#### Scenario: Filtering by item

- **WHEN** the user filters by the item id of one item evaluated three times
- **THEN** exactly its three decisions are listed

#### Scenario: A partial item id

- **WHEN** the user filters by the first eight characters of an item id
- **THEN** the list is empty and no error is shown

### Requirement: The decision detail shows the decision and its facts

Selecting a decision in the list SHALL open its detail screen, which has its own address. The detail
SHALL show the date and time, entity, item id and account of the decision, and every fact recorded
for the step as a field code with its value. A fact stored as null SHALL be shown as having no value,
and a list value SHALL be shown with all its elements.

#### Scenario: Opening a decision

- **WHEN** the user selects the view action of a decision in the list
- **THEN** its detail opens at an address that identifies the decision, and reloading that address
  shows the same decision

#### Scenario: Reading the facts

- **WHEN** the decision recorded the facts `CODE` = `B-2` and `CHANNEL` = null
- **THEN** the detail lists `CODE` with `B-2` and `CHANNEL` as having no value

### Requirement: The decision detail explains every evaluated rule

The detail SHALL list every rule the decision recorded, matched or not, in the recorded order, each
with its name, its priority and whether it matched; the rule the evaluation stopped at SHALL be
marked. Each rule SHALL list its conditions with field, operator, operand (the value, or the values
of a list operator), the fact it read (or "not resolved" when the field is absent from the facts),
outcome and error message. The detail SHALL show the recorded copy as stored.

#### Scenario: A rule that did not hold

- **WHEN** the decision recorded rule R as not matched with the condition `CODE EQUALS "A-1"`, outcome
  not held, and the fact `CODE` = `B-2`
- **THEN** the detail shows R as not matched and its condition with field `CODE`, operator `EQUALS`,
  operand `A-1`, fact `B-2` and outcome "not held"

#### Scenario: A condition that failed

- **WHEN** a condition was recorded with outcome error and an error message, and its field is absent
  from the facts
- **THEN** the detail shows the outcome "error", the error message and the fact as not resolved

#### Scenario: The rule that stopped the evaluation

- **WHEN** the decision recorded that the evaluation stopped at rule R2
- **THEN** R2 is marked as the rule where the evaluation stopped, and no other rule is

#### Scenario: A rule edited after the decision

- **WHEN** a rule recorded in a decision was later renamed
- **THEN** the detail shows the name the decision recorded

### Requirement: The decision detail shows the actions of each rule

For each rule the detail SHALL list the actions the decision recorded for it, in their recorded
order, each with its action type, its parameters as name and value, its status (succeeded, failed or
excluded) and its error message. A rule with no recorded action SHALL show that it has none.

#### Scenario: A failed and an excluded action

- **WHEN** a matched rule recorded a `HOLD` action as failed with an error message and an `APPROVE`
  action as excluded with `ACTION_EXCLUDED`
- **THEN** the detail shows `HOLD` as failed with its message and `APPROVE` as excluded with its
  message

#### Scenario: A rule that did not match

- **WHEN** a rule was recorded as not matched with no actions
- **THEN** the detail shows that the rule has no actions

### Requirement: The decision screens are read-only and honor the decision permissions

The list and the detail SHALL offer no control to create, edit or delete a decision. The list SHALL be
reachable through one navigation entry in the rules-engine group of the automation navigation, shown
only to accounts holding `automation.rulesEngineDecision.access`; the data SHALL be read through the
API, which requires `automation.rulesEngineDecision.get`. Every text of the screens SHALL be translated
in the automation scope; generic texts reuse the global keys.

#### Scenario: No write control

- **WHEN** an account with access opens the list and a decision detail
- **THEN** neither screen shows a create, edit, delete or save control

#### Scenario: Navigation entry

- **WHEN** an account holding `automation.rulesEngineDecision.access` opens the sidebar
- **THEN** it sees the decisions entry in the rules-engine group, and an account without that
  permission does not

#### Scenario: Data without the read permission

- **WHEN** an account without `automation.rulesEngineDecision.get` opens the list address
- **THEN** the API refuses the read and no decision is shown
