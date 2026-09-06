# backlog-task-dispatcher Specification

## Purpose

Defines the reconciler that turns a `Queued` backlog task into a running headless worker and, on
completion, into a merge-ready PR: its triggers, its maintenance and guard passes, how it acquires
a worktree slot and prepares a lane's launch, and how it closes a dispatch — on success or on
failure — while never taking a task out of `Blocked` on its own.

## ADDED Requirements

### Requirement: Three dispatch triggers

The system SHALL invoke the reconciler from exactly three triggers: the backlog's
`onStatusChange` callback, a recurring launchd timer, and a PR-merged signal obtained by polling
`gh`.

#### Scenario: A status change invokes the reconciler

- **WHEN** any backlog task's status changes
- **THEN** the `onStatusChange` callback invokes the reconciler

#### Scenario: The timer invokes the reconciler even with no status change

- **WHEN** no task status has changed for the configured interval
- **THEN** the launchd timer still invokes the reconciler on schedule

### Requirement: Detached callback invocation

The system SHALL launch the reconciler from `onStatusChange` detached from the calling process,
returning control immediately, with the reconciler's own output redirected rather than inherited.

#### Scenario: onStatusChange returns immediately

- **WHEN** a task status change fires `onStatusChange`
- **THEN** the callback returns without waiting for the reconciler to finish, and the reconciler's
  output is written to a redirected destination, not to the caller's stdout

### Requirement: Reconciler operates only on the main checkout

The system SHALL make the reconciler read and write backlog state only in the main checkout,
addressed via `BACKLOG_CWD`, never in a worktree slot's own copy of the backlog.

#### Scenario: A worker slot never touches its own backlog copy

- **WHEN** a worker runs inside a worktree slot
- **THEN** all backlog reads and writes it triggers resolve to the main checkout via `BACKLOG_CWD`,
  not to any backlog files present in the slot

### Requirement: Maintenance pass precedes task selection

The system SHALL run a maintenance pass at the start of every reconciler invocation, before
selecting a task to dispatch: releasing locks whose PID is dead or whose age exceeds the
configured threshold, releasing slots with no running process, moving tasks whose PR has merged
to `Done`, recomputing every parent task's derived state, and committing any pending
`.backlog/**` changes in the main checkout with a Conventional Commit message. Backlog state
lives only in the main checkout, addressed via `BACKLOG_CWD`; `auto_commit` stays `false` so
Backlog.md never commits on its own — the reconciler is the only writer of board-state commits,
through the repo's normal (hooked) commit path.

#### Scenario: A dead-PID lock is released before selection

- **WHEN** the reconciler starts and a task's lock file names a PID that is no longer running
- **THEN** the maintenance pass releases that lock before any `Queued` task is considered for
  dispatch

#### Scenario: A merged PR closes its task during maintenance

- **WHEN** the maintenance pass finds a task whose PR has merged
- **THEN** it moves that task to `Done` and recomputes its parent's derived state, ahead of
  selecting the next task to dispatch

#### Scenario: Pending board changes are committed during maintenance

- **WHEN** the maintenance pass finds uncommitted changes under `.backlog/**` in the main checkout
- **THEN** it commits them with a Conventional Commit message (for example
  `chore(backlog): sync board state (AU-12 -> In Progress)`) before selecting the next task to
  dispatch

### Requirement: Anti-loop guard on status transitions

The system SHALL act on a status-change trigger only when the new status is `Queued` and the old
status was not `Queued`, SHALL set the sentinel environment variable
`BACKLOG_DISPATCH_ACTIVE=1` in every worker's environment, and SHALL hold a per-task lock for the
duration of dispatch, so that a worker's own backlog writes never re-trigger dispatch on the same
task.

#### Scenario: A worker's own status write does not re-trigger dispatch

- **WHEN** a worker running with `BACKLOG_DISPATCH_ACTIVE=1` writes a status change to its own
  task
- **THEN** the per-task lock and the `NEW==Queued && OLD!=Queued` condition together prevent a
  second dispatch of the same task from that write

#### Scenario: A non-Queued transition does not dispatch

- **WHEN** a task's status changes but the new status is not `Queued`, or the old status was
  already `Queued`
