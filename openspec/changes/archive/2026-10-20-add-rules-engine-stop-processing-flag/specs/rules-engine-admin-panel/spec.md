## ADDED Requirements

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

## MODIFIED Requirements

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
