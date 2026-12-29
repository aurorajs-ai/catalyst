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
`gh`. The launchd timer is installed once per repository on a machine, each with its own label and
its own working directory, so the timer of one repository never runs the pass of another.

#### Scenario: A status change invokes the reconciler

- **WHEN** any backlog task's status changes
- **THEN** the `onStatusChange` callback invokes the reconciler

#### Scenario: The timer invokes the reconciler even with no status change

- **WHEN** no task status has changed for the configured interval
- **THEN** the launchd timer still invokes the reconciler on schedule

#### Scenario: Each repository's timer runs its own pass

- **WHEN** two repositories on the same machine each have their timer installed
- **THEN** each timer invokes the reconciler in its own repository's main checkout

### Requirement: Detached callback invocation

The system SHALL launch the reconciler from `onStatusChange` detached from the calling process,
returning control immediately, with the reconciler's own output redirected rather than inherited.

#### Scenario: onStatusChange returns immediately

- **WHEN** a task status change fires `onStatusChange`
- **THEN** the callback returns without waiting for the reconciler to finish, and the reconciler's
  output is written to a redirected destination, not to the caller's stdout

### Requirement: Reconciler operates only on the main checkout

The system SHALL make the reconciler read and write backlog state only in the main checkout,
addressed via `BACKLOG_CWD`, never in a worktree slot's own copy of the backlog. The main checkout
SHALL have `main` checked out, since the board synchronization rebases and pushes that branch.

#### Scenario: A worker slot never touches its own backlog copy

- **WHEN** a worker runs inside a worktree slot
- **THEN** all backlog reads and writes it triggers resolve to the main checkout via `BACKLOG_CWD`,
  not to any backlog files present in the slot

#### Scenario: A main checkout on another branch is reported

- **WHEN** the reconciler starts and the main checkout has a branch other than `main` checked out
- **THEN** it reports the branch it found and selects no task

### Requirement: A worker writes to the board only through the dispatcher's wrapper

The system SHALL grant a dispatched worker exactly two board commands — a read of its own task, and
a dispatcher-owned wrapper bound to that same task id — and SHALL deny it every direct write, both
to the `backlog` CLI and to the backlog files in its slot.

The wrapper exists because a permission rule matches a prefix and cannot narrow what follows it, so
a per-flag grant still admitted a trailing status change. The wrapper validates the whole argument
list before anything reaches the CLI: the task id must be the dispatched one, and only the write
flags a worker legitimately needs are accepted, each at most once. Anything else is refused with a
distinct exit code and writes nothing.

The wrapper SHALL also record a question on the worker's own task, one per invocation and alone in the
command line. It reads the text from a file inside the slot, because the permission matcher denies command
lines that carry ordinary question text, stores it whole, and removes the file once the board has it, so it
does not reach the task's branch. It SHALL offer no way to answer a question.

#### Scenario: A worker attempt to change its own status is refused

- **WHEN** a dispatched worker invokes the wrapper with an allowed flag followed by a status flag
- **THEN** the wrapper writes nothing and exits with its refusal code, naming the flag it refused

#### Scenario: A worker cannot reach the board files in its slot

- **WHEN** a dispatched worker edits a file under `.backlog/` in its own slot
- **THEN** the lane's permissions deny the write, and the close's scope check reports any such
  change as a scope violation on either lane

#### Scenario: A long question is recorded whole

- **WHEN** a dispatched worker passes the wrapper a file with a question of several paragraphs, longer than
  a `Blocked` comment admits
- **THEN** the task carries that question with its whole text, and the file is gone from the slot

#### Scenario: A question that was not recorded keeps its file

- **WHEN** the board CLI fails while it records the question
- **THEN** the wrapper exits with an error and the file stays in the slot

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

The system SHALL select the next task to dispatch from the `Queued` tasks whose assignee equals the
machine identity, ordered first by priority and then by age. A `Queued` task with no assignee, or
assigned to another developer, SHALL never be selected by this machine.

#### Scenario: Higher priority is dispatched first

- **WHEN** two tasks assigned to this machine are `Queued` with different priority values
- **THEN** the reconciler selects the higher-priority task first, regardless of which was queued
  earlier

#### Scenario: Age breaks a priority tie

- **WHEN** two `Queued` tasks assigned to this machine share the same priority
- **THEN** the reconciler selects the one queued earlier first

#### Scenario: Another developer's task is never selected

- **WHEN** the only `Queued` task is assigned to another developer, whatever its priority
- **THEN** the reconciler selects no task

#### Scenario: An unassigned queued task is never dispatched

- **WHEN** a `Queued` task has no assignee
- **THEN** no machine selects it

#### Scenario: A candidate waiting on a dependency does not hold the queue

- **WHEN** the first owned `Queued` candidate waits on an unfinished dependency and a later owned
  candidate passes every guard
- **THEN** the first stays `Queued` untouched and the reconciler evaluates the next candidate in
  the same order, launching the first one whose guards pass

#### Scenario: A wait for any other reason still stops the pass

- **WHEN** a candidate waits for a reason other than an unfinished dependency, such as no free slot
- **THEN** the pass ends without evaluating the following candidates

#### Scenario: Every candidate waits on a dependency

- **WHEN** every owned `Queued` candidate waits on an unfinished dependency
- **THEN** the pass reports waiting for the first candidate in selection order and launches nothing

### Requirement: Twelve dispatch guards over the selected task

The system SHALL evaluate twelve guards over the selected `Queued` task, in a fixed order, before
acquiring a slot: (0) `mode:supervised` moves it to `Blocked`; (1) an incomplete declared contract
moves it to `Blocked`; (1c) a declared file reaching the hard, slot-executed path list moves it to
`Blocked`; (1d) a declared file under a `.claude` path segment moves it to `Blocked`; (1e) a
declared file under a supervised-only path moves it to `Blocked`; (1b) a loaded settings permission
rule broader than what the launch would grant, with no safe deny, moves it to `Blocked`; (2)
`tier:complex` on `lane:local` moves it to `Blocked`; (3) an unknown dependency moves it to
`Blocked`, an unfinished one leaves it `Queued` for re-evaluation; (4) `lane:local` with a declared
file under a security path moves it to `Blocked`; (4b) a subtask whose parent branch is missing from the remote moves it
to `Blocked`; (5) attempts exhausted against the configured cap moves it to `Blocked`; (6) no free
slot for its lane leaves it `Queued` and the reconciler returns.

