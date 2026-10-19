## MODIFIED Requirements

### Requirement: A definition is edited on its own detail screen with typed controls

Creating a definition, or selecting one in the list, SHALL open its detail screen, which has its own
address. The detail SHALL show the structure (the name, the condition columns and the action
columns) apart from the rules (the rows). Condition columns SHALL be grouped before action columns
and SHALL NOT be interleaved with them: the order of condition columns has no effect on evaluation,
and the order of action columns is the order in which a row runs its actions. The detail SHALL let
the user set the name, add, remove and order condition and action columns, set a condition column's
allowed values, and add, edit, deactivate and remove rows. Each cell SHALL use a control typed by its
column: a text input for `TEXT`, a numeric input for `NUMBER`, a selection list when the column
declares allowed values or the field is `OPTIONS`, an asynchronous search for `REFERENCE`, a toggle
for an operator that takes no value, a list input (chips) for an operator that takes a list of
values, an email-list input for `EMAIL_LIST`, and, for an action cell, one typed control per declared
parameter. When the user changes a condition column's operator to one of a different `valueKind`
(`NONE`, `SINGLE` or `LIST`), the panel SHALL empty every cell of that column. The panel SHALL never
show or ask for JSON. A stored reference code SHALL be displayed with its label.

#### Scenario: Typed controls instead of JSON

- **WHEN** the user edits a row of a definition with columns `STATE EQUALS`, `FORWARD` and `HOLD`
- **THEN** the state is picked from a list of states, the recipients are typed as an email list and
  the days as a number, and no JSON text is shown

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
