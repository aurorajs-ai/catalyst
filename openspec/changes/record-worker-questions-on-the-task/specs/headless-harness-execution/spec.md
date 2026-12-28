## MODIFIED Requirements

### Requirement: Every human-required gate ends in Blocked with the question

The system SHALL end a headless run by recording each open question on its task, through the worker's board
wrapper, and then reporting `status: needs-guidance`,
whenever it reaches a gate that an interactive session would put to a human — an ambiguous Intent
Gate, an Architectural Artifact Gate for an artifact the task did not declare, a judgment-day
verdict of ESCALATED, an unresolved `needs-guidance` escalation, a `business-rules:promote`
decision the tool cannot make on its own, or a split into subtasks that a person must review — and the
dispatcher's close SHALL move that task to
`Blocked`. Each recorded question SHALL carry what the person needs to answer it: the question, what led to
it and the worker's best hypothesis. The orchestrator never writes the status itself: the
close re-reads it and fails any attempt whose status moved.

#### Scenario: Intent ambiguity ends the run instead of guessing

- **WHEN** a headless orchestrator's Intent Gate finds the task's request ambiguous in a way that
  would change scope or acceptance criteria
- **THEN** it records the ambiguity as a question of the task and reports `status: needs-guidance`, instead
  of guessing an interpretation, and the dispatcher's close moves the task to `Blocked`

#### Scenario: An undeclared artifact ends the run instead of being created

- **WHEN** headless execution determines it needs an architectural artifact the task did not list
  under allowed new artifacts
- **THEN** it records a question that describes the needed artifact and its justification, does not create
  it, reports `status: needs-guidance`, and the dispatcher's close moves the task to `Blocked`

#### Scenario: judgment-day ESCALATED ends the run

- **WHEN** a headless `judgment-day` review returns an ESCALATED verdict
- **THEN** the orchestrator records the escalation reason as a question and reports
  `status: needs-guidance` rather than choosing a resolution on its own, and the dispatcher's close moves
  the task to `Blocked`

#### Scenario: Two doubts are two questions

- **WHEN** a headless run stops with two independent doubts
- **THEN** the task carries two questions, so that a person can answer each one
