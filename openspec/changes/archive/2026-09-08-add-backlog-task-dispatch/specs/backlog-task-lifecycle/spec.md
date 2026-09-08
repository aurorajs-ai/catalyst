# backlog-task-lifecycle Specification

## Purpose

Defines what an Aurora Catalyst backlog task is, which fields and labels it carries, the five
states it moves through, and the rules that decide when a task is created, how it is worked from
the board, and how a decomposed task's parent state is derived from its children.

## ADDED Requirements

### Requirement: Task label taxonomy and required fields

The system SHALL require every backlog task to carry the labels `tier:minor|medium|complex`,
`lane:local|frontier`, `path:direct|sdd`, and `bc:<context>`, plus the fields files to touch,
acceptance criteria, Definition of Done, a scoped test command, and an "allowed new artifacts"
field that defaults to none.

#### Scenario: Task created without the required labels is incomplete

- **WHEN** the orchestrator creates a task via the `catalyst-backlog` skill
- **THEN** the task carries `tier`, `lane`, `path`, and `bc` labels, and the files-to-touch, AC,
  DoD, test-command, and allowed-new-artifacts fields, with allowed-new-artifacts empty unless the
  task explicitly declares one

#### Scenario: Complex task always lands on the frontier lane

- **WHEN** a task carries `tier:complex`
- **THEN** its `lane` label is `frontier`, regardless of which lane it is later queued against

### Requirement: Five-state lifecycle

The system SHALL define exactly five task states — `To Do`, `Queued`, `In Progress`, `Done`, and
`Blocked` — with no `Review` state; `Done` means the task's PR has merged, and `Blocked` means the
task is stopped pending a human decision.

#### Scenario: A merged PR marks the task Done

- **WHEN** a task's PR merges to `main` or to its parent's branch
- **THEN** the task's state becomes `Done`

#### Scenario: Blocked always means a human is needed

- **WHEN** a task enters `Blocked`
- **THEN** its comment states the cause and the question a person must answer before it can move
  again

### Requirement: Task creation rule by tier

The system SHALL execute a Minor request immediately without creating a task, and SHALL always
create a task in `To Do` for Medium and Complex requests, created by the orchestrator via the
`catalyst-backlog` skill; a Minor request only becomes a task when the user asks to defer it.

#### Scenario: Minor request executes without a task

- **WHEN** the orchestrator classifies a request as Minor and the user does not ask to defer it
- **THEN** the orchestrator executes it directly and no backlog task is created

#### Scenario: Medium or Complex always creates a task

- **WHEN** the orchestrator classifies a request as Medium or Complex
- **THEN** the orchestrator creates a task in `To Do` before any code changes, regardless of who
  will work it

#### Scenario: Deferred Minor becomes a task

- **WHEN** the user asks to defer a Minor request instead of executing it now
- **THEN** the orchestrator creates a task in `To Do` for it

### Requirement: Two ways to work a To Do task from the board

The system SHALL let a person move a `To Do` task to `Queued` for a worker to do it whole
(proposal, design, and code reviewed together in one PR), or work it in a session by naming it in
a prompt, which sets it to `In Progress` and follows the interactive harness flow.

#### Scenario: Queueing a task hands it to a worker

- **WHEN** a person moves a `To Do` task to `Queued`
- **THEN** the dispatcher later picks it up and a worker produces proposal, design, and code
  together for one PR

#### Scenario: Naming a task in a prompt never queues it

