# Spec Delta

## ADDED Requirements

### Requirement: A dispatched run only suggests a decision

When a worker has a doubt whose answer may guide more than its task, the system SHALL have it say so in that
question and suggest a title for the decision. A dispatched run SHALL NOT create, accept or edit a decision.

#### Scenario: A doubt that affects more tasks

- **WHEN** a worker stops with a doubt whose answer may guide other tasks
- **THEN** its question carries the suggested title, and no decision exists until a person promotes the answer

#### Scenario: The person releases the task

- **WHEN** a person answers a question that suggests a decision
- **THEN** the release flow offers to turn that answer into a decision, and asks for a yes before accepting it
