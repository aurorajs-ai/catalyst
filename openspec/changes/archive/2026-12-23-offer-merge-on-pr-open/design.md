# Design

## Context

See proposal.md for the motivation. Measured on 2026-12-23:

- `main` has one ruleset, which blocks deletion and force-push. It requires no check and no review, and the repository has auto-merge disabled.
- Every recent pull request reached `main` through a merge commit.
- `gh pr checks --watch` ended with exit code 1 on a dropped connection while every check later passed (T-525). The same code 1 means a failed check.
- `pnpm worktree:prune --yes` ends with `git pull --ff-only`, which fails when the local `main` holds board commits not yet pushed. The removals are already done by then.
- `.claude/settings.json` allows `gh pr`. A session has not merged a pull request yet, so the auto-mode check is unmeasured.

## Goals / Non-Goals

**Goals:**

- One developer answer replaces the merge, the merge report and the prune confirmation.

**Non-Goals:**

- Surviving the end of the session. A closed session leaves the pull request open.
- Fixing a failed check without the developer.
- Changing the dispatcher, the reconciler or `prune.ts`.

## Decisions

**1. An instruction in the Worktree Gate, not a script.** The gate already owns the end of the cycle, and the pieces exist (`gh`, `worktree:prune`, background commands). Alternative: a `pnpm pr:merge` script. Rejected: it wraps three commands and adds an artifact to maintain in every scaffolded project.

**2. Watch from the session, not GitHub auto-merge.** Auto-merge waits only for REQUIRED checks and `main` requires none, so it would merge at once. Making checks required does not work either while the workflows are filtered by path: a workflow that does not start leaves its required check pending forever.

**3. Decide on what GitHub reports, not on the exit code of the watch.** When the watch ends, the orchestrator reads `gh pr checks <n> --json name,bucket,link` and `gh pr view <n> --json mergeable,headRefOid`. This separates a failed check from a dropped connection and from a pull request with no check registered yet. A conflict also matters here: GitHub starts no `pull_request` workflow for it, so waiting would never end. The same happens in a scaffolded project whose workflows are all filtered by path: a pull request there may register no check. After five minutes the orchestrator stops waiting and asks, because the developer delegated a merge that follows a green CI, not a merge without one.

**4. Pin the merge to the approved commit** with `gh pr merge <n> --merge --match-head-commit <sha>`. A push after the yes invalidates the yes.

**5. The yes covers `worktree:prune --yes` in full.** The command removes every merged and clean worktree, not only this one. The developer accepted that on 2026-12-23. `prune.ts` already refuses open, dirty or diverged worktrees.

**6. Test strategy.** The change is instruction text, so it alters no behavior of hand-written code and carries no TDD. `pnpm test:packager` and the mirror drift check cover the mirror.

## Risks / Trade-offs

- [The auto-mode check may deny `gh pr merge`] → the orchestrator reports the denial and the developer merges. This change's own pull request is the first measurement.
- [A path-filtered workflow does not run, so «every check passed» covers less] → same exposure as a manual merge today.
- [Another session's merged worktree is removed without a list] → only merged, clean worktrees qualify, and the result is reported.
