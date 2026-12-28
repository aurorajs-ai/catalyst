# Delta: backlog-task-dispatcher

## MODIFIED Requirements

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
- **THEN** the worker's permissions deny the write, and the close's scope check reports any such
  change as a scope violation

### Requirement: Failure path preserves work before blocking

The system SHALL, on any dispatch failure, commit and push the worker's in-progress changes to
`task/<id>` before releasing the slot, save logs under
`.backlog/.dispatch/<id>/intento-N/`, and move the task to `Blocked` with the cause, an open
question if any, a branch/compare link, and the log path; if the push itself fails, the system
SHALL keep the slot held and leave the task `Blocked` for the reconciler to retry the push. The
system SHALL cap dispatch attempts at `dispatcher.json`'s configured `attempts` value, three by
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
in a fresh worker context that receives the prior `Blocked` comment in its
prompt.

#### Scenario: A re-queued task keeps its code

- **WHEN** a person moves a `Blocked` task back to `Queued` without deleting its remote branch
- **THEN** the next dispatch checks out the existing `task/<id>` branch and includes the prior
  Blocked comment in the new worker's prompt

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
run finish correctly and then fail at the close, which diffs and opens its PR against the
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

## ADDED Requirements

### Requirement: One worker profile

The system SHALL launch every dispatched task with one profile: a prompt naming the task, the full harness,
`dontAsk` permission mode with the explicit allowlist of `worker.settings.json`, a turn cap and a timeout. The
model SHALL be `claude-opus-5-6` for `path:direct` and for `path:sdd`, read from one field of
`dispatcher.json` and passed by its full name. The `path:` label SHALL decide the workflow, never the model.

#### Scenario: Both paths launch on the same model

- **WHEN** the dispatcher launches a task labeled `path:direct` and one labeled `path:sdd`
- **THEN** both launches carry `--model claude-opus-5-6`

#### Scenario: The configuration is the only source of the model

- **WHEN** a person changes the model in `dispatcher.json`
- **THEN** the next launch uses the new value, with no change in the code

#### Scenario: A task labeled for the retired local lane launches

- **WHEN** the dispatcher selects a valid task that still carries `lane:local`
- **THEN** it launches with the same profile and model as any other task, and no local server is asked

### Requirement: Dispatch concurrency cap

The system SHALL read the slot pool, the concurrency cap and the attempt cap from `dispatcher.json` rather
than from a code constant, defaulting to three slots and two concurrent dispatches.

#### Scenario: A third task waits

- **WHEN** two dispatched tasks hold slots and a third reaches selection
- **THEN** the no-free-slot guard leaves it `Queued`

#### Scenario: A slot registry written before the lanes were removed still loads

- **WHEN** `slots.json` holds entries with a `lane` field
- **THEN** the dispatcher reads them, ignores that field, and counts the occupied slots by their task

### Requirement: Ten dispatch guards over the selected task

The system SHALL evaluate ten guards over the selected `Queued` task, in a fixed order, before
acquiring a slot: (0) `mode:supervised` moves it to `Blocked`; (1) an incomplete declared contract
moves it to `Blocked`; (1c) a declared file reaching the hard, slot-executed path list moves it to
`Blocked`; (1d) a declared file under a `.claude` path segment moves it to `Blocked`; (1e) a
declared file under a supervised-only path moves it to `Blocked`; (1b) a loaded settings permission
rule broader than what the launch would grant, with no safe deny, moves it to
`Blocked`; (3) an unknown dependency moves it to
`Blocked`, an unfinished one leaves it `Queued` for re-evaluation; (4b) a subtask whose parent branch is missing from the remote moves it
to `Blocked`; (5) attempts exhausted against the configured cap moves it to `Blocked`; (6) no free
slot leaves it `Queued` and the reconciler returns.

The labels are the ones the guards carry in the code, not a running count: `0`, `1b`, `1c`, `1d`,
`1e` and `4b` were added after the original six and keep the position they occupy, which is why
`1c` evaluates before `1b`. `2` and `4` only served the retired local lane; their numbers are not reused.

Guard 1 blocks for two distinct reasons, each with its own cause: missing `tier`/`path`/`mode` triage;
and a task whose `Test command:` line is absent or refused by the allowlist that the close's own triad
reads, so a line nothing may run is never dispatched.

Guards 1c and 1d run immediately after guard 1, before every other guard: a task that declares a
file the close can never admit — the harness's own settings, hook and script
directories, the package manifest, the lockfile, the dependency tree, or the board directory (guard
1c, the hard `SLOT_EXECUTED_PATHS`/`SLOT_EXECUTED_BASENAMES` lists), or any path carrying a
`.claude` segment at any depth (guard 1d, because `--permission-mode dontAsk` denies that Edit/Write
outright under every permission rule shape, so no settings change could ever make it
actionable) — can never be dispatched at all, so no later guard's verdict (a free-slot wait, a
parent-branch push) would be anything but misleading for it.