- **WHEN** a person opens a session naming an existing `To Do` task (for example "trabajemos
  AU-12")
- **THEN** the orchestrator sets the task to `In Progress` directly; the task's state never passes
  through `Queued`

### Requirement: Entrada-de-prompt gate

The system SHALL treat a prompt as entering a task's session only when it both names an existing
task and expresses intent to work it now; a question about the task, or a name that does not
resolve to an existing task, MUST NOT change the task's state.

#### Scenario: Intent to work the task changes its state

- **WHEN** a prompt names an existing task id and expresses intent to work it ("trabajemos",
  "continúa", "haz")
- **THEN** the gate resolves to the harness session and the task moves to `In Progress`

#### Scenario: A question about the task changes nothing

- **WHEN** a prompt names an existing task id but only asks about it (a conversational question,
  no instruction to act)
- **THEN** the task's state is unchanged and no session gate fires

### Requirement: Session pre-check before starting a named task

The system SHALL warn and refuse to start a session on a task that is already `Done`, already
`Blocked`, or already `In Progress` under a live lock, instead of silently reusing or overwriting
its state.

#### Scenario: Starting a Done task warns instead of restarting

- **WHEN** a person names a task that is already `Done`
- **THEN** the orchestrator warns that the task is already done and does not start a new session
  against it

#### Scenario: Starting a locked In Progress task warns

- **WHEN** a person names a task that is `In Progress` with a live lock held by another worker
- **THEN** the orchestrator warns about the live lock and does not start a competing session

### Requirement: Subtask creation

The system SHALL let a task declare subtasks via `--parent` and `--depends-on`, each subtask born
in `To Do`, branching from its parent's branch, and opening its PR against the parent's branch
rather than against `main`.

#### Scenario: A subtask is created against its parent

- **WHEN** the orchestrator creates a subtask with `--parent AU-12`
- **THEN** the subtask starts in `To Do`, its branch is created from the parent task's branch, and
  its eventual PR targets the parent's branch

### Requirement: Derived parent state

The system SHALL compute a parent task's state from its children by this precedence, applied
recursively to grandchildren: any child `Blocked` makes the parent `Blocked`; any child `Queued`
or `In Progress`, or a mix of `Done` and `To Do` children, makes the parent `In Progress`; all
children `Done` together with the parent's own PR merged makes the parent `Done`; all children
`To Do` makes the parent `To Do`. The system SHALL recompute this on every child state change, on
subtask creation, and on every reconciler pass.

#### Scenario: One Blocked child blocks the parent

- **WHEN** any child of a parent task is `Blocked`, regardless of the other children's states
- **THEN** the parent's derived state is `Blocked`

#### Scenario: Mixed Done and To Do children mean In Progress

- **WHEN** a parent's children are some `Done` and some `To Do`, with none `Blocked`, `Queued`, or
  `In Progress`
- **THEN** the parent's derived state is `In Progress`

#### Scenario: Subtask creation triggers recomputation

- **WHEN** the orchestrator creates a new subtask under an existing parent
- **THEN** the parent's derived state is recomputed immediately, since `onStatusChange` does not
  fire on task creation

### Requirement: Reopening a Done parent

The system SHALL reopen a `Done` parent task when a new child task is added under it after all
prior children had reached `Done`.

#### Scenario: A late subtask reopens the parent

- **WHEN** a new child task is created under a parent that is currently `Done`
- **THEN** the parent's derived state moves out of `Done` per the derivation rule

### Requirement: PRD planning loop

The system SHALL, for a request larger than one change, create a backlog document and milestone
with the user, decompose it into pieces where every piece becomes a task in `To Do` linked to the
milestone — including Minor pieces — record dependencies between pieces with `--depends-on`, and
have the human review the full decomposition before work begins.

#### Scenario: Every decomposed piece becomes a task

- **WHEN** a PRD is decomposed into candidate pieces, including a piece classified as Minor
- **THEN** each piece becomes its own task in `To Do` linked to the milestone, not just the
  Medium/Complex pieces

#### Scenario: Dependencies are recorded before queueing

- **WHEN** one decomposed piece depends on another finishing first
- **THEN** the dependent task's `--depends-on` field records that dependency before either task is
  queued

### Requirement: Worker-proposed triage correction

The system SHALL let a worker that finds a task's tier label incorrect move the task to `Blocked`
proposing the corrected label, rather than silently reclassifying or executing under the wrong
tier; in an interactive session, the orchestrator SHALL instead correct the label with the user
directly.

#### Scenario: A dispatched worker finds the wrong tier

- **WHEN** a worker determines mid-execution that a queued task's tier does not match its actual
  scope
- **THEN** the worker moves the task to `Blocked` with a comment proposing the correct tier, and
  does not execute under the original label

#### Scenario: A session corrects the tier without Blocked

- **WHEN** the orchestrator, working a named task in an interactive session, determines the
  tier is wrong
- **THEN** it corrects the label with the user in conversation instead of moving the task to
  `Blocked`
