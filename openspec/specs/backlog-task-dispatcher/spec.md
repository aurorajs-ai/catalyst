# backlog-task-dispatcher Specification

## Purpose

Defines the reconciler that turns a `Queued` backlog task into a running headless worker and, on
completion, into a merge-ready PR: its triggers, its maintenance and guard passes, how it acquires
a worktree slot and prepares a lane's launch, and how it closes a dispatch — on success or on
failure — while never taking a task out of `Blocked` on its own.

## Requirements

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

### Requirement: A worker writes to the board only through the dispatcher's wrapper

The system SHALL grant a dispatched worker exactly two board commands — a read of its own task, and
a dispatcher-owned wrapper bound to that same task id — and SHALL deny it every direct write, both
to the `backlog` CLI and to the backlog files in its slot.

The wrapper exists because a permission rule matches a prefix and cannot narrow what follows it, so
a per-flag grant still admitted a trailing status change. The wrapper validates the whole argument
list before anything reaches the CLI: the task id must be the dispatched one, and only the write
flags a worker legitimately needs are accepted, each at most once. Anything else is refused with a
distinct exit code and writes nothing.

#### Scenario: A worker attempt to change its own status is refused

- **WHEN** a dispatched worker invokes the wrapper with an allowed flag followed by a status flag
- **THEN** the wrapper writes nothing and exits with its refusal code, naming the flag it refused

#### Scenario: A worker cannot reach the board files in its slot

- **WHEN** a dispatched worker edits a file under `.backlog/` in its own slot
- **THEN** the lane's permissions deny the write, and the close's scope check reports any such
  change as a scope violation on either lane

### Requirement: Maintenance pass precedes task selection

The system SHALL run a maintenance pass at the start of every reconciler invocation, before
selecting a task to dispatch: releasing locks whose PID is dead or whose age exceeds the
configured threshold, releasing slots with no running process, moving tasks whose PR has merged
to `Done` — except a task whose lock is still alive, which is a live attempt its own close will
resolve — recomputing every parent task's derived state, and committing any pending `.backlog/**`
changes in the main checkout with a Conventional Commit message and a `.backlog` pathspec, so the
commit takes the board and nothing a person had staged there. Backlog state lives only in the main
checkout, addressed via `BACKLOG_CWD`; `auto_commit` stays `false` so Backlog.md never commits on
its own — the reconciler is the only writer of board-state commits, and every commit it makes
bypasses the repo hooks, since on a dispatched attempt those hook files are working-tree content the
worker under dispatch could have written.

#### Scenario: A dead-PID lock is released before selection

- **WHEN** the reconciler starts and a task's lock file names a PID that is no longer running
- **THEN** the maintenance pass releases that lock before any `Queued` task is considered for
  dispatch

#### Scenario: A live attempt is not closed by its previous attempt merged PR

- **WHEN** the maintenance pass finds a merged PR for the branch of a task whose dispatch lock is
  still alive
- **THEN** the task stays `In Progress` and the pass leaves it to its own close, since a retry runs
  on the same branch and the merged PR belongs to an earlier attempt

#### Scenario: A merged PR closes its task during maintenance

- **WHEN** the maintenance pass finds a task whose PR has merged
- **THEN** it moves that task to `Done` and recomputes its parent's derived state, ahead of
  selecting the next task to dispatch

#### Scenario: Pending board changes are committed during maintenance

- **WHEN** the maintenance pass finds uncommitted changes under `.backlog/**` in the main checkout
- **THEN** it commits them with a Conventional Commit message (for example
  `chore(backlog): sync board state (T-12 -> In Progress)`) before selecting the next task to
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

### Requirement: Eight dispatch guards over the selected task

