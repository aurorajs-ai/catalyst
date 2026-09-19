## RENAMED Requirements

- FROM: `### Requirement: Ten dispatch guards over the selected task`
- TO: `### Requirement: Twelve dispatch guards over the selected task`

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

Guard 1 blocks for three distinct reasons, each with its own cause: missing `tier`/`lane`/`path`/`mode`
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

#### Scenario: A subtask blocks when its parent branch is missing from the remote

- **WHEN** the selected task has a parent and that parent's `task/<parentId>` branch does not exist
  on the remote
- **THEN** the reconciler moves it to `Blocked` naming the missing branch and any remote branch
  that mentions the parent's id, before any slot is taken

#### Scenario: No free slot leaves the task Queued

- **WHEN** every slot for the task's lane is currently occupied
- **THEN** the task stays `Queued` and the reconciler returns without dispatching it, to be
  reconsidered on the next trigger

### Requirement: Maintenance pass precedes task selection

The system SHALL run a maintenance pass at the start of every reconciler invocation, before
selecting a task to dispatch: releasing locks whose PID is dead or whose age exceeds the
configured threshold, releasing slots with no running process, moving tasks whose PR has merged
to `Done` — except a task whose lock is still alive, which is a live attempt its own close will
resolve — recomputing every parent task's derived state, refreshing the graph-holder task when the
dependency view changed, and committing any pending `.backlog/**`
changes in the main checkout with a Conventional Commit message and a `.backlog` pathspec, so the
commit takes the board and nothing a person had staged there. Backlog state lives only in the main
checkout, addressed via `BACKLOG_CWD`; `auto_commit` stays `false` so Backlog.md never commits on
its own — the reconciler is the only writer of board-state commits, and every commit it makes
bypasses the repo hooks, since on a dispatched attempt those hook files are working-tree content the
worker under dispatch could have written.

The graph-holder refresh (see the `backlog-dependency-graph` capability) writes only when the
rendered view differs from the holder's current description, so a pass over an unchanged board
produces no board change and no commit. It runs before the board commit, so a refresh and the
change that caused it land in the same commit. A failure in the refresh — no holder, more than one
holder, a write the CLI refuses — is reported and never stops the pass: closing merged tasks,
recomputing parents, committing the board and selecting a task all proceed as if the refresh had
not been attempted.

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

#### Scenario: An unchanged dependency view writes nothing

- **WHEN** the maintenance pass renders the dependency view and it equals the graph-holder task's
  description
- **THEN** the holder is not edited and the pass produces no board change on its account

#### Scenario: A changed dependency view refreshes the holder before the board commit

- **WHEN** a dependency was added to a task since the previous pass
- **THEN** the pass replaces the holder's description with the new view, and the board commit of
  that same pass includes it

#### Scenario: A failed holder refresh does not stop the pass

- **WHEN** the holder refresh fails
- **THEN** the pass reports the failure and still closes merged tasks, recomputes parent states,
  commits pending board changes and proceeds to task selection

#### Scenario: An incomplete board read skips the holder refresh

- **WHEN** the pass could not read every task of the board
- **THEN** it does not refresh the holder, since a view derived from part of the board would show
  a waiting task as ready

#### Scenario: A holder that cannot be read is not rewritten

- **WHEN** the pass cannot read the graph-holder task's current description
- **THEN** it records the failure and does not write the holder, since an unreadable description is
  not an empty one and rewriting it would commit a board change for content that did not change
