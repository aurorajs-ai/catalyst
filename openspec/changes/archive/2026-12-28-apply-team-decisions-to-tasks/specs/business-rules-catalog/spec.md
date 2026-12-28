# Spec Delta

## ADDED Requirements

### Requirement: A rule born from a decision cites it as its origin

When a business rule comes from a project decision, its `Origen` field SHALL name the decision id, next to the
change or task that implemented it. The format of the catalog SHALL NOT change, and the rule SHALL NOT copy the
reason that the decision holds.

#### Scenario: Promoting a rule whose task links a decision

- **WHEN** a rule is promoted from a change whose Backlog task links the decision it comes from
- **THEN** its `Origen` holds the path of the archived change and the decision id

#### Scenario: The catalog still validates

- **WHEN** a rule cites a decision in `Origen`
- **THEN** the validation of the catalog reports no error and no warning for it
