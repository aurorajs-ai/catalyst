# Tasks

## 1. Measure git's real behavior

- [x] 1.1 Against a throwaway bare remote in a temp directory, run `git ls-remote origin refs/heads/<b>` and `git push --force-with-lease=refs/heads/<b>:<oid> origin --delete <b>` for the three cases (equal, absent, moved) and `git pull --ff-only origin main` on a diverged `main`; record the exit codes and stderr in the PR description, and verify they match design D1/D4 (if not, update design.md before coding)

## 2. Remote branch deletion

- [x] 2.1 Write failing `run` tests in `scripts/worktree/prune.test.ts`: remote head equals the pull request head → calls in order `worktree remove`, `push --delete` with the lease, `branch -D`; remote absent → no push, `branch -D`, exit 0; remote moved → no push, no `branch -D`, reason printed, exit 1; dry run → no push and the `remove` line names the remote deletion. Verify with `pnpm test:worktree` that they fail
- [x] 2.2 Add the pull request head to `Decision` for `remove` verdicts (design D3) and add `remoteBranchHead` and `deleteRemoteBranch` to `PruneIO` and `realIO` (design D5); implement the D1 table and D2 order in `run()`; verify the 2.1 tests pass with `pnpm test:worktree`
- [x] 2.3 Verify the 2.1 "remote equals" test fails when the `deleteRemoteBranch` call is removed from `run()`, then restore it (acceptance criterion #3)

## 3. Main checkout update

- [x] 3.1 Write failing `run` tests: `--yes` with the main checkout on `main` → `pull` is the last call; main checkout on another branch → no pull and the message printed; `pullMain` throws → git's error printed and exit 1; dry run → no pull. Verify with `pnpm test:worktree` that they fail
- [x] 3.2 Add `pullMain` to `PruneIO` and `realIO` (`git -C <path> pull --ff-only origin main`) and call it from `run()` after the removal loop per design D4; verify the 3.1 tests pass with `pnpm test:worktree`

## 4. Mirror and quality

- [x] 4.1 Regenerate the CLI template mirror with the packager and verify `packages/cli/src/templates/monorepo/scripts/worktree/prune.ts` and `prune.test.ts` equal their sources (mirror drift check clean)
- [x] 4.2 Run Prettier and the barrels lint on the diff and verify both pass — `scripts/` is outside every Prettier workspace by design (`PRETTIER_WORKSPACES` in `scripts/backlog/close.ts`), so the files keep their existing 120-column style; `pnpm hr:lint-barrels` reports only pre-existing HR-BARRELS-005 hits in `backend/`/`frontend/`, none under `scripts/worktree/`

## 5. Reviews

- [x] 5.1 Review the `harness` processes with `/processes:check` and the business rules with `/business-rules:check`; record `sin cambios` or the updated ids in the Backlog task T-454 (acceptance criterion #4) — sin cambios: `blueprint/harness/` does not exist (no `processes.yaml`, no business-rules file) and `blueprint/business-rules-index.json` has no `harness` entry
- [x] 5.2 Review the technical documentation with `catalyst-docs-from-spec` (task and diff); record `sin cambios` or the docs PR in T-454 (acceptance criterion #5) — sin cambios: no page of the docs site mentions `worktree:prune` or the `worktree-prune` capability, so no existing page describes the changed behavior
- [x] 5.3 SPEC CONFORMITY: in fresh context, a read-only verifier walks every requirement and scenario of `specs/worktree-prune/spec.md` in this change and classifies each as implemented, partial or missing with file:line and the covering test; any partial or missing item returns to groups 2–3 before 5.4
- [x] 5.4 FINAL verification: one blind judge (`judgment-day`, single-judge mode) in fresh context over the diff; fix verified findings and verify `pnpm test:worktree` passes afterwards

## Workflow follow-up

- Open the PR to `main` from `task/T-454` after every acceptance criterion of T-454 is ticked with evidence.
- After merge, archive the change with `/openspec-archive-change`; the archive drops the false premise from `openspec/specs/worktree-prune/spec.md` (acceptance criterion #1).
- Delete by hand the leftover remote branch `fix/batch-progress-from-position` in `syscover/tradichem-pp-aurora` (it predates this change and has no local branch to judge).
