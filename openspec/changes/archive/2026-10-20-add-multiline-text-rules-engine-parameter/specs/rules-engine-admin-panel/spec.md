## MODIFIED Requirements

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