The labels are the ones the guards carry in the code, not a running count: `0`, `1b`, `1c`, `1d`,
`1e` and `4b` were added after the original six and keep the position they occupy, which is why
`1c` evaluates before `1b`.

Guard 1 blocks for four distinct reasons, each with its own cause: missing
`tier`/`lane`/`path`/`mode` triage; a `lane:local` task carrying a tier the local lane does not
admit; a `lane:local` task that declares no files to touch, since the declared list is both the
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

Guard 1c SHALL compare the task's DECLARED files against the HARD path list on BOTH lanes and SHALL
block with its own distinct cause and a comment naming the offending declared file. It SHALL NOT
block on a SOFT-list declaration, which is admissible work that marks its pull request for human
review instead.

A declared entry SHALL be read as reaching the HARD list both when it lies under a listed path and
when it is a DIRECTORY declaration that CONTAINS one, since a directory entry means the whole
subtree under it. A declaration SHALL be read as a directory whether or not it carries a trailing
separator, because that is how such lists are actually written. The containment direction SHALL
match on a path-segment boundary, so a declaration that is merely a textual prefix of a listed entry
SHALL NOT match it.

Guard 1c SHALL also refuse a declaration whose FILE NAME is on the hard basename list, at any depth
and in any casing. It SHALL NOT try to resolve a directory declaration to the basenames under it,
which cannot be done without reading the filesystem; the close's scope verification over the real
diff covers that case.

Guard 1c inspects DECLARATIONS, so a task that declares nothing passes it; the close's own scope
verification over the real diff remains the enforcing check on both lanes.

Guard 1e runs with guards 1c and 1d and refuses by POLICY rather than by mechanics: the framework
packages both applications compile against (`packages/core-back/`, `packages/core-front/`) and the
dispatcher's own sources (`scripts/backlog/`). Nothing in the slot executes these files and no
permission denies the write; what is refused is the decision. A change to the framework reaches
every consumer at once, and a change to the dispatcher alters the machinery every later task is
judged by — and that machinery ships to scaffolded applications, where no solution task has any
business touching it. By the time such a change is a pull request its shape is settled, so a person
shapes it in a session instead. The close refuses the same paths on both lanes, so a task that
reaches them without declaring them fails its attempt rather than slipping through.

Guard 1b runs after the triage checks, on either lane: a settings `allow` rule this worker's
settings sources load may not be broader than a rule the launch itself grants, nor scope a file
tool the lane does not cover, because denying such a rule would revoke the launch's own grant and
not denying it would hand the worker a wider permission than anyone reviewed.

Guard 0 runs before every other guard: a task that declares `mode:supervised` needs a person in a
session, so it has exactly one true verdict, and any other — a missing test command, a declared
hard-list path, an unfinished dependency, a busy lane — would be misleading. A supervised task often
has no test command the close could run at all, so a block that asked for one first would ask for
something that cannot be given, and the real cause would surface only on a second round trip. The
block comment states that the task is declared supervised and names the two ways out: work it in a
session, or relabel it and queue it again — naming the exact edit, which removes `mode:supervised`
and adds `mode:headless` together, because adding a label does not replace the one already there. A
task with no `mode` label at all passes guard 0 and is blocked by guard 1 as an incomplete triage,
because a missing declaration is not read as either value.

Guard 3 reads the task's DIRECT dependencies — the ones the task itself declares — and nothing
else. The board renders a task's dependencies as a tree that also nests what each dependency waits
for in turn; those nested entries are not dependencies of the task. Reading them would make the
wait depend on links nobody declared on this task. A direct dependency cannot reach `Done` before what it
waits for, so reading only the direct ones loses no ordering.

Guard 3 resolves each dependency against the WHOLE board, whoever the dependency is assigned to: the
assignee filter decides which task this machine selects, never which dependency it can see. A
dependency owned by another developer therefore reads with the status its owner last pushed, as the
board synchronization at the start of the pass brought it in; once its `Done` arrives that way, the
waiting task passes guard 3 on the same pass, with no person relaying it.

Guard 4b runs after guard 4 (security) and before guard 5: a subtask's parent `task/<parentId>`
branch must already exist on the remote before a slot is ever taken. Placed after guard 4 so the
security refusal — which a person cannot work around — is never masked by an actionable-looking
"push the branch" message, and before guard 5/6 so a `push-pending` wait from guard 6 stays
reachable as a wait rather than becoming unreachable under an earlier terminal block. See "Slot
acquisition and branch resolution" below for why a missing parent branch is never silently routed
around instead.

#### Scenario: Missing triage blocks the task

- **WHEN** the selected task lacks one of `tier`, `lane`, `path`, or `mode`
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

#### Scenario: A declared soft-list file does not block the task

- **WHEN** the selected task's `Files to touch:` names files on the SOFT path list and none on the
  HARD list
- **THEN** the guard admits the task, which dispatches normally and has its pull request marked for
  human review at close

#### Scenario: A directory declaration that covers a hard-list path blocks the task

- **WHEN** the selected task's `Files to touch:` names a DIRECTORY whose subtree contains a file on
  the HARD path list, with or without a trailing separator
- **THEN** the reconciler moves it to `Blocked` with the same distinct cause, since declaring a
  directory declares everything under it

#### Scenario: A declaration that is only a textual prefix of a hard-list entry does not block

- **WHEN** the selected task's `Files to touch:` names an entry that starts the same characters as a
  hard-list entry but names a different path (a directory no hard entry lives under)
- **THEN** the guard admits the task, since the containment match is on a path-segment boundary

