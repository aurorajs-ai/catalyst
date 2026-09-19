## MODIFIED Requirements

### Requirement: Task label taxonomy and required fields

The system SHALL require every backlog task to carry the labels `tier:minor|medium|complex`,
`lane:local|frontier`, `path:direct|sdd`, `mode:headless|supervised`, and `bc:<context>`, plus the
fields files to touch, acceptance criteria, Definition of Done, a scoped test command, and an
"allowed new artifacts" field that defaults to none.

The `mode` label declares whether the task may be executed by a dispatched worker with no person
present (`headless`) or must be worked in a session with a person (`supervised`). The value is
declared by whoever creates the task and is never inferred from the other labels: a task with no
`mode` label has an incomplete triage, it does not default to either value.

#### Scenario: Task created without the required labels is incomplete

- **WHEN** the orchestrator creates a task via the `catalyst-backlog` skill
- **THEN** the task carries `tier`, `lane`, `path`, `mode`, and `bc` labels, and the
  files-to-touch, AC, DoD, test-command, and allowed-new-artifacts fields, with
  allowed-new-artifacts empty unless the task explicitly declares one

#### Scenario: Complex task always lands on the frontier lane

- **WHEN** a task carries `tier:complex`
- **THEN** its `lane` label is `frontier`, regardless of which lane it is later queued against

#### Scenario: A worker-created subtask without a mode is refused

- **WHEN** a dispatched worker creates a subtask through the dispatcher's wrapper and its labels
  carry no `mode`, or more than one
- **THEN** the wrapper refuses the subtask before anything reaches the board, as it does for a
  missing `tier`, `lane`, `path` or `bc`

## ADDED Requirements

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
`In Progress` has its dependencies frozen, so the dependency is declared on the new task; when the
order has to be the inverse, the need is recorded as a comment on the frozen task instead.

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

- **WHEN** the overlapping task is `In Progress` and would have to wait for the new task
- **THEN** the orchestrator records the need as a comment on the frozen task, since its
  dependencies can no longer be edited

### Requirement: Supervised-mode floor at task creation

The system SHALL have the orchestrator, when it creates a task, label it `mode:supervised` whenever
the files the task declares reach a path the dispatcher refuses on both lanes, and tell the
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
