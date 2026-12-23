# worktree-prune Specification

## Purpose

Removes the interactive git worktrees and local branches that the Worktree Gate leaves behind once their pull request has merged, on demand and without losing work.

## Requirements

### Requirement: Listing is the default
The command SHALL, when run without `--yes`, list every candidate worktree and local branch with its decision (`remove` or `keep`) and the reason, and SHALL NOT change any worktree or branch.

#### Scenario: Dry run changes nothing
- **WHEN** the developer runs `pnpm worktree:prune` with two merged worktrees present
- **THEN** both appear as `remove` with their pull request number
- **AND** both worktrees and their branches still exist afterwards

### Requirement: Removal only after merge with no extra work
The command SHALL mark an interactive worktree under `.claude/worktrees/` for removal only when all of these hold: its branch has a GitHub pull request in state MERGED, the worktree has no uncommitted or untracked changes, and the branch's local head commit equals the head commit of that merged pull request. With `--yes` it SHALL remove the worktree and then delete its local branch.

#### Scenario: Merged and clean worktree is removed
- **WHEN** worktree `.claude/worktrees/T-398` is on branch `task/T-398`, PR #706 is MERGED with head `e3bcc6c`, the local head is `e3bcc6c`, and the tree is clean
- **AND** the developer runs `pnpm worktree:prune --yes`
- **THEN** the worktree directory is gone and the local branch `task/T-398` no longer exists

#### Scenario: Commits after the merge are kept
- **WHEN** a worktree's pull request is MERGED but its local head differs from the pull request's head commit
- **THEN** the worktree is listed as `keep` with the reason that it has commits after the merge

#### Scenario: Uncommitted changes are kept
- **WHEN** a worktree's pull request is MERGED but the worktree has uncommitted or untracked changes
- **THEN** the worktree is listed as `keep` with the reason that it has uncommitted changes

### Requirement: Doubtful and protected cases are never removed
The command SHALL keep, and list with the reason, any worktree or branch whose pull request is OPEN, CLOSED without merge, or absent. It SHALL ignore dispatcher slots (`.claude/worktrees/dispatch-*`), worktrees with a detached HEAD, worktrees outside `.claude/worktrees/`, the main checkout, and the default branch. It SHALL keep the worktree it runs from.

#### Scenario: Open pull request is kept
- **WHEN** worktree `T-351` has PR #611 in state OPEN
- **THEN** it is listed as `keep` with the reason that the pull request is open

#### Scenario: Closed without merge is kept
- **WHEN** a branch's only pull request is CLOSED and was never merged
- **THEN** it is listed as `keep` with the reason that the pull request was closed without merge

#### Scenario: Dispatcher slot is ignored
- **WHEN** `.claude/worktrees/dispatch-a` exists with a detached HEAD
- **THEN** it is neither listed nor removed

#### Scenario: Current worktree is kept
- **WHEN** the command runs from inside a merged, clean worktree
- **THEN** that worktree is listed as `keep` with the reason that the command runs from it

### Requirement: Merged branches without a worktree
The command SHALL apply the same merge and head-commit conditions to local branches that no worktree has checked out, and with `--yes` SHALL delete those that qualify.

#### Scenario: Merged orphan branch is deleted
- **WHEN** local branch `feat/bpp-supplier-external-id-reference` has no worktree, PR #649 is MERGED, and the local head equals the pull request's head commit
- **AND** the developer runs `pnpm worktree:prune --yes`
- **THEN** the local branch no longer exists

### Requirement: Failure removes nothing
The command SHALL stop with a non-zero exit code and remove nothing when it cannot read the pull requests from GitHub.

#### Scenario: GitHub CLI is not authenticated
- **WHEN** `gh` fails to list the pull requests
- **THEN** the command prints the `gh` error, exits non-zero, and no worktree or branch changes

### Requirement: Orchestrator runs it after a confirmed merge
Unless the developer delegated the merge of that pull request, the root `CLAUDE.md` Worktree Gate SHALL instruct the orchestrator, when the user confirms that a pull request merged, to leave the session's worktree, run `pnpm worktree:prune` from the main checkout, show the list, and run it with `--yes` only after the user confirms.

#### Scenario: User reports a merge
- **WHEN** the user tells the orchestrator that a pull request is merged
- **THEN** the orchestrator leaves the worktree, runs `pnpm worktree:prune` from the main checkout, and asks before removing anything

#### Scenario: Developer declines the offer
- **WHEN** the developer answers no to the merge offer
- **THEN** the orchestrator does not merge, and the cleanup waits for the developer to report the merge

### Requirement: Scaffolded projects receive the command
Scaffolded projects SHALL receive the script and its `worktree:prune` npm script, so the Worktree Gate line they inherit points at a command that exists.

