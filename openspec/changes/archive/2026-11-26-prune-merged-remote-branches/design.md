# Design

## Context

`scripts/worktree/prune.ts` splits pure decision logic (`parseWorktreeList`, `classify`) from side effects behind the injected `PruneIO` interface, and `run()` applies the decisions. Today the apply loop calls `removeWorktree` (worktree kind) and then `deleteBranch` (`git branch -D`); nothing touches `origin` or the main checkout. A branch qualifies for removal only when its local head equals the merged pull request's `headRefOid`, so at apply time the local head IS the commit the remote branch must still point at.

The dispatcher already deletes remote `task/T-nn` branches after a merge (`scripts/backlog/maintenance.ts`, `deleteRemoteBranch`), treating an absent remote ref as the normal outcome. This change brings the interactive lane to the same behavior.

## Goals / Non-Goals

**Goals:**
- Delete the remote branch in the same step that deletes the local one, without ever deleting a commit pushed after the merge.
- End an applied run with the main checkout's `main` fast-forwarded to `origin/main`.

**Non-Goals:**
- Remote branches whose local branch no longer exists (the command only judges local branches). Leftovers from before this change are deleted by hand once.
- Remotes other than `origin`, and pulling any branch other than `main`.
- A flag to skip the remote deletion or the pull.

## Decisions

### D1 — Read the remote head first, then delete with a lease

For each removal, `run()` reads the remote head with `git ls-remote origin refs/heads/<branch>`:

| Remote head | Action |
| --- | --- |
| absent | nothing to delete; continue with the local branch |
| equals the pull request head | `git push --force-with-lease=refs/heads/<branch>:<head> origin --delete <branch>` |
| any other commit | report the reason, keep the local branch, mark the run failed |

Alternative considered: only `git push --delete` with the lease, classifying git's rejection. A lease that expects a commit rejects both an absent ref and a moved ref with the same "stale info" outcome, so the absent case — the normal one where GitHub deletes head branches — would read as a failure. The `ls-remote` read separates the three cases; the lease still closes the window between the read and the push. The exact stderr of each case is measured against a real bare remote during implementation, as `maintenance.ts` did for its own pattern.

### D2 — Order: worktree, remote branch, local branch

The remote deletion runs before `git branch -D`. If it fails, the local branch survives, the next `pnpm worktree:prune` judges it again and retries the remote deletion. The reverse order would lose the local ref that lets the command find the remote leftover.

### D3 — The decision carries the pull request head

`Decision` gains the merged pull request's head commit for `remove` decisions, filled by `judgeBranch`. `classify` keeps its rules; `run()` uses the field as the expected remote head and the lease value. The dry-run line for a `remove` decision states that the remote branch is deleted too.

### D4 — Fast-forward pull of the main checkout

After the removal loop, with `--yes`, `run()` reads the main checkout's branch from the first porcelain entry it already parses. When that branch is `main`, it runs `git -C <main checkout> pull --ff-only origin main`; otherwise it prints that the main checkout is not on `main` and does not pull. The pull runs even when nothing was removed or a removal failed: it is independent of them, and a failure of either sets the non-zero exit code. `--ff-only` never creates a merge commit, and when local `main` diverged git refuses and its error is printed — the problem stays visible.

### D5 — New `PruneIO` methods

`remoteBranchHead(branch): string | null`, `deleteRemoteBranch(branch, expectedHead): void`, `pullMain(mainCheckoutPath): void`. Each real implementation is a single git call, so the logic stays in `run()` and is testable with the fake IO.

### D6 — Test strategy

TDD with `pnpm test:worktree` (`node --test` via tsx over `scripts/worktree/*.test.ts`). The fake IO in `prune.test.ts` records calls; new `run` tests assert the ordered calls (`worktree remove`, `push --delete`, `branch -D`, `pull`) for: remote present and equal, remote absent, remote moved, dry run, main checkout on another branch, pull failure. The "remote present and equal" test fails if the remote deletion is removed (acceptance criterion #3).

## Risks / Trade-offs

- [The developer has no push rights or no network] → the remote step fails visibly, the local branch survives, and the command exits non-zero. The Worktree Gate already needed push rights to open the pull request.
- [The main checkout has uncommitted changes that the fast-forward would overwrite] → git refuses the pull and prints which files; the command exits non-zero and the developer resolves it.
- [The dispatcher commits in the main checkout at the same time] → `--ff-only` refuses on divergence; nothing is merged silently.

## Migration Plan

The packager regenerates `packages/cli/src/templates/monorepo/scripts/worktree/**`; scaffolded solutions receive it on their next `catalyst upgrade`. No data migration. Rollback is reverting the commit.
