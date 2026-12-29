# Spec delta

## ADDED Requirements

### Requirement: A created task is published before its number is shown

The system SHALL offer `pnpm backlog:create`, which accepts the fields of `backlog task create`. It SHALL
create the task in the main checkout over the current `origin/main`, publish it on `main` with a commit of
its own, and show its number only after the remote accepted it.

The subtasks that a dispatched worker creates SHALL be published by the same command.

#### Scenario: The number shown is final

- **WHEN** a person runs `pnpm backlog:create "Export orders" --ac "The file has a header"`
- **THEN** the task is on `origin/main` when the command shows its number

#### Scenario: Several creations on one machine

- **WHEN** several creations run at once on one machine, or during a pass of the dispatcher
- **THEN** they wait for their turn and each one publishes its task

#### Scenario: The command runs in a worktree

- **WHEN** the command runs from a worktree
- **THEN** the task is created in the main checkout and the worktree does not change

#### Scenario: A worker creates a subtask

- **WHEN** a dispatched worker creates a subtask through its wrapper
- **THEN** the subtask is on `origin/main` when the wrapper shows its number, and a failure to publish it is
  a failure of the wrapper

#### Scenario: A draft has no number to publish

- **WHEN** the command receives a request for a draft
- **THEN** it exits with an error and leaves no draft

### Requirement: A creation that loses the race or fails leaves no trace

When the remote rejects the push because another clone published first, the command SHALL undo its commit,
delete its file and create the task again over the updated `main`, up to a fixed bound. It SHALL never
renumber a task. On any failure it SHALL exit with an error that says that the task was not created and
gives the cause, and SHALL leave neither the file nor the commit of the task.

#### Scenario: Two clones create at once

- **WHEN** two clones of the same remote create a task at the same time
- **THEN** both tasks end on `origin/main` with different numbers, and each command showed the number that
  its task has there

#### Scenario: The task cannot be published

- **WHEN** there is no network, the remote refuses the push, or every attempt is rejected
- **THEN** the command exits with an error that says that the task was not created, and the main checkout has
  neither its file nor its commit

### Requirement: A creation never drops the commit of a person

When a creation is undone, the command SHALL NOT drop a commit that a person made on top of its own. In that
case it SHALL exit with an error that names the commit and the file that are left, and SHALL NOT say that the
task was not created.

#### Scenario: A person commits while the push fails

- **WHEN** a person commits in the main checkout during the push of a creation, and that push fails
- **THEN** the commit of the person stays, and the command exits with an error that names what is left

### Requirement: A new task is assigned only when the person says to whom

The orchestrator SHALL create the task already assigned when the person says who it is for, with the id of
an entry in `.backlog/team.yaml`. When the person does not say it, the orchestrator SHALL leave the task
unassigned and SHALL NOT ask: the team assigns it later.

#### Scenario: The person names the developer

- **WHEN** a person asks for a task for Ana, whose id in the roster is `ana`
- **THEN** the task is created with assignee `@ana`

#### Scenario: The person names nobody

- **WHEN** a person asks for a task and does not say who it is for
- **THEN** the task is created with no assignee and the orchestrator does not ask

### Requirement: A task of another developer is not edited

The orchestrator SHALL NOT edit a task assigned to another developer, not even with a comment, because every
task file has one writer. It SHALL tell the person what to communicate to the assignee. A reassignment that
the person approved is the only exception.

#### Scenario: Something must be noted on a colleague's task

- **WHEN** the work uncovers a fact that affects a task assigned to another developer
- **THEN** the orchestrator leaves that task unchanged and tells the person what to say to its assignee

## MODIFIED Requirements

### Requirement: Dependency detection at task creation

The system SHALL have the orchestrator, when it creates a task, compare the files the new task
declares with the files declared by every open task — `To Do`, `Queued`, `In Progress` and
`Blocked` — and propose a dependency for each overlap it finds, with one line of evidence per link.
The comparison covers three levels: the same file; a declared directory that contains a declared
file; and an overlap of effect, where one task changes what another task's output is derived from
(a generator change against a task that regenerates its output).

Detection is a judgement step of the orchestrator and not a dispatcher guard: a declared directory
as wide as a whole application tree overlaps with almost every task, so a mechanical refusal would
block tasks that are genuinely parallel.

The direction of a proposed link follows what can still be edited. A task in `Queued` or
`In Progress` has its dependencies frozen, so the dependency is declared on the new task. When the
order has to be the inverse, the need is recorded as a comment on the frozen task, unless it is assigned
to another developer: then the orchestrator tells the person what to say to that developer.

#### Scenario: Two tasks over the same file get a proposed dependency

- **WHEN** the orchestrator creates a task that declares a file another open task also declares
- **THEN** it proposes a dependency between them and states the shared file as the evidence

#### Scenario: A declared directory that contains the file counts as an overlap

- **WHEN** an open task declares a directory and the new task declares a file under it
- **THEN** the orchestrator proposes a dependency, naming the directory and the file

#### Scenario: The other task is frozen

- **WHEN** the overlapping task is `In Progress` and the new task has to run after it
- **THEN** the dependency is declared on the new task, and the frozen task is not edited

#### Scenario: The frozen task should run second

- **WHEN** the overlapping task is `In Progress`, would have to wait for the new task, and is not assigned
  to another developer
- **THEN** the orchestrator records the need as a comment on the frozen task, since its
  dependencies can no longer be edited

#### Scenario: The frozen task belongs to another developer

- **WHEN** the overlapping task that should run second is assigned to another developer
- **THEN** the orchestrator writes nothing on it and tells the person what to communicate to its assignee
