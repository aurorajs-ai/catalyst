## Why

The board cannot show which task waits for which, nothing detects a dependency that is missing
when a task is created, and no label says whether a task may run without a person. On 2026-09-16
and 17, T-106, T-108 and T-109 were created over the same two generator templates with empty
`dependencies`, and T-110 over the directory that contains them; only a manual audit found it. An
AI that moves tasks between states has nothing to read the order or the execution mode from.

Backlog task: T-113.

## What Changes

- **Dependency graph, derived.** A pure function renders the open tasks (`To Do`, `Queued`,
  `In Progress`, `Blocked`) as a flat list: the tasks that are ready, and the tasks that wait, each
  line naming what it waits for. It is a flat list and not a tree because dependencies form a DAG,
  and a tree repeats every task that has two parents.
- **Dependencies are read as declared.** The dispatcher's reader took a dependency of the LAST
  declared dependency for a direct one, because the board indents that branch with spaces. It now
  counts direct branches only, so the view shows no link that nobody declared. Guard 3 waits for
  the same tasks in practice.
- **`pnpm backlog:graph`.** Prints that list from the board as it is now. This is the interface an
  AI consumer uses. `--write` also refreshes the graph-holder task at once.
- **Graph-holder task.** One board task, identified by the label `board:graph` and pinned to the
  top of `To Do`, carries the rendered list as its description. A task is the only element the
  terminal kanban shows; its detail popup shows no dependencies, and a Backlog document is not on
  the board at all. The maintenance pass rewrites the description only when the rendered text
  changed, and a failure there never stops the rest of the pass.
- **`mode:` label, mandatory.** `mode:headless | mode:supervised` becomes the fifth required label.
  The value is declared, never inferred: a task without it is an incomplete triage.
- **Supervised-mode guard.** A `mode:supervised` task that reaches `Queued` moves to `Blocked` with
  the reason. **BREAKING** for the board: a `Queued` task with no `mode:` label is now blocked by
  guard 1 as "sin triage", so open tasks are labelled as part of this change.
- **`scripts/backlog/` becomes supervised-only.** It joins `packages/core-back/` and
  `packages/core-front/` in the policy list behind guard 1e, and leaves the soft list. The
  dispatcher ships to scaffolded applications, where no solution task should touch it;
  `packages/cli/` does not ship and stays dispatchable. The dispatcher spec never listed guard 1e;
  this change documents it. **BREAKING** for the board: a queued task that declares
  `scripts/backlog/` now blocks.
- **A floor under `mode:`.** At creation, a task whose declared files reach any path the dispatcher
  refuses on both lanes is labelled `mode:supervised`, and the orchestrator says so to the
  developer with the path as evidence. Above that floor the mode stays a joint decision; the skill
  lists the signals the orchestrator raises.
- **Dependency detection at creation.** The `catalyst-backlog` skill gains a step: compare the new
  task's `Files to touch:` with every open task at three levels — same file, a directory that
  contains the file, and an effect overlap (a generator change against a regeneration task) — and
  propose `--depends-on` with one line of evidence per link. It stays a judgement step: measured on
  the incident, exact-path comparison caught one of the three conflict kinds.
- **Not in this change.** Deriving WHICH mode a task should carry. That rule belongs to the
  supervisor PRD (`.backlog/docs/doc-6`), whose Phase 0 aggregates the «Registro de ejecución»
  records. This change adds only the declarative surface and its enforcement.

## Capabilities

### New Capabilities

- `backlog-dependency-graph`: the derived flat-list view of open-task dependencies, its command,
  and the graph-holder task that mirrors it on the terminal board.

### Modified Capabilities

- `backlog-task-lifecycle`: the label taxonomy gains the mandatory `mode:` label; task creation
  gains the dependency-detection step.
- `backlog-task-dispatcher`: guard 1 treats a missing `mode:` as incomplete triage; a new guard
  blocks a `mode:supervised` task in `Queued`; guard 1e is documented and extended to
  `scripts/backlog/`; the maintenance pass refreshes the graph-holder task.

## Business rules affected

None

## Harness rules applicable

None

## Impact

- `scripts/backlog/`: new `graph.ts` (+ test); `task-view.ts` and `types.ts` parse `mode`;
  `guards.ts` (guard 1 + the new guard); `maintenance.ts` (holder refresh); `worker-edit.ts`
  (`--subtask` label validation requires `mode:`); `README.md`.
- `package.json`: one script entry, `backlog:graph`. The file is on the dispatcher's hard path
  list, so this change is worked in an interactive session and never dispatched.
- `.claude/skills/catalyst-backlog/SKILL.md` and its two worker-facing siblings where they list
  the label set; `.claude/skills/REGISTRY.md` regenerated afterwards.
- Packager mirror: `scripts/packager/monorepo.mjs` ships `scripts/backlog/**` and the skill to
  scaffolded applications, so the mirror is regenerated before the push. This is also why the
  holder is found by label and not by a fixed task id.
- Board data: open tasks receive a `mode:` label; T-112 receives `board:graph` and
  `mode:supervised`. Tasks already `In Progress` are past the queue guards and are left as they
  are (their labels are frozen).
