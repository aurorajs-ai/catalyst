## ADDED Requirements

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