#### Scenario: A declared instruction file blocks the task in the queue

- **WHEN** the selected task's `Files to touch:` names a file whose basename is the instruction
  file, at any depth
- **THEN** the reconciler moves it to `Blocked` with the same distinct cause, on either lane

#### Scenario: A missing triage line outranks a declared hard-list file

- **WHEN** the selected task both lacks its triage labels and declares a file on the HARD path list
- **THEN** the reconciler reports the missing triage, since guard 1 evaluates first and the first
  guard to decide wins

#### Scenario: A declared supervised-only path blocks in the queue

- **WHEN** the selected task's `Files to touch:` reaches `packages/core-back/`,
  `packages/core-front/` or `scripts/backlog/`, as a file or as a directory that contains one
- **THEN** the reconciler moves it to `Blocked` naming the path and stating that a person works it
  in a session, before any slot is taken

#### Scenario: A generator task is still dispatched

- **WHEN** the selected task declares files under `packages/cli/` and none under a supervised-only
  path
- **THEN** guard 1e does not block it: the generator stays dispatchable

#### Scenario: A settings permission broader than the launch grant blocks the task

- **WHEN** a settings source this worker would load grants a rule broader than what the launch
  itself would grant, with no deny that would not also revoke that same grant
- **THEN** the reconciler moves it to `Blocked` with the conflicting rule, rather than launch a
  worker under an unreviewed permission surface

#### Scenario: Complex on the local lane blocks the task

- **WHEN** the selected task carries `tier:complex` and `lane:local`
- **THEN** the reconciler moves it to `Blocked` with a comment that Complex requires the frontier
  lane

#### Scenario: A supervised task blocks in the queue

- **WHEN** the selected task carries `mode:supervised`
- **THEN** the reconciler moves it to `Blocked` with a comment that the task is declared supervised
  and how to release it, and no slot is taken

#### Scenario: A supervised task is told it is supervised, not that it lacks a test command

- **WHEN** the selected task carries `mode:supervised` and declares no `Test command:`
- **THEN** the reconciler moves it to `Blocked` for its mode, and the comment does not ask for a
  test command

#### Scenario: A supervised task with an unfinished dependency blocks rather than waits

- **WHEN** the selected task carries `mode:supervised` and one of its dependencies is not `Done`
- **THEN** the reconciler moves it to `Blocked` for its mode, instead of leaving it `Queued` until
  the dependency finishes

#### Scenario: A finished dependency that left the board is not unknown

- **WHEN** the selected task depends on a `Done` task whose file is already in `.backlog/completed/`
- **THEN** guard 3 neither blocks the task nor makes it wait for that dependency

#### Scenario: A dependency of a dependency is not a dependency of the task

- **WHEN** the selected task declares two dependencies, and the board's rendering of them nests a
  third task under the last one because that dependency waits for it
- **THEN** the task's dependencies are the two it declares, and guard 3 evaluates only those

#### Scenario: A dependency owned by another developer releases the task when its Done arrives

- **WHEN** the selected task, assigned to this machine, waits for a dependency assigned to another
  developer, and that developer's dispatcher has pushed the dependency's move to `Done`
- **THEN** the next pass on this machine pulls that `Done` before loading the board, guard 3 passes,
  and the task proceeds to the remaining guards without anyone editing it

#### Scenario: A dependency still open on the remote keeps the task waiting

- **WHEN** the selected task waits for a dependency assigned to another developer that is not `Done`
  on `origin/main`
- **THEN** the task stays `Queued` and is re-evaluated on the next pass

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
prompt. The prompt of EVERY attempt, the first one and the automated close of a parent included, SHALL
carry each question of the task that has an answer, whole, with all its answers.

#### Scenario: A re-queued task keeps its code

- **WHEN** a person moves a `Blocked` task back to `Queued` without deleting its remote branch
- **THEN** the next dispatch checks out the existing `task/<id>` branch and includes the prior
  Blocked comment and reviewer findings in the new worker's prompt

#### Scenario: The task was queued once without an answer

- **WHEN** an attempt fails, the task returns to `Queued` with an open question, and a person then answers it
- **THEN** the prompt of the retry carries the comment of the failed attempt, not the notice of the guard

#### Scenario: A retry receives the answers

- **WHEN** a person answers the two questions of a `Blocked` task and re-queues it
- **THEN** the prompt of the next worker carries both questions, each with its answer

#### Scenario: A question answered before the first attempt

- **WHEN** a task is launched for the first time with an answered question
- **THEN** the prompt carries that question and its answer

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

### Requirement: Forbidden paths are split by whether the file executes in the slot

The system SHALL hold two path lists instead of one, separated by a single mechanical question — **does this
file execute inside the slot during the attempt or during the close?**

The HARD list SHALL contain the paths that execute — the harness's own settings and its local overlay, the
hook and script directories the harness runs after every edit, the version-control hooks the close's own
commit runs, the package manifest, the lockfile and the installed dependency tree the close runs Prettier, the
barrels lint and the task's test command with, the board directory that holds the criteria the attempt is
judged against, and the two script directories the close itself spawns from inside the slot (the packager it
runs to regenerate the mirror, and the barrels linter its mechanical triad runs) — and, matched by BASENAME at
any depth rather than as a path, the instruction file `CLAUDE.md`. A file on the HARD list is refused on both
lanes, whether or not the task declared it.

The instruction file SHALL be on the HARD list for two independent reasons, either of them sufficient. The
local lane's close runs an AI reviewer over the attempt's own diff, from inside the same slot, with
instruction-file discovery enabled — so an instruction file written by the executor would be read as
instructions by the judge of that same attempt. And on EITHER lane, an instruction file written by one attempt
is read by the NEXT attempt's executor: a failed close applies no mark of any kind, because its plan opens no
pull request, while the failure path still pushes the whole slot tree to the task branch and the retry restores
it into the slot. A mark that exists only on the path where the file is harmless is not a control over it.