The system SHALL evaluate eight guards over the selected `Queued` task, in a fixed order, before
acquiring a slot: (1) an incomplete declared contract moves it to `Blocked`; (1c) a declared file
reaching the hard, slot-executed path list moves it to `Blocked`; (1d) a declared file under a
`.claude` path segment moves it to `Blocked`; (1b) a loaded settings permission rule broader than
what the launch would grant, with no safe deny, moves it to `Blocked`; (2) `tier:complex` on
`lane:local` moves it to `Blocked`; (3) an unknown dependency moves it to `Blocked`, an unfinished
one leaves it `Queued` for re-evaluation; (4) `lane:local` with a declared file under a security
path moves it to `Blocked`; (4b) a subtask whose parent branch is missing from the remote moves it
to `Blocked`; (5) attempts exhausted against the configured cap moves it to `Blocked`; (6) no free
slot for its lane leaves it `Queued` and the reconciler returns.

Guard 1 blocks for three distinct reasons, each with its own cause: missing `tier`/`lane`/`path`
triage; a `lane:local` task that declares no files to touch, since the declared list is both the
allowlist the close checks the real diff against and what the security-path guard inspects; and a
task whose `Test command:` line is absent or refused by the allowlist that the close's own triad
reads, so a line nothing may run is never dispatched.

Guards 1c and 1d run immediately after guard 1, before every other guard: a task that declares a
file the close can never admit on either lane — the harness's own settings, hook and script
directories, the package manifest, the lockfile, the dependency tree, or the board directory (guard
1c, the hard `SLOT_EXECUTED_PATHS`/`SLOT_EXECUTED_BASENAMES` lists), or any path carrying a
`.claude` segment at any depth (guard 1d, because `--permission-mode dontAsk` denies that Edit/Write
outright under every permission rule shape, so no lane settings change could ever make it
actionable) — can never be dispatched at all, so no later guard's verdict (a free-slot wait, a
parent-branch push) would be anything but misleading for it.

Guard 1b runs after the triage checks, on either lane: a settings `allow` rule this worker's
settings sources load may not be broader than a rule the launch itself grants, nor scope a file
tool the lane does not cover, because denying such a rule would revoke the launch's own grant and
not denying it would hand the worker a wider permission than anyone reviewed.

Guard 4b runs after guard 4 (security) and before guard 5: a subtask's parent `task/<parentId>`
branch must already exist on the remote before a slot is ever taken. Placed after guard 4 so the
security refusal — which a person cannot work around — is never masked by an actionable-looking
"push the branch" message, and before guard 5/6 so a `push-pending` wait from guard 6 stays
reachable as a wait rather than becoming unreachable under an earlier terminal block. See "Slot
acquisition and branch resolution" below for why a missing parent branch is never silently routed
around instead.

#### Scenario: Missing triage blocks the task

- **WHEN** the selected task lacks one of `tier`, `lane`, or `path`
- **THEN** the reconciler moves it to `Blocked` with a "sin triage" comment and does not attempt
  slot acquisition

#### Scenario: A local task with no declared files blocks

- **WHEN** the selected task carries `lane:local` and declares no `Files to touch:`
- **THEN** the reconciler moves it to `Blocked` naming the missing line, since the close would
  report every changed file as undeclared and the attempt is doomed before it starts

#### Scenario: A refused test command blocks before anything is spawned

- **WHEN** the selected task declares a `Test command:` line that the test-command allowlist
  refuses
- **THEN** the reconciler moves it to `Blocked` with the refusal and the offending line, and no
  worker process starts

#### Scenario: A declared hard-list or `.claude` path blocks in the queue

- **WHEN** the selected task's `Files to touch:` reaches a path on the hard, slot-executed list
  (guard 1c) or carries a `.claude` path segment at any depth (guard 1d)
- **THEN** the reconciler moves it to `Blocked` naming the offending file, before any slot is taken

#### Scenario: A settings permission broader than the launch grant blocks the task

- **WHEN** a settings source this worker would load grants a rule broader than what the launch
  itself would grant, with no deny that would not also revoke that same grant