Guard 1c SHALL compare the task's DECLARED files against the HARD path list and SHALL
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
verification over the real diff remains the enforcing check.

Guard 1e runs with guards 1c and 1d and refuses by POLICY rather than by mechanics: the framework
packages both applications compile against (`packages/core-back/`, `packages/core-front/`) and the
dispatcher's own sources (`scripts/backlog/`). Nothing in the slot executes these files and no
permission denies the write; what is refused is the decision. A change to the framework reaches
every consumer at once, and a change to the dispatcher alters the machinery every later task is
judged by — and that machinery ships to scaffolded applications, where no solution task has any
business touching it. By the time such a change is a pull request its shape is settled, so a person
shapes it in a session instead. The close refuses the same paths, so a task that
reaches them without declaring them fails its attempt rather than slipping through.

Guard 1b runs after the triage checks: a settings `allow` rule this worker's
settings sources load may not be broader than a rule the launch itself grants, nor scope a file
tool the worker settings do not cover, because denying such a rule would revoke the launch's own grant and
not denying it would hand the worker a wider permission than anyone reviewed.

Guard 0 runs before every other guard: a task that declares `mode:supervised` needs a person in a
session, so it has exactly one true verdict, and any other — a missing test command, a declared
hard-list path, an unfinished dependency, a full slot pool — would be misleading. A supervised task often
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

Guard 4b runs after guard 3 and before guard 5: a subtask's parent `task/<parentId>`
branch must already exist on the remote before a slot is ever taken. Placed before guard 5/6 so a `push-pending` wait from guard 6 stays
reachable as a wait rather than becoming unreachable under an earlier terminal block. See "Slot
acquisition and branch resolution" below for why a missing parent branch is never silently routed
around instead.

#### Scenario: Missing triage blocks the task

- **WHEN** the selected task lacks one of `tier`, `path`, or `mode`
- **THEN** the reconciler moves it to `Blocked` with a "sin triage" comment and does not attempt
  slot acquisition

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
- **THEN** the reconciler moves it to `Blocked` with the same distinct cause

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

- **WHEN** every slot is occupied or the concurrency cap is reached
- **THEN** the task stays `Queued` and the reconciler returns without dispatching it, to be
  reconsidered on the next trigger

#### Scenario: An old lane label changes nothing

- **WHEN** the selected task carries `lane:local` or `lane:frontier` from before the lanes were removed
- **THEN** no guard reads it, and the task launches like one without the label

#### Scenario: A task with no declared files is dispatched

- **WHEN** the selected task declares no `Files to touch:` and its triage and test command are valid
- **THEN** no guard blocks it for that, and the close still checks the real diff against the refused paths

### Requirement: Order of the dispatch close

The system SHALL close a dispatch in this order: board integrity check, mechanical scope
verification, the format/lint/test triad, the CLI scaffold mirror regeneration,
the acceptance-criteria and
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
because the triad rewrites the attempt's source files, and before the acceptance gate because the gate
judges the tree that will be pushed. Because it runs after the scope verification, the mirror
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
- **THEN** it regenerates the mirror before the acceptance gate, so the mirror
  travels in the attempt's own commit and the pull request passes the drift check the worker itself
  is forbidden from satisfying

#### Scenario: An attempt touching no mirrored root does not run the packager

- **WHEN** the close reaches the mirror step after an attempt whose changed files lie outside every
  mirrored source root
- **THEN** the packager is not run at all, since a repository-wide copy for nothing would cost the
  attempt time

#### Scenario: A failing mirror regeneration blocks the attempt

- **WHEN** the packager fails while regenerating the mirror
- **THEN** the close fails the attempt with the packager's own error output, saving the work before
  blocking like any other mechanical step

#### Scenario: A hand-written mirror edit is still a scope violation

- **WHEN** the attempt itself changed a file under the CLI scaffold mirror before the close ran
- **THEN** the mechanical scope verification fails it, since the scope verdict is taken before the
  regeneration and the mirror is dispatcher-owned output rather than a worker's writing surface

#### Scenario: Close ends by draining the queue

- **WHEN** a dispatch close finishes releasing its slot and recomputing the parent state
- **THEN** the reconciler proceeds to select and dispatch the next eligible `Queued` task if a
  slot is free

### Requirement: Forbidden paths depend on whether the file executes in the slot

The system SHALL hold two path lists instead of one, separated by a single mechanical question — **does this
file execute inside the slot during the attempt or during the close?**

