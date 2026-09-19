## Context

See proposal.md for the incident and the motivation. What shapes the approach:

- `dependencies` in each task's front matter is already the single source of order, and guard 3
  (`checkDependencies`) already enforces it: an unfinished dependency is a WAIT, an unknown id is a
  block. Queueing early is harmless. Nothing here changes that.
- Backlog.md 1.51.0 exposes one config callback, `onStatusChange`. Measured in the binary: it fires
  only in the update path and only when the status changed — never on create, never on a
  `--depends-on` edit — and it already launches the dispatcher. Four events change the graph
  (create, dependency edit, `Done`, archive); the maintenance pass is the only process that
  eventually sees all four.
- The terminal board shows tasks and nothing else. Measured with the owner: neither the card nor
  the detail popup shows dependencies; only `task view --plain`, the web UI and the front matter
  do. Probe task T-112 proved that a plain-text description keeps its indentation in the popup.
- `.backlog/` is on the hard path list: a dispatched worker can never write there, so a view that
  tasks maintain is impossible on the headless path. The view has to be derived.
- `scripts/packager/monorepo.mjs` ships `scripts/backlog/**` and the `catalyst-backlog` skill to
  scaffolded applications. Nothing in this change may assume this repository's task ids.
- `maintenance.ts` reaches the outside world through injected collaborators (`MaintenanceBacklog`,
  `MaintenanceGit`, …). `Board.complete` already exists to stop derivations over a partial read.

## Goals / Non-Goals

**Goals:**

- One pure function owns the rendering; the command, the holder refresh and the tests all call it.
- An AI that moves task states has an always-current, line-per-task text to read, and a mechanical
  refusal when it queues a task declared supervised.
- A board that did not change costs nothing: no edit, no commit.

**Non-Goals:**

- Deciding WHICH mode a task should carry. The supervisor PRD (`.backlog/docs/doc-6`) derives that
  rule from the «Registro de ejecución» records; here the value is declared by judgement.
- Mechanical detection of missing dependencies (a guard or a lint). See decision 6.
- Showing the graph in the web UI, or drawing edges between cards.
- A guard keyed on the development mode (Framework vs Solution). The dispatcher has no notion of
  it, and "a solution task never touches the generator" is already a rule of that other axis; a
  scaffolded application has no `packages/cli/` at all.

## Decisions

### 1. Flat list, not a tree

Dependencies form a DAG. The tree prototype printed T-107 and T-108 twice with an "already listed"
marker, and the reader had to rebuild the truth. The flat list puts every task on one
self-contained line, which is also what a line-oriented AI consumer parses without state:

```
LISTAS — sin dependencias abiertas
  T-110 [In Progress]
  T-111 [To Do]
EN ESPERA
  T-106 [To Do]  espera a: T-110
  T-108 [To Do]  espera a: T-106, T-109
```

The waiting section is a topological order (Kahn), ties broken by numeric task id so the output is
stable and a no-change pass compares equal. A dependency cycle cannot be ordered: the tasks in it
are listed last, in id order, each still naming what it waits for. The owner chose this format over
the tree after reading the board from it correctly.

A parent's open subtasks count as things it waits for, beside its declared dependencies. That is
not an inference: the board records the parent/subtask link, the parent's state is derived from its
children, and the dispatcher never starts a parent before they close. Listing such a parent as
ready would contradict what the board itself knows. The rule lives in the view only; the dependency
guard and the parent derivation are untouched.

*Alternative — Mermaid in a generated file:* rejected by the owner; a loose file is not visible on
the terminal board.

### 1b. The reader counts direct dependencies only

The dispatcher reads dependencies from the tree `backlog task view --plain` prints. That tree nests
each dependency's own dependencies, prefixing a nested branch with `│` when a sibling follows and
with plain spaces when none does. The reader allowed leading whitespace, so it took the children of
the LAST direct branch for direct dependencies and ignored the children of every other branch —
measured on the live board, where a task declaring two dependencies was read as waiting for three.

