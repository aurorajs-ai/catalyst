# Proposal

Backlog task: T-534.

## Why

When the AI prepares a task it does not look at what the team already agreed, so it asks the same thing again,
and the reason behind a business rule stays in a conversation. Backlog.md 2.1 stores project decisions, but
nothing in the harness mentions them, and the board synchronization leaves `.backlog/decisions/` out of its
commit: a decision would never leave the machine where it was written.

## What Changes

- Before it asks anything about a new task, the AI reads the accepted decisions, applies the related ones and
  links them to the task.
- An answer that guides more than its task is proposed as a decision. Only a person's yes makes it accepted.
- A dispatched worker gets no new command: in its question, it says that the answer may guide more tasks and
  suggests a title.
- Whoever works a task, a session or a worker, reads its linked decisions before designing.
- A business rule that comes from a decision cites it in `Origen`. The rule format does not change.
- The board synchronization commits decisions, so they reach the other clones like tasks do.
- The documentation states what a decision, a business rule and a harness rule are each responsible for, and
  how to choose between them.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `backlog-task-lifecycle`: decisions are consulted when a task is created and before it is designed; an answer
  can become a decision; each kind of record has one responsibility.
- `backlog-task-dispatcher`: the board commit includes the decisions.
- `headless-harness-execution`: a worker suggests a decision inside its question and never records one.
- `business-rules-catalog`: a rule born from a decision cites it as its origin.

## Processes affected

None

## Business rules affected

None

## Harness rules applicable

- HR-DOCS-001 COMPLY: the README of the business-rules catalog gains an orientation table and links, not the
  rule template.
- HR-ARTIFACTS-001 COMPLY: the CLI template copy is regenerated with the packager, never edited by hand.

## Impact

- Code: `scripts/backlog/dispatch.ts`, its test and `scripts/backlog/README.md`.
- Instructions: the skills `catalyst-backlog` (with `worker-addendum.md`), `catalyst-business-rules-guard` and
  `catalyst-harness-rules-guard`; the commands `/task` and `/business-rules:promote`; the Task Gate and the
  Intent Gate of the root `CLAUDE.md`.
- Documentation: `docs/business-rules/README.md` and `docs/harness-rules/README.md`.
- The generated copy of all of them under `packages/cli/src/templates/`, which new projects receive.
- No data migration: no decision exists today, and past agreements are not converted.
