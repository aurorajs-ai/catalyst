# Delta: backlog-task-lifecycle

## MODIFIED Requirements

### Requirement: Supervised-mode floor at task creation

The system SHALL have the orchestrator, when it creates a task, label it `mode:supervised` whenever
the files the task declares reach a path the dispatcher refuses, and tell the
developer so in one line that names the path. Those paths are the dispatcher's own lists — the
supervised-only paths, the hard slot-executed paths and basenames, any path with a `.claude`
segment, and the packager's mirror output — and the floor refers to them rather than keeping a
copy. Above this floor the mode is a decision the developer and the orchestrator take together
while decomposing the work; the orchestrator raises the signals that argue for a person, and it
does not apply them on its own.

#### Scenario: A task that touches the framework is born supervised

- **WHEN** the orchestrator creates a task whose declared files include `packages/core-back/`
- **THEN** the task carries `mode:supervised`, and the orchestrator states to the developer that it
  is supervised because of that path

#### Scenario: A signal is raised, not applied

- **WHEN** a task declares no refused path but one of its acceptance criteria needs a person to
  review screens by eye
- **THEN** the orchestrator points that out and proposes `mode:supervised`, and the developer
  decides the value

## ADDED Requirements

### Requirement: Task labels and required fields

The system SHALL require every backlog task to carry the labels `tier:minor|medium|complex`,
`path:direct|sdd`, `mode:headless|supervised`, and `bc:<context>`, plus the
fields files to touch, acceptance criteria, Definition of Done, a scoped test command, and an
"allowed new artifacts" field that defaults to none.

The `mode` label declares whether the task may be executed by a dispatched worker with no person
present (`headless`) or must be worked in a session with a person (`supervised`). The value is
declared by whoever creates the task and is never inferred from the other labels: a task with no
`mode` label has an incomplete triage, it does not default to either value.

#### Scenario: Task created without the required labels is incomplete

- **WHEN** the orchestrator creates a task via the `catalyst-backlog` skill
- **THEN** the task carries `tier`, `path`, `mode`, and `bc` labels, and the
  files-to-touch, AC, DoD, test-command, and allowed-new-artifacts fields, with
  allowed-new-artifacts empty unless the task explicitly declares one

#### Scenario: A worker-created subtask without a mode is refused

- **WHEN** a dispatched worker creates a subtask through the dispatcher's wrapper and its labels
  carry no `mode`, or more than one
- **THEN** the wrapper refuses the subtask before anything reaches the board, as it does for a
  missing `tier`, `path` or `bc`

#### Scenario: A lane label is not part of the taxonomy

- **WHEN** a task is created after the lanes were removed
- **THEN** it carries no `lane:` label, and a task that still has one from before is as valid as before

## REMOVED Requirements

### Requirement: Task label taxonomy and required fields

**Reason**: The `lane:` label ended.

**Migration**: See "Task labels and required fields", which keeps the rest of the text.
