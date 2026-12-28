# Spec Delta

## ADDED Requirements

### Requirement: The board commit takes the project decisions

The system SHALL include in the board commit every change under `.backlog/decisions/`: a new decision, an
edited one and a removed one, whatever its status.

#### Scenario: A new decision reaches another clone

- **WHEN** a person records a decision in the main checkout and a pass runs there
- **THEN** the pass commits and pushes it, and another clone lists it after its own next pass

#### Scenario: An accepted decision does not stop the synchronization

- **WHEN** a decision that is already committed changes to accepted and a pass runs
- **THEN** the pass commits that change before the rebase and the synchronization finishes
