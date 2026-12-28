# headless-harness-execution Specification

## Purpose

Defines how the Aurora Catalyst harness behaves with no human present: the executor's reduced
contract on the local lane, the headless orchestrator's automatic behavior on the frontier lane,
and the invariant that any gate normally requiring a human decision ends in `Blocked` with the
open question, never in an assumed answer.

## Requirements

### Requirement: Executor startup contract

The system SHALL start a local-lane executor with `--bare` (no hooks, no `CLAUDE.md`, no MCP), a
curated prompt containing the task, the dispatcher's precomputed hook outputs, injected skill
paths, and the delegation contract, an explicit allowlist of tools and files, `--effort medium`,
and a `--max-turns` cap.

#### Scenario: A local executor starts without project hooks or MCP

- **WHEN** the dispatcher launches a local-lane worker for a `tier:minor` task
- **THEN** the worker process runs with `--bare`, so no `CLAUDE.md`, hook, or MCP server loads,
  and its prompt instead carries the task, precomputed hook outputs, skill paths, and the
  delegation contract directly

#### Scenario: The executor is bounded by turns and effort

- **WHEN** a local-lane worker is launched
- **THEN** it runs with `--effort medium` and a `--max-turns` limit set on the launch

### Requirement: Executor conduct constraints

The system SHALL constrain a local-lane executor to touch only its declared files, to follow TDD
when the task requires it, to stop and return `needs-guidance` on any permission denial or doubt
rather than improvising, to write its plan, notes, and acceptance-criteria evidence through the
dispatcher's wrapper (`worker-edit.ts`), and to never invoke `git` or an install command directly.

#### Scenario: A denied action stops the executor

- **WHEN** a local-lane executor's action is denied by its tool or file allowlist
- **THEN** it stops and reports `needs-guidance` instead of retrying with a different approach

#### Scenario: Plan and evidence go through the dispatcher's wrapper

- **WHEN** a local-lane executor records its plan, notes, or acceptance-criteria evidence
- **THEN** it writes them through the dispatcher's wrapper (`worker-edit.ts`), the only board
  command it is granted — not through the `backlog` CLI, not by editing task files directly, and not
  by invoking `git`

### Requirement: Headless orchestrator entry

The system SHALL enter the headless orchestrator's session with a prompt naming the task
("trabajemos <id>"), the same deterministic form a person uses in an interactive session.

#### Scenario: A frontier worker enters by naming its task

- **WHEN** the dispatcher launches a frontier-lane worker for a queued task
- **THEN** its entry prompt is "trabajemos <id>", triggering the same Entrada-de-prompt gate an
  interactive session would use

### Requirement: Automatic SDD execution mode in headless

The system SHALL run the headless orchestrator's SDD workflow in automatic mode, skipping the
interactive-vs-automatic question that an interactive session asks.

#### Scenario: A headless SDD task never asks for a mode

- **WHEN** a headless orchestrator begins SDD execution (`/openspec-explore`/`/openspec-propose`/
  `/openspec-apply-change`) on a dispatched task
- **THEN** it proceeds directly in automatic mode without prompting for interactive-vs-automatic

### Requirement: Worktree Gate satisfied by the slot

The system SHALL treat the headless orchestrator's dispatcher-acquired worktree slot as already
satisfying the Worktree Gate, so the headless orchestrator never asks whether to create an
isolated workspace.

#### Scenario: Headless execution never creates a worktree of its own

- **WHEN** a headless orchestrator reaches the Worktree Gate for work of any tier
- **THEN** it proceeds directly, since the dispatcher's slot already is that isolated workspace

### Requirement: Headless orchestrator launch configuration

The system SHALL launch the headless orchestrator with `dontAsk` permission mode scoped to the
frontier lane's own explicit allowlist, a `--max-turns` cap, a `--max-budget-usd` cap, and a
wall-clock timeout.

#### Scenario: A frontier launch carries all four bounds

- **WHEN** the dispatcher launches a frontier-lane headless orchestrator
- **THEN** the launch sets `dontAsk` with the lane allowlist, `--max-turns`,
  `--max-budget-usd`, and a timeout together

#### Scenario: The allow list the loaded settings files bring is denied back out

- **WHEN** the dispatcher launches a frontier-lane headless orchestrator, which loads the user and
  project settings sources on purpose (it runs the full harness and needs their hooks and MCP setup)
  and never the local click-approval overlay
