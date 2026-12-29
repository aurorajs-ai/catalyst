# Proposal

Backlog task: T-538.

## Why

Two developers who create a task at the same time get the same number. Git does not detect it, because the
two files have different names, and the duplicate reaches `main`. Reproduced on 2026-12-28 with Backlog.md
2.1.0 and two clones: `backlog task list --json` exits with code 1 and the dispatcher reads an empty board.
On 2026-09-18 duplicates of another origin had already stopped the dispatcher (commit 99d4eba985).

`backlog doctor --fix` can renumber the task that was already published and does not correct its
dependencies. The author of Backlog.md discarded collision-free ids
(https://github.com/MrLesk/Backlog.md/issues/711).

## What Changes

- New command `pnpm backlog:create`, with the fields of `backlog task create`. It creates the task in the
  main checkout, publishes it on `main` at once, and shows its number only when that number is final.
- If another clone published first, the command undoes its own creation and creates the task again on the
  updated `main`. The order of arrival at the remote decides; nothing is renumbered.
- If the task cannot be published, the command fails, says that the task was not created, and leaves
  neither file nor commit.
- Creations on one machine take turns with each other and with the passes of the dispatcher. The lock of
  the dispatcher becomes atomic: today two processes that start together can both take it.
- The subtasks of a dispatched worker are published by the same command.
- The `catalyst-backlog` skill creates tasks only with `pnpm backlog:create`, says when to assign at
  creation, and forbids an edit of a task assigned to another developer, comments included.

Out of scope: tasks created by hand (browser or `backlog task create`), and the numbers of milestones,
documents and decisions.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `backlog-task-lifecycle`: publication of a task at creation, assignment at creation, and no edit of a
  task of another developer.
- `backlog-task-dispatcher`: exclusive single-flight lock, and a second writer of board commits.

## Processes affected

None

## Business rules affected

None

## Harness rules applicable

- HR-ARTIFACTS-001 COMPLY: the CLI template copy is regenerated with the packager, never edited by hand.

## Impact

- `scripts/backlog/` (new `create.ts`; `entry.ts`, `dispatch.ts` and `worker-edit.ts`), `package.json`, the
  `catalyst-backlog` skill, the README of the dispatcher and the generated template.
- Creating a task needs network access and permission to push to `main`.
- Generated projects receive the command with `catalyst new` and `catalyst upgrade`.
