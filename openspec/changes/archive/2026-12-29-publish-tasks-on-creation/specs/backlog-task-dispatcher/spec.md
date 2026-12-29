# Spec delta

## ADDED Requirements

### Requirement: One process at a time holds the single-flight lock

The system SHALL let one process at a time hold the single-flight lock of the main checkout, also when
several processes ask for it in the same instant. A lock whose process no longer exists SHALL be replaced.
A pass that finds the lock taken SHALL exit; a task creation SHALL wait for it, up to a fixed bound.

#### Scenario: Two processes ask at once

- **WHEN** several processes try to acquire a free lock in the same instant
- **THEN** exactly one acquires it and the others see its process id

#### Scenario: The holder died

- **WHEN** the lock names a process that no longer exists
- **THEN** the next process that asks acquires it

### Requirement: Only the reconciler and task creation commit the board

The system SHALL commit pending `.backlog/**` changes in the main checkout with a Conventional Commit
message and a `.backlog` pathspec, bypassing the repo hooks, while Backlog.md's `auto_commit` stays
`false`. Board state lives only in the main checkout, addressed via `BACKLOG_CWD`. The commit is pushed by
the board synchronization of the next pass. The creation of a task is the only other writer: it commits its
own task file and pushes it at once. Both write under the single-flight lock.

#### Scenario: Pending board changes are committed during maintenance

- **WHEN** the maintenance pass finds uncommitted changes under `.backlog/**` in the main checkout
- **THEN** it commits them with a Conventional Commit message (for example
  `chore(backlog): sync board state (T-12 -> In Progress)`) before selecting the next task to dispatch

#### Scenario: A file a person staged outside the board is not committed

- **WHEN** a person has staged a file outside `.backlog/` in the main checkout and the pass commits the
  board
- **THEN** the board commit contains only `.backlog/**` paths and the person's file stays staged

#### Scenario: A board commit runs no repository hook

- **WHEN** the pass or a creation commits the board
- **THEN** no hook of the repository runs, since on a dispatched attempt those files are working-tree
  content the worker could have written

#### Scenario: The commit of a creation holds one file

- **WHEN** a task is created while the main checkout has an untracked file of a person
- **THEN** the commit contains only the new task file and the other file does not change

#### Scenario: A change of a person outside the board stops a creation

- **WHEN** a task is created while the main checkout has an uncommitted change to a tracked file outside
  `.backlog/`
- **THEN** the command fails with that cause, creates nothing and leaves the change as it was

## REMOVED Requirements

### Requirement: The reconciler is the only local writer of board commits

**Reason**: Task creation commits and publishes its own file.

**Migration**: "Only the reconciler and task creation commit the board" keeps every rule of the reconciler.