- **THEN** the reconciler performs its maintenance pass but does not select that task for dispatch

### Requirement: Task selection ordering

The system SHALL select the next task to dispatch from the `Queued` tasks ordered first by
priority and then by age.

#### Scenario: Higher priority is dispatched first

- **WHEN** two tasks are `Queued` with different priority values
- **THEN** the reconciler selects the higher-priority task first, regardless of which was queued
  earlier

#### Scenario: Age breaks a priority tie

- **WHEN** two `Queued` tasks share the same priority
- **THEN** the reconciler selects the one queued earlier first

### Requirement: Six dispatch guards over the selected task

The system SHALL evaluate six guards over the selected `Queued` task, in order, before acquiring a
slot: (1) missing `tier`/`lane`/`path` triage moves it to `Blocked`; (2) `tier:complex` on
`lane:local` moves it to `Blocked`; (3) an unmet dependency leaves it `Queued` for re-evaluation;
(4) `lane:local` with a declared file under a security path moves it to `Blocked`; (5) exhausted
attempts (3) moves it to `Blocked`; (6) no free slot for its lane leaves it `Queued` and the
reconciler returns.

#### Scenario: Missing triage blocks the task

- **WHEN** the selected task lacks one of `tier`, `lane`, or `path`
- **THEN** the reconciler moves it to `Blocked` with a "sin triage" comment and does not attempt
  slot acquisition

#### Scenario: Complex on the local lane blocks the task

- **WHEN** the selected task carries `tier:complex` and `lane:local`
- **THEN** the reconciler moves it to `Blocked` with a comment that Complex requires the frontier
  lane

#### Scenario: No free slot leaves the task Queued

- **WHEN** every slot for the task's lane is currently occupied
- **THEN** the task stays `Queued` and the reconciler returns without dispatching it, to be
  reconsidered on the next trigger

### Requirement: Slot acquisition and branch resolution

The system SHALL acquire a worktree slot by resetting and cleaning it, then check out the task's
`task/<id>` branch if it already exists on the remote, or otherwise branch it from `main` or from
the task's parent branch if it has a parent; SHALL write a lock file with the worker's PID and a
timestamp; and SHALL set the task to `In Progress` once the slot is acquired.

#### Scenario: A retry reuses its existing remote branch

- **WHEN** a task being dispatched already has a `task/<id>` branch on the remote from a prior
  attempt
- **THEN** the slot checks out that existing branch instead of branching fresh from `main`

#### Scenario: A subtask branches from its parent

- **WHEN** a task with a parent is dispatched for the first time and its `task/<id>` branch does
  not yet exist on the remote
- **THEN** the slot branches from the parent task's branch, not from `main`

### Requirement: Lane capacity caps

The system SHALL cap concurrent slots at one for the local lane and two for the frontier lane.

#### Scenario: A second local task waits for the single local slot

- **WHEN** the local lane's one slot is occupied and another `tier:minor` task on `lane:local`
  reaches selection
- **THEN** the no-free-slot guard leaves it `Queued` rather than exceeding the local cap of one

#### Scenario: A third frontier task waits

- **WHEN** both of the frontier lane's two slots are occupied and a third frontier task reaches
  selection
- **THEN** the no-free-slot guard leaves it `Queued` rather than exceeding the frontier cap of two

### Requirement: Local-lane model readiness check

The system SHALL verify that the local lane's configured model is loaded in LM Studio before
launching a local worker, and SHALL move the task to `Blocked` with a "servidor local sin el
modelo" comment when it is not.

#### Scenario: Model not loaded blocks the launch

- **WHEN** the dispatcher is about to launch a local-lane worker and the profile's model is not
  loaded in LM Studio
- **THEN** the task moves to `Blocked` with a comment that the local server lacks the model, and
  no worker process starts

### Requirement: Per-lane launch preparation

The system SHALL prepare a local-lane launch with the executor prompt, the task, precomputed hook
outputs, injected skill paths, the delegation contract, an allowlist of tools and files,
`--bare`, `--effort medium`, and `--max-turns`; and SHALL prepare a frontier-lane launch with a
prompt naming the task, the full harness, `dontAsk` permission mode with the project allowlist,
`--max-turns`, `--max-budget-usd`, and a timeout, resolving the model to Sonnet for `path:direct`
and Opus for `path:sdd`.