- **THEN** the reconciler moves it to `Blocked` with the conflicting rule, rather than launch a
  worker under an unreviewed permission surface

#### Scenario: Complex on the local lane blocks the task

- **WHEN** the selected task carries `tier:complex` and `lane:local`
- **THEN** the reconciler moves it to `Blocked` with a comment that Complex requires the frontier
  lane

#### Scenario: A subtask blocks when its parent branch is missing from the remote

- **WHEN** the selected task has a parent and that parent's `task/<parentId>` branch does not exist
  on the remote
- **THEN** the reconciler moves it to `Blocked` naming the missing branch and any remote branch
  that mentions the parent's id, before any slot is taken

#### Scenario: No free slot leaves the task Queued

- **WHEN** every slot for the task's lane is currently occupied
- **THEN** the task stays `Queued` and the reconciler returns without dispatching it, to be
  reconsidered on the next trigger

### Requirement: Slot acquisition and branch resolution

The system SHALL acquire a worktree slot by resetting and cleaning it, then check out the task's
`task/<id>` branch if it already exists on the remote, or otherwise branch it from `main` or from
the task's parent branch if it has a parent; SHALL write a lock file with the worker's PID and a
timestamp; and SHALL set the task to `In Progress` once the slot is acquired.

A subtask's parent branch missing from the remote is never silently substituted with `main`. Guard
4b above already refuses that dispatch before any slot is taken, so slot acquisition itself SHALL
throw rather than fall back if it is ever reached with a missing parent branch — naming the branch
it tried and any remote branch that mentions the parent's id — because reaching this point means
guard 4b already failed to do its job, and a silent substitution here previously let a whole
frontier run finish correctly and then fail at the close, which diffs and opens its PR against the
branch guard 4b's own naming names, not whatever this step happened to fall back to.

#### Scenario: A retry reuses its existing remote branch

- **WHEN** a task being dispatched already has a `task/<id>` branch on the remote from a prior
  attempt
- **THEN** the slot checks out that existing branch instead of branching fresh from `main`

#### Scenario: A subtask branches from its parent

- **WHEN** a task with a parent is dispatched for the first time and its `task/<id>` branch does
  not yet exist on the remote
- **THEN** the slot branches from the parent task's branch, not from `main`

#### Scenario: Slot acquisition throws if a subtask's parent branch is missing (should never happen)

- **WHEN** slot acquisition resolves a subtask's base branch and the parent's `task/<parentId>`
  branch is absent from the remote
- **THEN** it throws rather than falling back to `main`, naming the missing branch and any remote
  branch that mentions the parent's id, since guard 4b should already have blocked this dispatch
  before any slot was taken

### Requirement: Lane capacity caps

The system SHALL read the slot pool, the per-lane concurrency caps and the attempt cap from
`lanes.json` rather than from a code constant, defaulting to three slots, one concurrent local
dispatch and two concurrent frontier dispatches.

#### Scenario: A second local task waits for the single local slot

- **WHEN** the local lane's one slot is occupied and another `tier:minor` task on `lane:local`
  reaches selection
- **THEN** the no-free-slot guard leaves it `Queued` rather than exceeding the lane's configured
  cap of one

#### Scenario: A third frontier task waits

- **WHEN** both of the frontier lane's two slots are occupied and a third frontier task reaches
  selection
- **THEN** the no-free-slot guard leaves it `Queued` rather than exceeding the lane's configured
  cap of two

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
prompt naming the task, the full harness, `dontAsk` permission mode with the lane's own explicit allowlist,
`--max-turns`, `--max-budget-usd`, and a timeout, resolving the model to Sonnet for `path:direct`
and Opus for `path:sdd`.

#### Scenario: A frontier SDD task launches with Opus

- **WHEN** the dispatcher launches a frontier-lane worker for a task labeled `path:sdd`
- **THEN** the launch resolves the orchestrator model alias to Opus

