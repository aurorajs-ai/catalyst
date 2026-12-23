# Tasks

## 1. Worktree Gate

- [x] 1.1 In `CLAUDE.md`, Worktree Gate, extend the «On completion» bullet with the merge offer: ask on every pull request opened in a session, the yes path (watch, decide on what GitHub reports, merge pinned to the approved commit, `worktree:prune --yes`), the failure path and the no path. Verify each scenario of the delta spec against the text.
- [x] 1.2 In `CLAUDE.md`, «Headless execution», state in the Worktree Gate bullet that a dispatched run never offers nor performs the merge. Verify with a search that no other text in `CLAUDE.md`, `.claude/` or `scripts/backlog/README.md` contradicts both paths.
- [x] 1.3 Run `node scripts/packager/publish.mjs`. Verify that a second run leaves `git status` unchanged and that `pnpm test:packager` passes.

## 2. Verification

- [x] 2.1 SPEC CONFORMITY and defect review in fresh context, not by the implementer: one blind judge (`judgment-day`, single-judge mode) classifies every scenario of the delta as implemented, partial or missing with file:line, and reports contradictions. Verify that no verified severe finding stays open.
- [x] 2.2 Run `openspec validate offer-merge-on-pr-open --strict`, `pnpm processes:validate`, `pnpm br:check`, `pnpm test:backlog` and `pnpm cli:test`. Verify that all pass.

## Workflow follow-up

- Archive the change, regenerate the mirror and open the pull request.
- Make the offer on that pull request: it is the first real use of the behavior.
- Review the technical documentation with `catalyst-docs-from-spec` and record the outcome in T-526.