#### Scenario: Mirror carries the script
- **WHEN** the packager regenerates the CLI template
- **THEN** `packages/cli/src/templates/monorepo/scripts/worktree/prune.ts` exists and the template `package.json` declares `worktree:prune`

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

### Requirement: Orchestrator offers to merge the pull request it opens
The root `CLAUDE.md` Worktree Gate SHALL instruct the orchestrator, each time it opens a pull request in an interactive session, to ask the developer whether it should merge that pull request and clean up on their behalf. A yes SHALL cover that pull request only, including the commits the orchestrator pushes to it to fix a failed check or a conflict. A dispatched run (`BACKLOG_DISPATCH_ACTIVE=1`) SHALL NOT ask and SHALL NOT merge.

#### Scenario: Pull request opened in a session
- **WHEN** the orchestrator opens a pull request in an interactive session
- **THEN** it asks whether the developer wants it to merge and clean up, and waits for the answer

#### Scenario: A second pull request in the same session
- **WHEN** the developer said yes for one pull request and the orchestrator opens another one
- **THEN** it asks again

#### Scenario: Dispatched run
- **WHEN** a dispatched run opens or reuses a pull request
- **THEN** no question is asked and the pull request stays open for a person

### Requirement: Delegated merge waits for every check
After a yes, the orchestrator SHALL watch the checks of the pull request in the background and SHALL merge it with a merge commit only when at least one check is reported, every reported check has passed or was skipped, and the head commit is the one the developer said yes to or a later one that contains only the orchestrator's own fixes on top of it. Without any reported check, it SHALL merge only after a second, explicit yes.

#### Scenario: Every check passes
- **WHEN** every check of the delegated pull request passes
- **THEN** the orchestrator merges it, runs `pnpm worktree:prune --yes` and reports what was removed

#### Scenario: The pull request starts no check
- **WHEN** the pull request still reports no check five minutes after it was opened
- **THEN** the orchestrator says so, does not merge, and asks whether to merge without CI

#### Scenario: The branch moved after the yes
- **WHEN** the head commit differs from the one the developer said yes to for a reason other than the orchestrator's own fixes
- **THEN** the orchestrator does not merge and asks again

### Requirement: Delegated merge fixes its own failures
After a yes, when a check fails or is cancelled, or the pull request has conflicts, the orchestrator SHALL fix the cause, push and watch the checks again, and SHALL repeat this until the pull request merges, without asking for a new yes. The fixes SHALL pass the same quality gates as any other change. It SHALL stop and ask only when a decision belongs to the developer: a material ambiguity, a fix that changes what the pull request delivers or drops or weakens a check, a new architectural artifact, a `judgment-day` escalation, or a cause it cannot find or cannot fix. After the merge it SHALL report each failure, its cause and the fix applied.

#### Scenario: A check fails and the fix needs no decision
- **WHEN** a check of the delegated pull request fails because the committed scaffold mirror is out of date
- **THEN** the orchestrator regenerates the mirror, pushes, watches the checks again and merges when they pass, without asking
- **AND** it reports the failure, its cause and the fix after the merge

#### Scenario: The fix needs a decision
- **WHEN** the only way to make a failed check pass is to change what the pull request delivers
- **THEN** the orchestrator does not merge and asks the developer
- **AND** the answer resumes the loop without a new yes

### Requirement: Cleanup follows the delegated merge
After a delegated merge the orchestrator SHALL leave the worktree, run `pnpm worktree:prune --yes` from the main checkout with no further question, and report the result. It SHALL NOT run the cleanup when the merge did not happen.

#### Scenario: The merge is refused
- **WHEN** GitHub or the session's permission check refuses the merge although every check passed
- **THEN** the orchestrator reports the refusal, does not run the cleanup, and leaves the merge to the developer

#### Scenario: The local main cannot fast-forward
- **WHEN** the cleanup removes the worktree but fails to update the local `main`
- **THEN** the orchestrator reports git's error and does not repeat the merge or the removal

### Requirement: Delegated merge stops on a failure
When a check fails or is cancelled, or the pull request has conflicts, the orchestrator SHALL NOT merge, SHALL report the failing check and its error, and SHALL treat the yes as spent. A lost connection while watching SHALL NOT count as a failure: the orchestrator reads the checks again.

#### Scenario: A check fails
- **WHEN** one check of the delegated pull request fails
- **THEN** the orchestrator reports the check and its error, and the pull request stays open

#### Scenario: A fix is pushed after the failure
- **WHEN** the orchestrator pushes a fix to a pull request whose check had failed
- **THEN** it asks again before merging

#### Scenario: The connection drops while watching
- **WHEN** the watch ends because GitHub could not be reached
- **THEN** the orchestrator reads the checks again and decides on what GitHub reports