#### Scenario: A frontier SDD task launches with Opus

- **WHEN** the dispatcher launches a frontier-lane worker for a task labeled `path:sdd`
- **THEN** the launch resolves the orchestrator model alias to Opus

#### Scenario: A frontier direct task launches with Sonnet

- **WHEN** the dispatcher launches a frontier-lane worker for a task labeled `path:direct`
- **THEN** the launch resolves the orchestrator model alias to Sonnet

### Requirement: Dispatch close ordering

The system SHALL close a dispatch in this order: verify completion status, run a mechanical scope
verification specific to the lane, run the local lane's Sonnet reviewer (skipped on the frontier
lane), check acceptance criteria and Definition of Done with evidence, open a PR to `main` or to
the parent's branch, release the slot, recompute the parent's derived state, and then drain the
next `Queued` task.

#### Scenario: Frontier close skips the extra reviewer

- **WHEN** a frontier-lane dispatch reaches the close after its mechanical scope check passes
- **THEN** the close skips the Sonnet reviewer step, since the frontier lane already ran
  code-review or judgment-day during execution

#### Scenario: Close ends by draining the queue

- **WHEN** a dispatch close finishes releasing its slot and recomputing the parent state
- **THEN** the reconciler proceeds to select and dispatch the next eligible `Queued` task if a
  slot is free

### Requirement: Failure path preserves work before blocking

The system SHALL, on any dispatch failure, commit and push the worker's in-progress changes to
`task/<id>` before releasing the slot, save logs and reviewer findings under
`.backlog/.dispatch/<id>/intento-N/`, and move the task to `Blocked` with the cause, an open
question if any, a branch/compare link, and the log path; if the push itself fails, the system
SHALL keep the slot held and leave the task `Blocked` for the reconciler to retry the push. The
system SHALL cap dispatch attempts at 3.

#### Scenario: A mechanical-check failure saves work before blocking

- **WHEN** the close's mechanical scope verification fails
- **THEN** the worker's changes are committed and pushed to `task/<id>` before the task moves to
  `Blocked` with the failure cause and the log path

#### Scenario: A failed push keeps the slot held

- **WHEN** the WIP commit succeeds but the push to `task/<id>` fails
- **THEN** the slot is not released, and the task is `Blocked` pending a reconciler retry of the
  push

#### Scenario: The third failed attempt blocks for good

- **WHEN** a task's dispatch fails for the third time
- **THEN** the task moves to `Blocked` and is not retried automatically again

### Requirement: Retry reuses the same branch and prior context

The system SHALL retry a `Blocked` task that a person re-queues on the same `task/<id>` branch,
in a fresh worker context that receives the prior `Blocked` comment and reviewer findings in its
prompt.

#### Scenario: A re-queued task keeps its code

- **WHEN** a person moves a `Blocked` task back to `Queued` without deleting its remote branch
- **THEN** the next dispatch checks out the existing `task/<id>` branch and includes the prior
  Blocked comment and reviewer findings in the new worker's prompt

### Requirement: Manual cancellation kills the worker after saving work

The system SHALL, when a person manually moves an `In Progress` task to `Blocked` or `To Do`,
kill the running worker only after its in-progress work has been saved.

#### Scenario: Manual move to Blocked saves work first

- **WHEN** a person manually moves an `In Progress` task to `Blocked`
- **THEN** the dispatcher commits and pushes the worker's current changes before terminating the
  worker process

### Requirement: Observability of running and busy dispatch state

The system SHALL provide `pnpm backlog:watch <id>` to tail a running task's human-rendered log,
`pnpm backlog:watch` with no id to list busy slots, and SHALL trigger a macOS notification when a
task becomes `Blocked` and when a dispatch opens a PR.

#### Scenario: Watching a specific task tails its log

- **WHEN** a person runs `pnpm backlog:watch AU-12` while AU-12 is being dispatched
- **THEN** the command streams that attempt's human-rendered log

#### Scenario: Blocked triggers a notification

- **WHEN** a dispatch moves its task to `Blocked`
- **THEN** a macOS notification fires for that event