The HARD list SHALL be justified in BOTH directions: every entry against the criterion, and the criterion
against an enumeration of everything the dispatch and the close actually execute or read from inside the slot —
the next attempt's executor included. Anything that enumeration reaches which is on neither list SHALL be
recorded by name, with the reason it is not listed.

The SOFT list SHALL contain the paths that no process reads as instructions, that are not on the path the
dispatcher itself runs from, and that no supervised-only refusal already covers: the generator package. A file
on the SOFT list SHALL NOT fail the frontier lane's scope verification; it marks the pull request for human
review instead.

The system SHALL NOT certify a SOFT-list file as inert during the attempt, because it is not: admitting the
diff at the scope check is what lets the close proceed to run the task's own declared test command inside the
slot, and a soft-list edit survives a failed attempt through the failure path's push and the retry's restore.
Every place the criterion is written down SHALL state both mechanisms rather than the inertness claim.

The system SHALL keep refusing, on both lanes, the mirror directory the close's own regeneration writes: that
output is dispatcher-owned, taken after the scope verdict, and a worker's hand-written copy of it is a scope
violation regardless of the two lists above.

The system SHALL keep the local lane's additional refusals and its declared-files allowlist unchanged. On that
lane a SOFT path is admissible only when the task DECLARED it and no additional local refusal already covers
it.

Both lists, the basename list and the predicate that reads them SHALL live in the guards module, and the close
SHALL consume them from there, matching the existing arrangement for the security-path list — criteria in the
guards module, the close as a reader — so that a pre-dispatch guard can read the same lists without closing an
import cycle.

#### Scenario: A hard-list file fails the close on the frontier lane

- **WHEN** a frontier attempt's real diff changes a file on the HARD list
- **THEN** the mechanical scope verification fails the attempt naming that file, exactly as it does today

#### Scenario: A soft-list file no longer fails the close on the frontier lane

- **WHEN** a frontier attempt's real diff changes files on the SOFT list and no file on the HARD list
- **THEN** the mechanical scope verification passes and the close proceeds to the remaining steps

#### Scenario: A diff mixing both lists still fails

- **WHEN** a frontier attempt's real diff changes a file on the SOFT list and a file on the HARD list
- **THEN** the scope verification fails naming the hard-list file, and the soft-list file does not soften the
  verdict

#### Scenario: The mirror directory is refused even though the generator package is soft

- **WHEN** an attempt's real diff contains a file the close's mirror regeneration owns, written by the worker
  before the close ran
- **THEN** the scope verification fails on that file, even though its parent package is on the SOFT list

#### Scenario: An undeclared soft-list file still fails the local lane

- **WHEN** a local-lane attempt changes a file on the SOFT list that the task never declared
- **THEN** the scope verification fails it as undeclared, since the declared-files allowlist is unchanged

#### Scenario: The instruction file is refused on both lanes

- **WHEN** an attempt's real diff changes a file whose basename is the instruction file, on either lane,
  declared or not, in any casing
- **THEN** the scope verification fails it and reports no soft-list file, because the local lane's close spawns
  an AI reviewer from inside the slot with instruction-file discovery enabled, and because on either lane a
  failed attempt's copy of that file is restored into the slot for the next attempt's executor to read

#### Scenario: A directory the close spawns from is refused on both lanes

- **WHEN** an attempt's real diff changes a file under a script directory the close itself executes from
  inside the slot — the packager it runs to regenerate the mirror, or the barrels linter of its mechanical
  triad
- **THEN** the scope verification fails the attempt, on either lane, since that file is code the close runs
  minutes later with the dispatcher's own environment

#### Scenario: A local-lane refusal that predates the split still applies

- **WHEN** a local-lane attempt changes a file the local lane refuses on its own — the harness directory or the
  scripts directory
- **THEN** the scope verification fails it, whether or not the task declared it and whether or not the file is
  on the SOFT list

#### Scenario: The git-directory refusal is unreachable through the real diff sources

- **WHEN** the local lane's list is read for a path inside the version-control directory
- **THEN** the predicate refuses it, but that refusal can never fire on a real attempt: neither of the two
  commands the close derives its changed files from ever reports a path inside that directory, so the entry
  documents an intent rather than enforcing a boundary. What actually bounds writes there is the lane's own
  deny rules and the hard reset before every dispatch, and the tests covering it feed the predicate directly
  rather than through the real diff sources

### Requirement: A pull request whose diff reaches the soft list is marked for human review

The system SHALL mark, for human review, the pull request of any attempt whose scope verification reported
soft-list files, and SHALL take that verdict from the scope verification — before the mirror regeneration —
never from a later re-reading of the changed files, since the regeneration itself writes into a soft-list
package and would otherwise mark every attempt that touches a mirrored root.

The mark SHALL consist of a section in the pull request body naming the soft-list files, applied as part of
creating the pull request and therefore unable to fail on its own; plus, applied after the pull request
exists, a review label and — when the configuration names one — a reviewer assignment.

The label and the reviewer assignment SHALL be best-effort: a failure of either SHALL be RECORDED with the
reason in the attempt's own log, and SHALL NOT fail the close, block the task, or discard the pull request. A
configuration that names no reviewer SHALL likewise be recorded once rather than treated as an error.

The mark SHALL be applied on a reused pull request as well as on a newly created one, since a retry pushes to
the same branch and reuses the pull request already open on it. On a reused pull request the body section
SHALL be applied too — there is no creation call to carry it there — and on that path it is best-effort like
the label and the reviewer: its failure SHALL be recorded and SHALL NOT fail the close.

Applying the body section to a reused pull request SHALL NOT discard text the dispatcher did not write. The
system SHALL read the pull request's current body and replace only its own delimited section, appending that
section when there is none; a body it cannot READ SHALL be left untouched, with the skip recorded. These are by
construction the pull requests a person was asked to read and annotate, and a retry reuses the same one, so a
recomposed body destroys the review the mark exists to request.

