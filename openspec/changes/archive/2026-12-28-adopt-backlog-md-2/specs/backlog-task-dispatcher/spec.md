## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: The maintenance pass precedes task selection on every pass

**Reason**: One of its scenarios is about the graph holder, which no longer exists.

**Migration**: "Maintenance runs before task selection on every pass" keeps the rest of it unchanged.
