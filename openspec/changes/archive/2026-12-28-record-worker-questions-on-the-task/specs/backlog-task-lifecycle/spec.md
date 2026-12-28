## ADDED Requirements

### Requirement: A doubt left open in a session is a question of the task

The system SHALL instruct an interactive session to record as a question of the task every doubt about it
that the session leaves open, and SHALL NOT let the session treat the task as ready while a question has no
answer: it neither moves the task to `Queued` nor opens its pull request. A doubt that the person answers in
the conversation is not recorded. This is an instruction to the AI; in the queue, the dispatcher enforces it.

#### Scenario: A doubt that another person must answer

- **WHEN** a session prepares a task and a doubt about it stays open at the end
- **THEN** the task carries that doubt as a question and stays out of `Queued`

#### Scenario: Starting a task with an open question

- **WHEN** a person asks to work a task that has an unanswered question
- **THEN** the session shows the question and resolves it with the person before any work, and records the
  answer on the task
