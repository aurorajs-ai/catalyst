# backlog-task-lifecycle Specification

## Purpose

Defines what an Aurora Catalyst backlog task is, which fields and labels it carries, the five
states it moves through, and the rules that decide when a task is created, how it is worked from
the board, and how a decomposed task's parent state is derived from its children.

## Requirements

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
  T-12")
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

- **WHEN** the orchestrator creates a subtask with `--parent T-12`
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

### Requirement: A task of a bounded context closes with a review of its living catalogs

A task labelled `bc:<bc>` SHALL be created with the acceptance criterion «Procesos y reglas de negocio de
`<bc>` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios |
actualizados <ids>», one per `bc:` label. The criterion SHALL be ticked with its outcome before the pull
request is opened, on every path; on a dispatched attempt the existing acceptance gate SHALL refuse to
open the pull request while it is unticked.

#### Scenario: A task with two bounded contexts

- **WHEN** a task is created with the labels `bc:iam` and `bc:tools`
- **THEN** it carries one review criterion for `iam` and one for `tools`

#### Scenario: A dispatched attempt that skipped the review

- **WHEN** a dispatched attempt of a `bc:iam` task finishes with the review criterion unticked
- **THEN** the close does not open the pull request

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

### Requirement: Accepted decisions are consulted before asking about a new task

Before it asks the person anything about a task it prepares, the system SHALL read the titles of all the
accepted project decisions, open the ones related to the task, apply them, and link them to the task. It SHALL
link only decisions that the accepted list shows, and SHALL NOT ask again what one of them settles.

#### Scenario: The decision uses other words than the request

- **WHEN** an accepted decision says that amounts are stored in the currency («divisa») of the document and a
  person asks for a task about the «moneda» of an export
- **THEN** the task links that decision and the person is not asked which currency to use

#### Scenario: A decision that is only proposed

- **WHEN** the only related decision has the status proposed
- **THEN** the task does not link it, and the doubt is asked to the person

#### Scenario: The request contradicts an accepted decision

- **WHEN** the person asks for something that an accepted decision rules out
- **THEN** the system names the decision and asks whether to replace it or to change the request

### Requirement: An answer that guides more tasks is proposed as a decision

When an answer guides more than its own task, the system SHALL propose to the person to record it as a project
decision, and SHALL mark it accepted only after that person says yes to that decision. The title of a decision
SHALL state the whole agreement in one sentence. A choice for a single task stays in the questions of that task.

#### Scenario: The person accepts

- **WHEN** the person says yes to the proposed decision
- **THEN** the decision is accepted and, when it comes from a question of a task, linked to that answer

#### Scenario: The person does not answer the proposal

- **WHEN** the person gives no yes
- **THEN** no decision becomes accepted

#### Scenario: A choice for one task

- **WHEN** the answer only settles which columns one export has
- **THEN** no decision is proposed

### Requirement: Linked decisions are read before designing

The system SHALL read every decision linked to a task before it designs or changes anything for that task, in a
session and in a dispatched run, and SHALL treat an accepted one as settled.

#### Scenario: Starting a task with a linked decision

- **WHEN** a session or a worker starts a task that links an accepted decision
- **THEN** it reads the content of that decision before it proposes a design

### Requirement: Each kind of record has one responsibility

The documentation SHALL state, in one place that the related documents link to, what a project decision, a
business rule and a harness rule are each responsible for, how to choose between them, and what to do when a
decision contradicts an active rule.

#### Scenario: A reader starts from either rule catalog or from the board skill

- **WHEN** a person or an AI opens the README of the business rules, the README of the harness rules, or the
  skill of the board, the business rules or the harness rules
- **THEN** it finds the comparison or a link to it

#### Scenario: One agreement gives a decision and a rule

- **WHEN** an agreement is later met by the code
- **THEN** the documentation says that the decision keeps the reason, the rule keeps the invariant and its cases,
  and the rule cites the decision instead of copying it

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
