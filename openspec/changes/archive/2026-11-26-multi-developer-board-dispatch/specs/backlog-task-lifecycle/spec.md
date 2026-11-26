## ADDED Requirements

### Requirement: A queued or worked task carries exactly one assignee from the roster

The system SHALL require a task to carry exactly one assignee, `@<id>` of an entry in
`.backlog/team.yaml`, when it enters `Queued` or `In Progress`. When a session starts working a named
task, the orchestrator SHALL set it to `In Progress` and its assignee to the machine identity in one
edit. A missing or unknown identity SHALL stop the session start with a visible error.

#### Scenario: Working a task in a session assigns it to this machine

- **WHEN** a person on a machine whose identity is `ana` names a `To Do` task to work it now
- **THEN** the orchestrator sets the task to `In Progress` with assignee `@ana`, so the merged-PR
  sweep of that machine closes it

#### Scenario: A session on a machine with no identity does not start the task

- **WHEN** a person names a task to work it and `.backlog/.dispatch/assignee` is missing from the
  main checkout
- **THEN** the orchestrator reports the missing identity and how to declare it, and changes no task
  state

#### Scenario: A task assigned to another developer is not taken over

- **WHEN** a person names a `To Do` task assigned to another developer of the roster
- **THEN** the orchestrator reports the current assignee and asks before reassigning it, and
  changes no task state until the person answers

#### Scenario: A task with two assignees cannot be queued

- **WHEN** a task carrying two assignees is moved to `Queued`
- **THEN** the dispatcher moves it to `Blocked` naming both, since one task has one developer
