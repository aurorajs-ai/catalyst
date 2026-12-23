# Spec Delta

## ADDED Requirements

### Requirement: Orchestrator offers to merge the pull request it opens
The root `CLAUDE.md` Worktree Gate SHALL instruct the orchestrator, each time it opens a pull request in an interactive session, to ask the developer whether it should merge that pull request and clean up on their behalf. A yes SHALL cover that pull request only. A dispatched run (`BACKLOG_DISPATCH_ACTIVE=1`) SHALL NOT ask and SHALL NOT merge.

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
After a yes, the orchestrator SHALL watch the checks of the pull request in the background and SHALL merge it with a merge commit only when at least one check is reported, every reported check has passed or was skipped, and the head commit is the one the developer said yes to. Without any reported check, it SHALL merge only after a second, explicit yes.

#### Scenario: Every check passes
- **WHEN** every check of the delegated pull request passes
- **THEN** the orchestrator merges it, runs `pnpm worktree:prune --yes` and reports what was removed

#### Scenario: The pull request starts no check
- **WHEN** the pull request still reports no check five minutes after it was opened
- **THEN** the orchestrator says so, does not merge, and asks whether to merge without CI

#### Scenario: The branch moved after the yes
- **WHEN** the head commit differs from the one the developer said yes to
- **THEN** the orchestrator does not merge and asks again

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

## MODIFIED Requirements

### Requirement: Orchestrator runs it after a confirmed merge
Unless the developer delegated the merge of that pull request, the root `CLAUDE.md` Worktree Gate SHALL instruct the orchestrator, when the user confirms that a pull request merged, to leave the session's worktree, run `pnpm worktree:prune` from the main checkout, show the list, and run it with `--yes` only after the user confirms.

#### Scenario: User reports a merge
- **WHEN** the user tells the orchestrator that a pull request is merged
- **THEN** the orchestrator leaves the worktree, runs `pnpm worktree:prune` from the main checkout, and asks before removing anything

#### Scenario: Developer declines the offer
- **WHEN** the developer answers no to the merge offer
- **THEN** the orchestrator does not merge, and the cleanup waits for the developer to report the merge
