# Proposal

Backlog task: T-533.

## Why

Catalyst was built on Backlog.md 1.57.4 and does not work with version 2. Measured on 2026-12-27 with
2.1.0: the text of `task view --plain` changed, so the dispatcher read every task as `Unknown`, and
`task list --plain` stops at 50 of 392 tasks. Neither failure raises an error. The first project command
of 2.x also converts the board data without asking.

Version 2 brings its own dependency view: `backlog task flow`, the Flow view of the browser and the `V`
key of the terminal board. It computes on each call what Catalyst renders with `scripts/backlog/graph.ts`
and stores in a holder task through a CI workflow. On the real board both list the same 13 ready tasks and
the same 2 waiting ones. The holder now does harm: the flow counts it as open work, and on two of our
boards recommends it as the next task.

## What Changes

- **BREAKING** The dispatcher reads the board through `--json` and needs Backlog.md 2.1 or a later 2.x.
  Each pass, and `backlog:daemon install`, asks the CLI for its version before any project command, and
  stops with one clear message on any other version. Asking for the version converts no data.
- A task whose PR merged reaches `Done` even with unticked checklist items, which 2.x refuses without
  `--force`.
- **BREAKING** The dependency view is removed: `pnpm backlog:graph`, `graph.ts`, `graph-cli.ts`, the graph
  workflow, the `board:graph` label and the holder task. `backlog task flow` replaces it.
- `catalyst new` no longer creates a task, so it no longer needs the `backlog` binary.
- The README of the dispatcher says when and how to update the global CLI and the data of a project,
  including one generated before this change.

Declaring dependencies does not change: the AI proposes them when it creates a task (section 4.1 of the
`catalyst-backlog` skill), and the dispatcher waits for them.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `backlog-dependency-graph`: every requirement is removed; the capability ends.
- `scaffold-harness-runtime`: the template no longer ships the graph workflow, and `catalyst new` creates
  no holder task.
- `backlog-task-dispatcher`: the dispatcher refuses an unsupported CLI before it reads the board, and the
  requirements that name the holder stop doing so.

## Processes affected

None

## Business rules affected

None

## Harness rules applicable

- HR-ARTIFACTS-001 COMPLY: the CLI template copy is regenerated with the packager, never edited by hand.

## Impact

- `scripts/backlog/`, `.claude/skills/catalyst-backlog/`, `.claude/commands/polish.md`, `package.json`,
  `.backlog/config.yml`, `.github/workflows/`, `scripts/packager/`,
  `packages/cli/src/generator/handlers/monorepo.handler.ts` and the generated template.
- Every developer updates the global CLI in the same moment this change is merged, in every project of the
  machine that runs a dispatcher: the new code refuses 1.x, and the old code misreads 2.x.