| Option | Verdict |
| --- | --- |
| Direct (unindented) branches only | **Chosen.** It is what the task declares, and what the CLI's own heading counts ("2 direct, 3 total"). |
| Read the whole chain, `│`-prefixed branches included | Rejected: guard 3 gains nothing — a direct dependency cannot reach `Done` before what it waits for — and the view would print links nobody declared. |
| Leave it | Rejected: the outcome depends on the order of sibling branches, which is an accident and not a rule. |

A test pinned the accidental reading for a single chain (one direct branch, its chain nested under
it with spaces); it now expects the one direct id.

### 2. The holder is found by the label `board:graph`

| Option | Verdict |
| --- | --- |
| Label `board:graph` | **Chosen.** Declarative, visible on the card, survives the packager. |
| Key in `.backlog/config.yml` | Rejected: whether Backlog.md preserves an unknown key on its own config rewrites is unmeasured, and the config is a hard-path file. |
| Fixed id `T-112` in code | Rejected: wrong on every scaffolded board. |

Zero holders is a valid state (the feature is simply off, as on a freshly scaffolded board). Two or
more is an ambiguity, and the view is written to none of them. A log line alone would leave both
cards silently stale, on every pass, in a file nobody reads; so each holder receives instead a short
notice naming every task that carries the label and saying to keep it on one. It is written under
the same write-on-difference rule, so it costs one edit and then nothing, and it shows up where the
owner actually looks. The command still ends non-zero: the refresh it was asked for did not happen.

### 3. `mode:` is mandatory, and a missing value is never read as a default

| Option | Verdict |
| --- | --- |
| Mandatory; missing → guard 1 "sin triage" | **Chosen.** |
| Optional; missing = headless | Rejected: forgetting the label makes a task dispatchable — the unsafe default for an AI operator. |
| Optional; missing = supervised | Rejected: it is mandatory in effect, but says so through an inference instead of a declaration. |

This is the project's own golden rule applied to the board: the declaration decides, the tooling
infers nothing. Guard 1 already blocks a missing `tier`/`lane`/`path` with a message naming the
gap; `mode` joins that check. `worker-edit.ts --subtask` requires exactly one `mode:` for the same
reason it requires the other four — a headless split otherwise mints tasks guard 1 would block.

### 4. The supervised-mode guard is guard 0: it runs before every other

A supervised task has one true verdict. Anywhere later in the chain, another guard answers first
with something misleading: left behind the dependency guard it would sit `Queued` until the
dependency merged and only then say it could never have been dispatched; left behind guard 1 it is
first blocked for a missing test command. That second case is the common one, not the rare one — a
supervised task is often supervised BECAUSE its verification is not a command the close can run
(a catalog validation, a measurement in a browser), so "add a `Test command:`" asks for something
that cannot be given, and the real cause costs a second `Blocked` round trip. A task with no `mode`
passes guard 0 and blocks at guard 1 as incomplete triage.

The comment names both exits: work it in a session (`To Do`), or relabel and re-queue — `Blocked`
is the one state where labels are open again. It gives the exact edit, removing `mode:supervised`
and adding `mode:headless` in one command, because `--add-label` appends.

*Rejected — reading two `mode:` labels on one task as "no mode":* a net under a problem that is
visible on the card and born in the instruction. The instruction is what gets fixed.

### 4b. `scripts/backlog/` becomes supervised-only; `packages/cli/` stays dispatchable

Both sat on the soft list (`HUMAN_REVIEW_PATHS`): dispatched, pull request marked for a person.
The owner's concern — a solution task has no business touching either — splits in two once
measured:

| Path | In a scaffolded app | Decision |
| --- | --- | --- |
| `packages/cli/` | Does not exist (`scripts/packager/monorepo.mjs` excludes it) | Stays soft. Only this repository can reach it, where it is legitimate framework work with the widest test net (the generator suite) and a marked pull request. |
| `scripts/backlog/` | Ships with the scaffold | Moves to `SUPERVISED_ONLY_PATHS` (guard 1e), beside `core-back`/`core-front`. |