The HARD list SHALL contain the paths that execute — the harness's own settings and its local overlay, the
hook and script directories the harness runs after every edit, the version-control hooks the close's own
commit runs, the package manifest, the lockfile and the installed dependency tree the close runs Prettier, the
barrels lint and the task's test command with, the board directory that holds the criteria the attempt is
judged against, and the two script directories the close itself spawns from inside the slot (the packager it
runs to regenerate the mirror, and the barrels linter its mechanical triad runs) — and, matched by BASENAME at
any depth rather than as a path, the instruction file `CLAUDE.md`. A file on the HARD list is refused,
whether or not the task declared it.

The instruction file SHALL be on the HARD list because an instruction file written by one attempt is read by
the judges of that same attempt and by the NEXT attempt's worker: a failed close applies no mark of any kind, because its plan opens no
pull request, while the failure path still pushes the whole slot tree to the task branch and the retry restores
it into the slot. A mark that exists only on the path where the file is harmless is not a control over it.

The HARD list SHALL be justified in BOTH directions: every entry against the criterion, and the criterion
against an enumeration of everything the dispatch and the close actually execute or read from inside the slot —
the next attempt's worker included. Anything that enumeration reaches which is on neither list SHALL be
recorded by name, with the reason it is not listed.

The SOFT list SHALL contain the paths that no process reads as instructions, that are not on the path the
dispatcher itself runs from, and that no supervised-only refusal already covers: the generator package. A file
on the SOFT list SHALL NOT fail the scope verification; it marks the pull request for human
review instead.

The system SHALL NOT certify a SOFT-list file as inert during the attempt, because it is not: admitting the
diff at the scope check is what lets the close proceed to run the task's own declared test command inside the
slot, and a soft-list edit survives a failed attempt through the failure path's push and the retry's restore.
Every place the criterion is written down SHALL state both mechanisms rather than the inertness claim.

The system SHALL keep refusing the mirror directory the close's own regeneration writes: that
output is dispatcher-owned, taken after the scope verdict, and a worker's hand-written copy of it is a scope
violation regardless of the two lists above.

The scope verification SHALL NOT compare the real diff with the files the task declared.

Both lists, the basename list and the predicate that reads them SHALL live in the guards module, and the close
SHALL consume them from there, so that a pre-dispatch guard can read the same lists without closing an
import cycle.

#### Scenario: A hard-list file fails the close

- **WHEN** an attempt's real diff changes a file on the HARD list
- **THEN** the mechanical scope verification fails the attempt naming that file, exactly as it does today

#### Scenario: A soft-list file does not fail the close

- **WHEN** an attempt's real diff changes files on the SOFT list and no file on the HARD list
- **THEN** the mechanical scope verification passes and the close proceeds to the remaining steps

#### Scenario: A diff mixing both lists still fails

- **WHEN** an attempt's real diff changes a file on the SOFT list and a file on the HARD list
- **THEN** the scope verification fails naming the hard-list file, and the soft-list file does not soften the
  verdict

#### Scenario: The mirror directory is refused even though the generator package is soft

- **WHEN** an attempt's real diff contains a file the close's mirror regeneration owns, written by the worker
  before the close ran
- **THEN** the scope verification fails on that file, even though its parent package is on the SOFT list

#### Scenario: The instruction file is refused

- **WHEN** an attempt's real diff changes a file whose basename is the instruction file, declared or not, in any casing
- **THEN** the scope verification fails it and reports no soft-list file, because a failed
  attempt's copy of that file is restored into the slot for the next attempt's worker to read

#### Scenario: A directory the close spawns from is refused

- **WHEN** an attempt's real diff changes a file under a script directory the close itself executes from
  inside the slot — the packager it runs to regenerate the mirror, or the barrels linter of its mechanical
  triad
- **THEN** the scope verification fails the attempt, since that file is code the close runs
  minutes later with the dispatcher's own environment

## REMOVED Requirements

### Requirement: Lane capacity caps

**Reason**: There is one worker profile.

**Migration**: See "Dispatch concurrency cap".

### Requirement: Local-lane model readiness check

**Reason**: No worker runs on a local model server.

**Migration**: None. LM Studio is not needed.

### Requirement: Per-lane launch preparation

**Reason**: There is one worker profile and one model.

**Migration**: See "One worker profile".

### Requirement: Twelve dispatch guards over the selected task

**Reason**: Guards 2 and 4 only served the local lane.

**Migration**: See "Ten dispatch guards over the selected task", which keeps the rest of the text.

### Requirement: Dispatch close ordering

**Reason**: The close has no reviewer step.

**Migration**: See "Order of the dispatch close", which keeps the rest of the text.

### Requirement: Forbidden paths are split by whether the file executes in the slot

**Reason**: The refusals and the allowlist of the local lane ended.

**Migration**: See "Forbidden paths depend on whether the file executes in the slot", which keeps the rest of the text.
