# Spec Delta

## ADDED Requirements

### Requirement: Remote branch of a merged pull request is deleted
With `--yes`, for every worktree or local branch it removes, the command SHALL also delete that branch on `origin`, but only while the remote branch points at the head commit of the merged pull request. It SHALL NOT rely on the repository setting that deletes head branches on merge. A remote branch that no longer exists is not a failure. When the remote branch cannot be deleted, the command SHALL keep the local branch.

#### Scenario: Remote branch survives the merge
- **WHEN** PR #21 is MERGED with head `a1b2c3d`, the local branch `fix/batch-progress-from-position` and the remote branch `origin/fix/batch-progress-from-position` both point at `a1b2c3d`, and the repository does not delete head branches on merge
- **AND** the developer runs `pnpm worktree:prune --yes`
- **THEN** neither the local branch nor the branch on `origin` exists afterwards

#### Scenario: GitHub already deleted the remote branch
- **WHEN** a merged branch qualifies for removal and `origin` no longer has that branch
- **AND** the developer runs `pnpm worktree:prune --yes`
- **THEN** the local branch is deleted and the command does not report a failure for the remote branch

#### Scenario: Remote branch moved after the merge
- **WHEN** a merged branch qualifies for removal but its branch on `origin` points at a commit other than the pull request's head
- **AND** the developer runs `pnpm worktree:prune --yes`
- **THEN** the branch on `origin` and the local branch both still exist, the command prints the reason, and it exits non-zero

#### Scenario: Dry run names the remote deletion
- **WHEN** the developer runs `pnpm worktree:prune` without `--yes` and a merged branch qualifies for removal
- **THEN** the listing states that its remote branch will also be deleted
- **AND** the branch on `origin` still exists afterwards

### Requirement: Applied run updates the main checkout
With `--yes`, after the removals, the command SHALL fast-forward the main checkout's `main` from `origin`, only when the main checkout has `main` checked out. It SHALL NOT create a merge commit. When the fast-forward fails, it SHALL print git's error and exit non-zero. Without `--yes` it SHALL NOT update the main checkout.

#### Scenario: Main checkout receives the merged work
- **WHEN** the main checkout is on `main`, one commit behind `origin/main`, and the developer runs `pnpm worktree:prune --yes`
- **THEN** the main checkout's `main` equals `origin/main` afterwards

#### Scenario: Main checkout on another branch is not updated
- **WHEN** the main checkout has a branch other than `main` checked out and the developer runs `pnpm worktree:prune --yes`
- **THEN** the command does not pull and prints that the main checkout is not on `main`

#### Scenario: Diverged main stops the update
- **WHEN** the main checkout's `main` has a commit that `origin/main` does not have and the developer runs `pnpm worktree:prune --yes`
- **THEN** the command prints git's error, leaves `main` unchanged, and exits non-zero

#### Scenario: Dry run does not pull
- **WHEN** the developer runs `pnpm worktree:prune` without `--yes`
- **THEN** the main checkout is unchanged