- **THEN** the launch emits a deny rule for every allow rule those loaded sources contribute and the
  lane's own allowlist does not grant, so that allowlist is the worker's whole allowance

#### Scenario: A loaded rule with no safe deny blocks the task before a slot is taken

- **WHEN** a loaded settings allow rule is broader than a rule the launch grants, or scopes a file
  tool the lane's allowlist does not cover — so denying it would revoke a granted rule and keeping
  it would widen the worker past what was reviewed
- **THEN** the dispatcher moves the task to `Blocked` naming both rules, before any worktree slot is
  taken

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

### Requirement: Automatic decomposition into subtasks

The system SHALL, when SDD execution determines a Complex task needs subtasks, create those
subtasks in `To Do` under the current task as parent; when running headless, it SHALL then move
the parent to `Blocked` with a comment asking a person to review the subtasks before queueing
them; when running in an interactive session, it SHALL instead return the parent to `To Do`
directly, since the human already approved the split in conversation.

#### Scenario: Headless decomposition blocks for review

- **WHEN** a headless orchestrator's SDD design phase splits a Complex task into subtasks
- **THEN** the subtasks are created in `To Do` under the parent, and the parent moves to
  `Blocked` asking a person to review the split before queueing it

#### Scenario: Session decomposition returns the parent to To Do

- **WHEN** an interactive session's SDD design phase splits a Complex task into subtasks with the
  user's approval already given in conversation
- **THEN** the subtasks are created in `To Do`, and the parent returns to `To Do` directly, without
  passing through `Blocked`

### Requirement: Dispatched-Minor exception to the tier table

The system SHALL require a Sonnet review for any dispatched Minor task, even though the interactive
tier table would normally skip it for Minor work, because a weaker model executes it unattended. TDD
is not part of the exception: it applies in any tier when the task changes the behavior of
hand-written code.

#### Scenario: A local-lane Minor task still gets a review

- **WHEN** a `tier:minor` task is dispatched to the local lane
- **THEN** its dispatch close includes the local lane's Sonnet reviewer, despite Minor normally
  skipping that gate in an interactive session

### Requirement: Security paths never dispatch to the local lane

The system SHALL never dispatch a task with a declared file under a security path to the local
lane, and SHALL verify this mechanically both before launch and against the real diff at close.

#### Scenario: A security-path file blocks local dispatch

- **WHEN** a `Queued` task on `lane:local` declares a file under a security path (for example
  `o-auth/`, `iam/`, a guard, or SOPS/env config)
- **THEN** the dispatcher moves the task to `Blocked` instead of dispatching it to the local lane

#### Scenario: The real diff is re-checked at close

- **WHEN** a local-lane dispatch's implementation touches a file under a security path that was
  not declared before launch
- **THEN** the close's mechanical verification catches it before the PR is opened

### Requirement: Sub-agent model resolution inside a worker

The system SHALL have sub-agents launched inside a worker share that worker's process server, and
SHALL resolve each sub-agent's model alias per the active lane's profile: on the frontier lane,
per the `catalyst-delegation` per-task model table; on the local lane, every alias resolves to the
lane's local model.

#### Scenario: A frontier worker's sub-agents follow the delegation table

- **WHEN** a frontier-lane headless orchestrator delegates an `explore` task to a sub-agent
- **THEN** the sub-agent's model alias resolves per the `catalyst-delegation` table (Sonnet for
  `explore`), sharing the worker's process server

#### Scenario: A local worker's sub-agents all resolve to the local model

- **WHEN** a local-lane executor delegates a sub-task to a sub-agent
- **THEN** every model alias the sub-agent would request resolves to the local lane's configured
  model, sharing the same process server

### Requirement: A dispatched run only suggests a decision

When a worker has a doubt whose answer may guide more than its task, the system SHALL have it say so in that
question and suggest a title for the decision. A dispatched run SHALL NOT create, accept or edit a decision.

#### Scenario: A doubt that affects more tasks

- **WHEN** a worker stops with a doubt whose answer may guide other tasks
- **THEN** its question carries the suggested title, and no decision exists until a person promotes the answer

#### Scenario: The person releases the task

- **WHEN** a person answers a question that suggests a decision
- **THEN** the release flow offers to turn that answer into a decision, and asks for a yes before accepting it
