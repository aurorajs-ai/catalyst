# Proposal

Backlog task: T-535.

## Why

When a worker stops with a doubt, the question reaches the board as a free comment, sometimes cut or
missing, and nothing prevents a relaunch without an answer. Measured on the 20 recorded attempts that ended
in `needs-guidance` (15 tasks):

- The close copies the whole report into a comment of 4000 characters at most. Only 3 reports carry a
  `questions:` block and 9 contain no question at all, so nothing can extract the question from the text.
- `render.ts` reads the FIRST `result` event of the stream, and 14 of 94 attempts carry several, one per
  turn the session ended while it waited for a sub-agent. The comments of T-41, T-54 and T-76 (attempt 1)
  got an "I am waiting" message instead of the report. For the same reason, three sessions that ended on a
  usage limit (T-78, T-81, T-82, attempt 1) read as finished.
- T-4 was relaunched twice with its question unanswered.

Backlog.md 2.1 stores numbered questions with their answers on the task.

## What Changes

- The worker records each doubt as a question of its task, through its board wrapper, before it stops.
- The dispatcher does not launch a `Queued` task with an unanswered question: it moves it to `Blocked` and
  names the pending questions.
- The `Blocked` comment and the notification name the open questions, or say that the worker recorded none.
- The worker prompt carries every question with its answers, on every attempt.
- The outcome and the report of an attempt are read from the LAST `result` event.
- In a session, the AI records as a question a doubt it leaves open, and neither queues the task nor opens
  its pull request while a question is unanswered.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `backlog-task-dispatcher`: the wrapper accepts a question; a new guard over open questions; the block
  notice names them; the retry carries the answers; the last `result` event decides the outcome.
- `headless-harness-execution`: a gate that needs a person ends with the question recorded on the task.
- `backlog-task-lifecycle`: a doubt left open in a session is a question of the task.

## Processes affected

None

## Business rules affected

None

## Harness rules applicable

- HR-ARTIFACTS-001 COMPLY: the CLI template copy is regenerated with the packager, never edited by hand.

## Impact

- `scripts/backlog/`, `.claude/skills/catalyst-backlog/`, `.claude/commands/task.md`, `CLAUDE.md` and the
  generated template under `packages/cli/src/templates/`.
- No data migration: old comments are not converted into questions, and no task is `Blocked` today.