The file list any mark renders SHALL be capped on BOTH its entry count and its total length, reporting how
many entries it omitted. The list is derived from the attempt's own diff, so it is worker-influenced and
unbounded in both dimensions, and it is spliced into a public pull request body, into a command line, and into
a board comment the board itself truncates — where an uncapped list pushes the one actionable line out of the
comment.

Each path SHALL be rendered rather than spliced verbatim, since the paths come byte-for-byte from the version
control system: a rendered path SHALL NOT be able to reproduce the body section's own delimiters, and SHALL
render as exactly one entry however many control characters the file name holds.

The system SHALL record the files the failed attempt left behind in the task's `Blocked` comment on EVERY close
that fails. That path opens no pull request — its plan has no pull-request step — so without this record an
attempt that changed soft-list files and then failed would leave no trace of having done so in any channel a
person reads.

That record SHALL classify the leftover files exactly as the scope verification classifies them, and SHALL name
the two kinds SEPARATELY: the soft-list paths, which a person has to read, and the refused paths — the hard list
and the mirror directory — which a person has to remove, since the retry restores the whole leftover tree into
the slot. A refused path SHALL NOT be reported as a soft-list file the close admitted.

The record SHALL NOT depend on the scope verification having run. A close fails in more than one shape: a
MECHANICAL step fails after the scope verification already reported; a SESSION-level failure — the worker asking
for guidance, a timeout, an exhausted budget, a crash — plans directly to the work-preserving step and reaches no
mechanical step at all; and the board-integrity check, the one mechanical step ordered before the scope
verification, fails without one too. The failed tree is pushed to the task branch and restored by the retry in
every case, so wherever nothing has classified it the system SHALL determine the leftover files from the slot's
own changes before preserving the work. That determination SHALL carry no verdict: a diff that also reaches the
hard list still yields the record, and a failure to determine them SHALL be recorded without failing a close
that has already failed.

The `Blocked` comment SHALL keep its actionable line whatever it holds: the lists it splices and the worker's
own report SHALL be bounded by the room the comment has left, never the other way round.

#### Scenario: A soft-list attempt marks its pull request

- **WHEN** the close opens a pull request for an attempt whose scope verification reported soft-list files
- **THEN** the pull request body carries a section naming those files, and the close attempts to apply the
  review label and the configured reviewer

#### Scenario: A reviewer that cannot be assigned is recorded, not fatal

- **WHEN** the reviewer assignment fails, including the case where the reviewer is the pull request's own
  author
- **THEN** the close records the failure and its reason and continues, and the attempt still ends with an open
  pull request

#### Scenario: A missing label is recorded, not fatal

- **WHEN** applying the review label fails because the label does not exist in the repository
- **THEN** the close records the failure and continues, and the pull request body's section still marks the
  attempt for human review

#### Scenario: An attempt that reached no soft-list file is not marked

- **WHEN** the close opens a pull request for an attempt whose scope verification reported no soft-list file
- **THEN** no review section, no label and no reviewer assignment is applied

#### Scenario: The mirror regeneration does not mark the pull request by itself

- **WHEN** an attempt changes only a mirrored source root outside the soft list, and the close's own
  regeneration writes files under the mirror directory afterwards
- **THEN** the pull request is not marked, because the soft-list verdict was taken before the regeneration ran

#### Scenario: A retry marks the pull request it reuses

- **WHEN** the close reaches the pull request step on a branch that already has an open pull request, for an
  attempt whose scope verification reported soft-list files
- **THEN** all three halves of the mark are applied to that existing pull request — the body section naming
  the soft-list files, the label and the configured reviewer

#### Scenario: A failed body rewrite on a reused pull request is recorded, not fatal

- **WHEN** rewriting the reused pull request's body fails
- **THEN** the close records the failure and continues, the label and the reviewer are still attempted, and
  the attempt still ends with an open pull request

#### Scenario: A reviewer's own notes survive the mark on a reused pull request

- **WHEN** the close marks a reused pull request whose body already carries text the dispatcher did not write
- **THEN** that text is still present in the body it writes, and only the mark's own delimited section differs

#### Scenario: Notes between two marked sections survive a rewrite

- **WHEN** the close marks a reused pull request whose body already holds more than one of the mark's own
  delimited sections, with text a person wrote between them
- **THEN** that text is still present in the body it writes, the sections are collapsed into one, and a second
  rewrite of the result changes only that section again

#### Scenario: A body that cannot be read is not overwritten

- **WHEN** reading the reused pull request's current body fails
- **THEN** no body edit is attempted at all, the skip is recorded, and the label and the reviewer are still
  applied

#### Scenario: A failed close records the soft-list files on the task instead

- **WHEN** the scope verification admitted soft-list files and a later close step fails the attempt
- **THEN** the task's `Blocked` comment names those files, since no pull request was opened to mark

#### Scenario: A session-level failure records them too, having never run the scope verification

- **WHEN** the attempt ends without reaching any mechanical step — the worker asked for guidance, timed out,
  exhausted its budget, or crashed — and its changes reach the soft list
- **THEN** the close determines those files from the slot's own changes before preserving the work, and the
  task's `Blocked` comment names them

#### Scenario: A board-integrity failure records them too, diverting before the scope verification

- **WHEN** the board-integrity check fails the attempt, which happens before the scope verification runs
- **THEN** the close determines the leftover files from the slot's own changes before preserving the work, and
  the task's `Blocked` comment names them

#### Scenario: A refused leftover is recorded as forbidden, not as an admitted soft-list file

- **WHEN** the leftover tree holds a path from the hard list or from the mirror directory as well as a
  soft-list path
- **THEN** the `Blocked` comment names the refused paths on their own line, as paths to remove, and the
  soft-list paths on another, as paths to read

#### Scenario: The actionable line survives a full file list and a full worker report

- **WHEN** the `Blocked` comment would exceed its length limit because the leftover list and the worker's own
  report together fill it
- **THEN** the line telling a person what to do next is still present, and what is truncated is the worker's
  report

#### Scenario: A soft-list determination that fails does not fail the close further

