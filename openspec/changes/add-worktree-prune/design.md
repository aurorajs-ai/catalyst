## Context

See proposal.md — Why. The repository allows squash merges, so a merged branch's commits are not ancestors of `main` and `git branch --merged` reports nothing. The reconciler (`scripts/backlog/maintenance.ts`) already deletes a dispatched task's local branch on Done, but it runs unattended under launchd and git refuses to delete a branch that a worktree has checked out. The packager mirrors `package.json` and `CLAUDE.md` to scaffolds and `monorepo-script-paths.test.mjs` fails when an emitted npm script points at a file that does not ship.

## Goals / Non-Goals

**Goals:**
- One deterministic decision per worktree and branch, testable without git or GitHub.
- No work is lost: a removal requires proof that the merged pull request contains exactly the local head.

**Non-Goals:**
- Remote branches (GitHub deletes them on merge).
- Other repositories (the docs project), dispatcher slots, automatic runs.

## Decisions

**D1. Pure classifier plus thin I/O.** `classify(input)` takes the parsed worktree list, the local branches with their head commits, the dirty state per worktree, the pull requests, and the current worktree root, and returns `{ target, kind: 'worktree' | 'branch', action: 'remove' | 'keep', reason }[]`. The I/O layer runs `git worktree list --porcelain`, `git for-each-ref refs/heads`, `git -C <wt> status --porcelain`, and one `gh pr list --state all --limit 1000 --json number,state,headRefName,headRefOid`. Alternative: decide inside the I/O loop — rejected, it makes every rule depend on a real repository to test.

**D2. Merge proof is the pull request head commit.** A branch qualifies only when its latest pull request is MERGED and `headRefOid` equals the local head. This works for squash, merge and rebase alike, and it detects a touch-up committed after the merge. Alternative: `git branch --merged` or `[gone]` upstream — rejected, squash defeats the first and a closed-unmerged pull request also deletes the remote branch.

**D3. Several pull requests per branch.** The most recent one (highest number) decides. An OPEN one anywhere wins and keeps the branch.

**D4. Removal order and safety.** `git worktree remove <path>` without `--force` (git itself refuses a dirty tree, a second guard), then `git branch -D <branch>`, then `git worktree prune`. A failure on one target is reported and the run continues with the next; the exit code is non-zero if any removal failed.

**D5. Scope of candidates.** Worktrees: entries whose path is under `<main>/.claude/worktrees/`, not named `dispatch-*`, with a branch (not detached). The worktree whose root equals `git rev-parse --show-toplevel` of the current directory is kept. Branches: every local branch except the default branch and those checked out in any worktree.

**D6. Location and shipping.** `scripts/worktree/prune.ts` (a directory, so the packager mirrors it with one glob `scripts/worktree/**`). npm scripts `worktree:prune` (`tsx scripts/worktree/prune.ts`) and `test:worktree`. Both ship to scaffolds (user decision, option A).

**D7. Harness wiring.** One sentence in the Worktree Gate's "On completion" bullet. The orchestrator, not a hook, runs it: the user decides when, and the trigger is the user's own "PR mergeada". The session usually sits inside the merged worktree, which D5 keeps; so the orchestrator first leaves it (`ExitWorktree`) and runs the command from the main checkout.

**Test strategy.** TDD with the repository's tooling runner: `node --import tsx --test "scripts/worktree/**/*.test.ts"` exposed as `pnpm test:worktree`, added as a step of `.github/workflows/tooling-tests.yml` (its path filter already covers `scripts/**`). Tests drive `classify` and the porcelain parser with fixtures; one test per spec scenario. The I/O layer is exercised by a manual dry run against this repository.

**HR-ARTIFACTS-001.** The mirrored copy is a tracked generated artifact; it stays under the existing mirror drift check, so the design complies.

## Risks / Trade-offs

- [`gh` not authenticated, or a token without access] → the command exits non-zero before deciding anything (spec: Failure removes nothing).
- [More than 1000 pull requests in the repository] → older branches get no pull request and are kept as "no pull request"; safe by default.
- [A live session sits in another worktree that qualifies] → it is removed only after the user confirms the list, which names every target.