The reason is the one that list already states: nothing in the slot executes these files — the
dispatcher runs from the main checkout, which is why the path was measured as not HARD — but the
decision is architectural. It leaves `HUMAN_REVIEW_PATHS`, since a path the close refuses on both
lanes can never reach the "admitted, marked" outcome that list describes. The cost is low: a
`bc:harness` task already needs a real incident behind it, so there are few.

Known limit: this rests on the principle, not on failure data. The «Registro de ejecución» records
of the harness tasks already dispatched exist and nobody has aggregated them.

Guard 1e existed in code and was absent from the dispatcher spec; this change documents it, which
is why the requirement's count goes from ten to twelve with one new guard.

### 4d. Keeping the path lists and their documentation together

The constants in `guards.ts` are the only thing the dispatcher executes. Their contents were also
written out as prose in the `catalyst-backlog` skill and in the README's list table (every row of
it, not only this list), and a stale copy misleads exactly the reader this change cares about: the
AI that creates a task reads the skill, not `guards.ts`.

So the copies go. The skill and the README table stop enumerating paths: each entry keeps the
constant's name, its kind, its effect and its reason — what the code does not say — and the paths
are read in `guards.ts` (and `MIRROR_OUTPUT_PREFIXES` in `close.ts`). One list, nothing to keep in
step.

The spec is the one replica left, by necessity: a scenario without concrete paths cannot be tested.
It is covered by how the list changes — a by-policy list is an architectural decision that goes
through OpenSpec, where the delta is mandatory — and `guards.test.ts` pins the list's exact
contents, so no change to it passes unnoticed.

*Alternatives rejected:* a failure message on the pinning test naming the documents to update
(pointless once there is no copy to update); a drift test reading the documents (a new kind of
test for a list that changes a couple of times a year).

### 4c. The floor under `mode:` — what forces `supervised` at creation

Choosing a task's mode is part of decomposing the work between the developer and the AI, and this
change does not derive it. It does set a floor. At creation the orchestrator checks the declared
files against every path the dispatcher refuses on both lanes — `SUPERVISED_ONLY_PATHS`,
`SLOT_EXECUTED_PATHS`, `SLOT_EXECUTED_BASENAMES`, the `.claude` segment, and the packager's mirror
output — and when one matches it sets `mode:supervised` and tells the developer so in one line,
with the path as evidence. The skill points at those constants instead of copying the paths, so
there is no second list to drift. `mode:headless` on such a task is not a preference, it is a
contradiction the queue would only report later as `Blocked`.

Beyond the floor the skill lists SIGNALS, not rules, that the orchestrator raises during the
decomposition and the developer decides: a criterion that needs a human eye, a decision reserved
to a person, a read or migration of the shared database, a foreseen new architectural artifact, a
large `.origin` reconciliation, a cause that may differ from the one described.

### 5. Holder refresh: a maintenance step between parent recomputation and the board commit

- Two REQUIRED `MaintenanceBacklog` members, one to read a task's description and one to replace
  it, wired in `dispatch.ts` like the other collaborators. Required and not optional: an optional
  member behind an `if (present)` gate is a silent off-switch — a change that stops passing one
  would disable the refresh with no error and no failing test — whereas a required one makes that
  same change fail to compile, at the place it was made.
- Skipped when `Board.complete` is false: a partial board would list a waiting task as ready.
- Compares the rendered text (header included) with the holder's current description and writes
  only on a difference. The header is constant text, so it never causes a diff by itself.
- Placed before the commit step so the refresh rides in the same `chore(backlog): sync board state`
  commit as its cause. Wrapped so any failure is recorded in the pass result and swallowed.

`pnpm backlog:graph` prints and touches nothing. `pnpm backlog:graph --write` reuses the same
function for an immediate refresh of the holder. It resolves the board through `BACKLOG_CWD`/the
main checkout exactly as the dispatcher does: a board edit run from a worktree operates a blind
reconciler (measured, T-4 reopened).