#### Scenario: A frontier direct task launches with Sonnet

- **WHEN** the dispatcher launches a frontier-lane worker for a task labeled `path:direct`
- **THEN** the launch resolves the orchestrator model alias to Sonnet

### Requirement: Dispatch close ordering

The system SHALL close a dispatch in this order: board integrity check, mechanical scope
verification specific to the lane, the format/lint/test triad, the CLI scaffold mirror regeneration,
the local lane's reviewer (skipped on the frontier lane), the acceptance-criteria and
Definition-of-Done gate, opening the PR, releasing the slot, recomputing the parent's derived state,
and draining the next `Queued` task.

The board integrity check runs FIRST because every later step trusts what the board says: it
re-reads the task and fails the attempt when the status, the acceptance-criteria or
Definition-of-Done texts, the title, the declared files or the declared test command have moved
since launch, whether a worker or a person moved them.

The triad runs scoped to the attempt's own changed files: Prettier per workspace that ships it, once
to write and once to check that the write took, the barrels linter over the changed governed files,
and then the task's own declared test command.

The mirror regeneration runs the packager only when the attempt changed a source root the packager
mirrors, taking those roots from the drift-check workflow's own path filter minus the mirror's own
output directory; its output joins the attempt's diff and its commit. It runs after the triad
because the triad rewrites the attempt's source files, and before the reviewer because the reviewer
judges the diff that will be pushed. Because it runs after the scope verification, the mirror
directory stays forbidden to the worker itself: a mirror path present before the regeneration is
still a scope violation. A repository with no drift-check workflow skips the step.

Opening the PR reuses the pull request already open on the task's branch when there is one, since a
retry pushes to the same branch and that push has already updated it; it creates one only when the
branch has none.

#### Scenario: A board that no longer describes the launched task fails the attempt

- **WHEN** the close re-reads the task and its title, acceptance criteria, declared files or
  declared test command differ from the snapshot taken at launch
- **THEN** the close fails the attempt naming the differences, before running any step that would
  judge the attempt against the changed contract

#### Scenario: A retry reuses the pull request already open on its branch

- **WHEN** the close reaches the PR step on a branch that already has an open pull request
- **THEN** it reuses that pull request instead of failing on a duplicate creation

#### Scenario: An attempt touching a mirrored root regenerates the CLI scaffold mirror

- **WHEN** the close reaches the mirror step after an attempt that changed a source root the
  packager mirrors into the CLI scaffold
- **THEN** it regenerates the mirror before the reviewer and the acceptance gate, so the mirror
  travels in the attempt's own commit and the pull request passes the drift check the worker itself
  is forbidden from satisfying

#### Scenario: An attempt touching no mirrored root does not run the packager

- **WHEN** the close reaches the mirror step after an attempt whose changed files lie outside every
  mirrored source root
- **THEN** the packager is not run at all, since a repository-wide copy for nothing would cost the
  attempt time and hand the reviewer a diff it has no reason to read

#### Scenario: A failing mirror regeneration blocks the attempt

- **WHEN** the packager fails while regenerating the mirror
- **THEN** the close fails the attempt with the packager's own error output, saving the work before
  blocking like any other mechanical step

#### Scenario: A hand-written mirror edit is still a scope violation

- **WHEN** the attempt itself changed a file under the CLI scaffold mirror before the close ran
- **THEN** the mechanical scope verification fails it, since the scope verdict is taken before the
  regeneration and the mirror is dispatcher-owned output rather than a worker's writing surface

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
system SHALL cap dispatch attempts at `lanes.json`'s configured `attempts` value, three by
default.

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

- **WHEN** a person runs `pnpm backlog:watch T-12` while T-12 is being dispatched
- **THEN** the command streams that attempt's human-rendered log

#### Scenario: Blocked triggers a notification

- **WHEN** a dispatch moves its task to `Blocked`
- **THEN** a macOS notification fires for that event