- **WHEN** the close cannot read the slot's changes on that path
- **THEN** it records no soft-list file, blocks the task with everything else the comment carries, and does
  not turn an already-failed close into a harder failure

#### Scenario: The file list a mark renders survives a hostile path name

- **WHEN** a path in the list would spell the body section's own delimiter, or carries a control character
- **THEN** the rendered entry cannot reproduce the delimiter and renders as a single entry, so a later
  rewrite of that section still finds it and the text around it survives

### Requirement: A change to a process catalog is on the soft list

The soft list SHALL include every `blueprint/<bc>/processes.yaml`, so the pull request of an attempt that
changes a process catalog is marked for human review as any soft-list change. The attempt SHALL NOT be
refused or blocked for touching a process catalog.

#### Scenario: An attempt edits a process catalog

- **WHEN** a dispatched attempt changes `blueprint/tools/processes.yaml`
- **THEN** its pull request carries the human-review mark naming that file
- **AND** the attempt closes normally

### Requirement: The team roster names the developers of the repository

The system SHALL read the developers of the repository from the versioned file `.backlog/team.yaml`,
a `developers` list whose entries carry exactly `id`, `name` and `email`. A task's assignee SHALL be
`@<id>` of one entry. An entry with a missing or extra key, or a duplicated `id`, SHALL make the
roster invalid, and every reader SHALL report that cause instead of using it.

#### Scenario: A valid roster resolves an assignee

- **WHEN** `.backlog/team.yaml` lists an entry with `id: ana`, a name and an email
- **THEN** the assignee `@ana` resolves to that developer

#### Scenario: An entry with an extra key invalidates the roster

- **WHEN** a roster entry carries a key other than `id`, `name` and `email`, such as a token
- **THEN** the roster is reported invalid naming the entry and the key, and no reader uses it

#### Scenario: A duplicated id invalidates the roster

- **WHEN** two roster entries share the same `id`
- **THEN** the roster is reported invalid naming the duplicated id

#### Scenario: An empty roster is valid and resolves nobody

- **WHEN** the roster's `developers` list is empty
- **THEN** the roster is valid, and every assignee check fails because no id is listed

### Requirement: The machine identity is declared, never inferred

The system SHALL read the developer of this machine from the gitignored file
`.backlog/.dispatch/assignee` in the main checkout, one line holding a roster `id`. A missing file, an
empty one, or an id absent from the roster SHALL be a visible error naming the cause. The system
SHALL NOT fall back to the git user email, the GitHub login or any other source.

#### Scenario: A missing identity file stops the pass before maintenance

- **WHEN** a reconciler pass starts and `.backlog/.dispatch/assignee` does not exist
- **THEN** the pass reports that the machine has no identity and how to declare it, runs no
  maintenance step and selects no task

#### Scenario: An identity absent from the roster is refused

- **WHEN** the identity file holds an id that no roster entry carries
- **THEN** the pass reports the unknown id, runs no maintenance step and selects no task

#### Scenario: A machine with no identity still admits and pushes a person's queueing

- **WHEN** a person on a machine with no identity file moves a task to `Queued`
- **THEN** the queue admission check still runs for that task and the board synchronization still
  pushes the change, so the assignee's machine receives it

#### Scenario: The git user is never used as identity

- **WHEN** the identity file is missing and `git config user.email` matches a roster email
- **THEN** the pass still reports the missing identity and acts on no task

### Requirement: Queueing requires one known assignee

The system SHALL check the task named by a status-change trigger that moves it to `Queued`: a task
with no assignee, more than one, or one whose id is absent from the roster SHALL be moved to
`Blocked` with a comment naming the cause and how to fix it. This check runs on the machine where the
transition happened, whoever the assignee is.

#### Scenario: A task queued without an assignee is blocked

- **WHEN** a person moves a task with no assignee to `Queued`
- **THEN** the pass moves it to `Blocked` with a comment stating that a queued task needs one assignee
  from `.backlog/team.yaml`

#### Scenario: A task queued for an unknown developer is blocked

- **WHEN** a person moves to `Queued` a task assigned to `@zoe` and the roster has no `zoe`
- **THEN** the pass moves it to `Blocked` naming the unknown id

#### Scenario: A task queued for another developer stays queued

- **WHEN** a person on machine A moves to `Queued` a task assigned to the roster developer of machine B
- **THEN** machine A leaves it `Queued` and does not dispatch it, and machine B selects it once the
  change reaches it through board synchronization

### Requirement: Every pass synchronizes the board with the remote before loading it

The system SHALL, at the start of every pass and before loading the board, commit pending board
changes, fetch the remote, rebase the main checkout's `main` onto `origin/main`, and push, retrying a
rejected push with a new rebase up to a fixed bound. A failure SHALL be reported with its cause and
SHALL skip task selection for that pass.

#### Scenario: A board commit reaches the remote on the next pass

- **WHEN** the previous pass committed a board change locally
- **THEN** the next pass pushes it to `origin/main` before loading the board

#### Scenario: A rejected push is rebased and retried

- **WHEN** the push is rejected because another clone pushed first
- **THEN** the pass rebases onto the new `origin/main` and pushes again, up to the bound

#### Scenario: Two clones pushing board commits converge

- **WHEN** two clones of the same remote each commit a board change to a different task and run a
  pass
- **THEN** both commits end on `origin/main` and each clone's board shows both changes after its next
  pass

#### Scenario: A rebase conflict is aborted and reported

- **WHEN** the rebase onto `origin/main` conflicts
- **THEN** the pass aborts the rebase, leaves the local commits intact, reports the conflicting paths,
  and selects no task

#### Scenario: A main checkout not on main is not synchronized

- **WHEN** the main checkout has a branch other than `main` checked out
- **THEN** the pass reports it, does not rebase or push, and selects no task

#### Scenario: Exhausting the retry bound is reported

- **WHEN** every push attempt up to the bound is rejected
- **THEN** the pass reports the exhausted retries and selects no task, and the next pass tries again