*Alternative — hang the refresh on `onStatusChange`:* rejected; it misses create and dependency
edits, and a view that is right only sometimes is worse than none.

### 6. Detection stays a judgement step in the skill

Measured on the incident board with an exact-path comparison: it found T-106/T-108/T-109 and missed
both T-110 (declares the parent directory) and T-107 (different files; a generator change
invalidates its regenerated output). Prefix matching would recover the second kind and drown in
the other direction: `frontend/src/app/domains/` overlaps nearly everything. So the skill gives the
orchestrator a listing command and the three levels to check, and the orchestrator proposes links
with evidence. No script, no guard.

### 7. Test strategy

Hand-written logic, test-first, with the directory's runner: `pnpm test:backlog`
(`node --import tsx --test "scripts/backlog/**/*.test.ts"`). `graph.ts` is a pure function over
`Board`, tested with literal boards (ready, waiting, two parents, `Done` dependency, unknown id,
cycle, holder excluded, stable order). The guard and the maintenance step are tested through the
existing `guards.test.ts`/`maintenance.test.ts` fakes. Every new test must fail when the logic it
covers is broken — in particular the no-change test asserts that the write collaborator was NOT
called, not merely that the description is equal afterwards.

## Risks / Trade-offs

- [The view shows declared links only, so "ready" can be read as "safe"] → The holder header says
  so in its first line, and the skill repeats it. The view is as good as the detection step.
- [`mode:` mandatory breaks every unlabelled `Queued` task at merge] → The migration labels the
  open tasks first; a task that still slips through lands in `Blocked` with a message naming the
  missing label, which is recoverable in one edit.
- [One more board write in a pass that already has documented collisions between concurrent
  passes] → Write-on-difference makes two concurrent passes converge on the same text; the second
  finds no difference. The step cannot fail the pass.
- [A `tier:complex` parent that declares a supervised-only path, or carries `mode:supervised`,
  loses its one automated close attempt: the dispatcher enqueues it, writes the "enqueued" marker,
  and guard 0 or 1e then blocks it, although the close brief writes no implementation] → Accepted
  by the owner as policy, not worked around: a harness or supervised parent is closed by a person in
  a session. The parent lands in `Blocked` with its cause, where every field is open again, and a
  manual re-queue still runs the close brief. The same already held for a parent declaring the
  framework packages or a hard path. Revisit only if it proves tedious in practice; exempting the
  close attempt from the declared-path and mode guards is the alternative, and it changes guard
  behaviour that predates this change. No such parent exists on the board today.
- [The refresh replaces the WHOLE description of whatever task carries `board:graph`, without
  looking at what it replaces: the view on a single holder, the ambiguity notice on each of several.
  A real task labelled by mistake loses its description — its `Test command:` and `Files to touch:`
  lines with it — the pass commits the loss, and if that task was `Queued` or `In Progress` its close
  then fails the board-integrity check] → Accepted by the owner: the label is the declaration, and
  the text is recoverable from git history. Writing only over an empty or generated description was
  considered and not taken.
- [A fake task in `To Do` counts as pending work in `backlog overview`] → Accepted by the owner: a
  task is the only thing the terminal board shows.
- [Someone edits the holder by hand] → The next pass overwrites it; the header says not to.

## Migration Plan

1. Merge the code. Until step 2, an unlabelled task that is queued blocks with "sin triage".
2. From the main checkout: add `mode:` to every task that is not `Done` — `In Progress` ones
   included — with the owner deciding each value. Add `board:graph` and `mode:supervised` to the
   graph-holder task. An `In Progress` task can receive the label safely: the close compares the
   title, the description lines, the criteria and the parent against its launch snapshot, never the
   labels. It has to receive it, because a `tier:complex` parent is `In Progress` for its whole life
   and is moved to `Queued` by the dispatcher itself for its one automated close attempt; without
   `mode` guard 1 would block that attempt, and the marker that says it was enqueued is already
   written by then.
3. Regenerate the packager mirror before the push.

Rollback: revert the merge. The labels left on the board are inert without the guard.
