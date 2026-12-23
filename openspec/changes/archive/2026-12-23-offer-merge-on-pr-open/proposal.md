# Proposal

Backlog task: T-526

## Why

After the orchestrator opens a pull request, the developer still has to watch the CI, merge, report the merge and confirm the cleanup, even when there is nothing left to review. In T-525 that cost four developer messages for two pull requests.

## What Changes

- When the orchestrator opens a pull request in an interactive session, it asks the developer whether it should merge the pull request and clean up on their behalf. The answer covers that pull request only.
- On yes, it watches the checks in the background. When every check passes it merges with a merge commit and runs `pnpm worktree:prune --yes` with no further question. When a check fails or the pull request conflicts, it reports the error and does not merge.
- On no, the current path stays as it is: the developer merges and reports it, sees the prune list and confirms.
- A dispatched run never asks and never merges.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worktree-prune`: the orchestrator may run the cleanup with `--yes` without showing the list first, when the developer delegated the merge of that pull request.

## Processes affected

None

## Business rules affected

None

## Harness rules applicable

None

## Impact

- `CLAUDE.md`, Worktree Gate, the «On completion» bullet.
- `openspec/specs/worktree-prune/spec.md`, through this delta.
- `packages/cli/src/templates/`, the generated mirror: scaffolded projects inherit the behavior.
- No script, hook, npm script or CI workflow changes. The orchestrator uses the `gh` CLI, which the worktree cleanup already requires.