### Requirement: One command installs one dispatcher daemon per repository

The system SHALL offer `pnpm backlog:daemon` with `install --assignee @<id>`, `status` and
`uninstall`. `install` SHALL validate the id against the roster, write the machine identity, and
install a launchd agent whose label is derived from the repository and whose working directory is its
main checkout, replacing a previous install of the same label. It SHALL be idempotent.

#### Scenario: Install validates the assignee against the roster

- **WHEN** `install --assignee @zoe` runs and the roster has no `zoe`
- **THEN** it exits non-zero naming the unknown id, and writes neither the identity nor an agent

#### Scenario: Install writes the identity and loads a per-repository agent

- **WHEN** `install --assignee @ana` runs in a repository whose roster lists `ana`
- **THEN** `.backlog/.dispatch/assignee` holds `ana`, and a launchd agent with a label specific to
  that repository and a working directory equal to its main checkout is loaded

#### Scenario: Installing twice leaves one agent

- **WHEN** `install` runs twice with the same arguments
- **THEN** exactly one agent with that label is loaded, rendered from the current template

#### Scenario: An invalid rendered agent is never loaded

- **WHEN** the rendered agent fails `plutil -lint` or still contains a template marker
- **THEN** install exits non-zero naming the failure and does not load it

#### Scenario: Two repositories on one machine run two daemons

- **WHEN** `install` runs in two different repositories on the same machine
- **THEN** two agents are loaded with different labels and working directories, and each pass reads
  and writes only its own repository's board

#### Scenario: Status reports what is installed

- **WHEN** `status` runs
- **THEN** it prints the machine identity, the agent label, whether the agent is loaded, and its
  working directory

#### Scenario: Uninstall removes the agent

- **WHEN** `uninstall` runs
- **THEN** the agent of this repository is unloaded and its plist removed, and other repositories'
  agents are untouched

### Requirement: Maintenance acts only on tasks assigned to this machine

The system SHALL let the maintenance steps that read a task to decide on it or write it — closing a
merged task, reverting a hand-written `Done`, blocking an orphan `In Progress`, recomputing a parent —
consider only tasks whose assignee equals the machine identity. Lock and slot steps need no filter.
A parent's children are read whoever owns them; the parent is written only by its own assignee.

#### Scenario: A merged PR of another developer's task is left to its owner

- **WHEN** the maintenance pass finds a task assigned to another developer whose PR has merged
- **THEN** it does not move the task, and that developer's own pass closes it

#### Scenario: An unassigned In Progress task is not touched

- **WHEN** the maintenance pass finds an `In Progress` task with no assignee
- **THEN** no step of this machine's pass moves, reverts or blocks it

#### Scenario: A parent assigned to another developer is not rewritten

- **WHEN** a child assigned to this machine reaches `Done` and its parent is assigned to another
  developer
- **THEN** this pass does not write the parent, and the parent's owner recomputes it

#### Scenario: A lock left by a dead worker is still rescued

- **WHEN** a lock on this machine names a dead worker
- **THEN** the pass saves its work and blocks the task, since only this machine could have dispatched
  it

### Requirement: The dispatcher refuses an unsupported board CLI before it touches the board

The system SHALL read the version of the `backlog` CLI when the dispatcher starts, before queue
admission and before any other `backlog` command, and SHALL stop when it is not Backlog.md 2.1 or a later
2.x. `backlog:daemon install` SHALL make the same check. The message SHALL name the version found and the
version needed. A CLI of another major version may convert the board data on its first project command, so
the check MUST NOT depend on the output of one.

#### Scenario: An older CLI stops the pass

- **WHEN** a pass starts on a machine with Backlog.md 1.57.4
- **THEN** it reports the version found and the version needed, runs no other `backlog` command, changes no
  file of the board, and dispatches nothing

#### Scenario: A newer major version stops the pass

- **WHEN** a pass starts on a machine with Backlog.md 3.0.0
- **THEN** it stops in the same way, before that version can convert the data

#### Scenario: A later 2.x is accepted

- **WHEN** a pass starts on a machine with Backlog.md 2.4.1
- **THEN** the pass runs

#### Scenario: The daemon is not installed over an unsupported CLI

- **WHEN** `backlog:daemon install --assignee @ana` runs with Backlog.md 1.57.4 on the `PATH`
- **THEN** it exits non-zero with the same message, and installs no agent

### Requirement: The board is read as versioned data

The system SHALL read tasks and the task list through the `--json` output of the board CLI, and SHALL
refuse an output whose schema it does not know. It SHALL drop from the pass, with an error in the log, a
task whose id or parent id is not a task id, because the dispatcher builds paths and branch names with it.

#### Scenario: The whole board is read

- **WHEN** the board holds more than 50 tasks
- **THEN** the pass sees every one of them

#### Scenario: An unknown schema fails the read

- **WHEN** the CLI answers with a schema number the dispatcher does not know
- **THEN** the read fails and the board counts as incomplete, instead of loading tasks with empty fields

#### Scenario: A tampered id is dropped

- **WHEN** a task file declares the id `T-7/../../x`
- **THEN** that task is dropped with an error, and the other tasks load

### Requirement: Maintenance runs before task selection on every pass

The system SHALL run a maintenance pass in every reconciler invocation, after the board
synchronization and before task selection: release locks whose PID is dead or whose age exceeds the
threshold, release slots with no running process, move tasks whose PR merged to `Done` — except a
task whose lock is still alive — recompute every parent's derived state, and commit pending board
changes.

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

- **WHEN** the maintenance pass finds a task assigned to this machine whose PR has merged
- **THEN** it moves that task to `Done` and recomputes its parent's derived state, ahead of
  selecting the next task to dispatch

### Requirement: A merged pull request closes its task whatever its checklists say

The system SHALL move a task whose PR merged to `Done` even when it has unticked acceptance criteria or
Definition-of-Done items, because the merge is a fact. No other status write SHALL skip the checklist check
of the CLI.

