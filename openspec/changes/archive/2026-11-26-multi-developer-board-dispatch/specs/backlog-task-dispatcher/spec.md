## ADDED Requirements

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

### Requirement: The maintenance pass precedes task selection on every pass

The system SHALL run a maintenance pass in every reconciler invocation, after the board
synchronization and before task selection: release locks whose PID is dead or whose age exceeds the
threshold, release slots with no running process, move tasks whose PR merged to `Done` — except a
task whose lock is still alive — recompute every parent's derived state, and commit pending board
changes. It SHALL NOT refresh the graph-holder task.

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

#### Scenario: The maintenance pass never writes the graph holder

- **WHEN** a dependency was added to a task since the previous pass
- **THEN** the pass leaves the graph-holder task's description unchanged, since the graph workflow
  is its only writer

### Requirement: The reconciler is the only local writer of board commits

The system SHALL commit pending `.backlog/**` changes in the main checkout with a Conventional Commit
message and a `.backlog` pathspec, bypassing the repo hooks, while Backlog.md's `auto_commit` stays
`false`. Board state lives only in the main checkout, addressed via `BACKLOG_CWD`. The commit is
pushed by the board synchronization of the next pass.

#### Scenario: Pending board changes are committed during maintenance

- **WHEN** the maintenance pass finds uncommitted changes under `.backlog/**` in the main checkout
- **THEN** it commits them with a Conventional Commit message (for example
  `chore(backlog): sync board state (T-12 -> In Progress)`) before selecting the next task to
  dispatch

#### Scenario: A file a person staged outside the board is not committed

- **WHEN** a person has staged a file outside `.backlog/` in the main checkout and the pass commits
  the board
- **THEN** the board commit contains only `.backlog/**` paths and the person's file stays staged

#### Scenario: A board commit runs no repository hook

- **WHEN** the pass commits the board
- **THEN** no hook of the repository runs, since on a dispatched attempt those files are working-tree
  content the worker could have written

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

## MODIFIED Requirements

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
wait depend on the order the board happens to print sibling branches in, and would show, in the
dependency view, a link nobody declared. A direct dependency cannot reach `Done` before what it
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

### Requirement: Maintenance pass precedes task selection

**Reason**: The requirement made the reconciler refresh the graph-holder task and act on every task of
the board, and its commits never left the machine. With several developers each task has one writer,
the holder moves to a CI workflow, and board commits are pushed.

**Migration**: Replaced by "The maintenance pass precedes task selection on every pass", "The
reconciler is the only local writer of board commits" and "Maintenance acts only on tasks assigned
to this machine" in this capability, plus the graph workflow requirement of `backlog-dependency-graph`.
Code citing the old name updates its citation in the same change.
