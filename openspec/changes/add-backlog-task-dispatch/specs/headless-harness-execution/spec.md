# headless-harness-execution Specification

## Purpose

Defines how the Aurora Catalyst harness behaves with no human present: the executor's reduced
contract on the local lane, the headless orchestrator's automatic behavior on the frontier lane,
and the invariant that any gate normally requiring a human decision ends in `Blocked` with the
open question, never in an assumed answer.

## ADDED Requirements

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
`backlog` CLI, and to never invoke `git` or an install command directly.

#### Scenario: A denied action stops the executor

- **WHEN** a local-lane executor's action is denied by its tool or file allowlist
- **THEN** it stops and reports `needs-guidance` instead of retrying with a different approach

#### Scenario: Plan and evidence go through the backlog CLI

- **WHEN** a local-lane executor records its plan, notes, or acceptance-criteria evidence
- **THEN** it writes them through the `backlog` CLI, not by editing task files directly or
  invoking `git`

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

- **WHEN** a headless orchestrator begins SDD execution (`opsx:explore`/`opsx:propose`/
  `opsx:apply`) on a dispatched task
- **THEN** it proceeds directly in automatic mode without prompting for interactive-vs-automatic

### Requirement: Worktree Gate satisfied by the slot

The system SHALL treat the headless orchestrator's dispatcher-acquired worktree slot as already
satisfying the Worktree Gate, so the headless orchestrator never asks whether to create an
isolated workspace.

#### Scenario: Headless execution never proposes a worktree

- **WHEN** a headless orchestrator reaches the point in Medium/Complex work where an interactive
  session would offer a worktree
- **THEN** it proceeds directly, since the dispatcher's slot already is that isolated workspace

### Requirement: Headless orchestrator launch configuration

The system SHALL launch the headless orchestrator with `dontAsk` permission mode scoped to the
project's allowlist, a `--max-turns` cap, a `--max-budget-usd` cap, and a wall-clock timeout.

#### Scenario: A frontier launch carries all four bounds

- **WHEN** the dispatcher launches a frontier-lane headless orchestrator
- **THEN** the launch sets `dontAsk` with the project allowlist, `--max-turns`,
  `--max-budget-usd`, and a timeout together

### Requirement: Every human-required gate ends in Blocked with the question

The system SHALL end headless execution in `Blocked`, with the open question written in the task,
whenever it reaches a gate that an interactive session would put to a human: an ambiguous Intent
Gate, an Architectural Artifact Gate for an artifact the task did not declare, a judgment-day
verdict of ESCALATED, an unresolved `needs-guidance` escalation, or a `business-rules:promote`
decision the tool cannot make on its own.

#### Scenario: Intent ambiguity blocks instead of guessing

- **WHEN** a headless orchestrator's Intent Gate finds the task's request ambiguous in a way that
  would change scope or acceptance criteria
- **THEN** it moves the task to `Blocked` with the ambiguity written as the open question, instead
  of guessing an interpretation

#### Scenario: An undeclared artifact blocks instead of creating it

- **WHEN** headless execution determines it needs an architectural artifact the task did not list
  under allowed new artifacts
- **THEN** it moves the task to `Blocked` describing the needed artifact and its justification,
  and does not create it

#### Scenario: judgment-day ESCALATED blocks the task

- **WHEN** a headless `judgment-day` review returns an ESCALATED verdict
- **THEN** the task moves to `Blocked` with the escalation reason, rather than the orchestrator
  choosing a resolution on its own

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

The system SHALL require TDD and a Sonnet review for any dispatched Minor task, even though the
interactive tier table would normally skip both for Minor work, because a weaker model executes
it unattended.

#### Scenario: A local-lane Minor task still gets TDD and review

- **WHEN** a `tier:minor` task is dispatched to the local lane
- **THEN** its execution follows TDD and its dispatch close includes the local lane's Sonnet
  reviewer, despite Minor normally skipping both gates in an interactive session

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