#### Scenario: A merged PR closes a task with unticked items

- **WHEN** the maintenance pass finds a merged PR for a task with one unticked acceptance criterion
- **THEN** the task moves to `Done`, and no other status write asks the CLI to skip its checklist check

### Requirement: The board commit takes the documents of Backlog.md 2

The system SHALL commit a Markdown file under `.backlog/docs/`, at any depth, when its front matter carries
a `doc-N` id, and the removal of one that carried it. It SHALL leave out, and name in the log, any other
file there with no id in its name.

#### Scenario: A document named after its title is committed

- **WHEN** `backlog doc create "Desktop application"` wrote `.backlog/docs/Desktop-application.md`
- **THEN** the next board commit contains it

#### Scenario: A foreign file stays out

- **WHEN** `.backlog/docs/dataset/README.md` has no front matter with a `doc-N` id
- **THEN** the board commit leaves it out and the log names it

### Requirement: A task with an unanswered question is not launched

The system SHALL move a selected `Queued` task with a question that has no answer to `Blocked`, before it
takes a slot, with a comment that names each pending question and how to answer. This guard SHALL run after
the guards that refuse a declaration and before the ones that make a task wait. Answering a question SHALL
NOT queue the task: a person moves it to `Queued`.

#### Scenario: An open question blocks the task in the queue

- **WHEN** the selected task has two questions and only the first has an answer
- **THEN** the reconciler moves it to `Blocked` naming the second question by its number and first
  line, and no worker starts

#### Scenario: An answered task is launched

- **WHEN** every question of the selected task has at least one answer
- **THEN** this guard admits the task

#### Scenario: An open question outranks an unfinished dependency

- **WHEN** the selected task has an unanswered question and a dependency that is not `Done`
- **THEN** the reconciler moves it to `Blocked` for its question instead of leaving it `Queued`

### Requirement: The block notice names the open questions

The close of an attempt SHALL state in the `Blocked` comment it writes, and in its notification, which
questions of the task are unanswered. When an attempt ends in `needs-guidance` and the task has no
unanswered question, both SHALL say that the worker recorded none. When the board cannot be read, neither
SHALL claim anything about questions.

#### Scenario: The worker asked before it stopped

- **WHEN** an attempt ends in `needs-guidance` and the task has the unanswered questions 2 and 3
- **THEN** the comment and the notification name Q2 and Q3, and the comment says to answer them before the
  task returns to `Queued`

#### Scenario: The worker stopped without a question

- **WHEN** an attempt ends in `needs-guidance` and the task has no unanswered question
- **THEN** the comment and the notification say that the worker recorded no question

### Requirement: The last result event decides the outcome of an attempt

The system SHALL read the outcome and the report of an attempt from the LAST `result` event of its stream.
A session emits one `result` event each time it ends a turn, also when it only waits for a sub-agent.

#### Scenario: A report after an interim turn

- **WHEN** a stream carries a `result` event that says the session waits for a sub-agent, and a later one
  with the report
- **THEN** the `Blocked` comment carries the report

#### Scenario: A session that ends on a usage limit

- **WHEN** a stream carries a successful `result` event and its last one is an error
- **THEN** the attempt is a failure, not a completion

### Requirement: The board commit takes the project decisions

The system SHALL include in the board commit every change under `.backlog/decisions/`: a new decision, an
edited one and a removed one, whatever its status.

#### Scenario: A new decision reaches another clone

- **WHEN** a person records a decision in the main checkout and a pass runs there
- **THEN** the pass commits and pushes it, and another clone lists it after its own next pass

#### Scenario: An accepted decision does not stop the synchronization

- **WHEN** a decision that is already committed changes to accepted and a pass runs
- **THEN** the pass commits that change before the rebase and the synchronization finishes

### Requirement: One process at a time holds the single-flight lock

The system SHALL let one process at a time hold the single-flight lock of the main checkout, also when
several processes ask for it in the same instant. A lock whose process no longer exists SHALL be replaced.
A pass that finds the lock taken SHALL exit; a task creation SHALL wait for it, up to a fixed bound.

#### Scenario: Two processes ask at once

- **WHEN** several processes try to acquire a free lock in the same instant
- **THEN** exactly one acquires it and the others see its process id

#### Scenario: The holder died

- **WHEN** the lock names a process that no longer exists
- **THEN** the next process that asks acquires it

### Requirement: Only the reconciler and task creation commit the board

The system SHALL commit pending `.backlog/**` changes in the main checkout with a Conventional Commit
message and a `.backlog` pathspec, bypassing the repo hooks, while Backlog.md's `auto_commit` stays
`false`. Board state lives only in the main checkout, addressed via `BACKLOG_CWD`. The commit is pushed by
the board synchronization of the next pass. The creation of a task is the only other writer: it commits its
own task file and pushes it at once. Both write under the single-flight lock.

#### Scenario: Pending board changes are committed during maintenance

- **WHEN** the maintenance pass finds uncommitted changes under `.backlog/**` in the main checkout
- **THEN** it commits them with a Conventional Commit message (for example
  `chore(backlog): sync board state (T-12 -> In Progress)`) before selecting the next task to dispatch

#### Scenario: A file a person staged outside the board is not committed

- **WHEN** a person has staged a file outside `.backlog/` in the main checkout and the pass commits the
  board
- **THEN** the board commit contains only `.backlog/**` paths and the person's file stays staged

#### Scenario: A board commit runs no repository hook

- **WHEN** the pass or a creation commits the board
- **THEN** no hook of the repository runs, since on a dispatched attempt those files are working-tree
  content the worker could have written

#### Scenario: The commit of a creation holds one file

- **WHEN** a task is created while the main checkout has an untracked file of a person
- **THEN** the commit contains only the new task file and the other file does not change

#### Scenario: A change of a person outside the board stops a creation

- **WHEN** a task is created while the main checkout has an uncommitted change to a tracked file outside
  `.backlog/`
- **THEN** the command fails with that cause, creates nothing and leaves the change as it was
