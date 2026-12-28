# Design

## Context

A worker (a headless Claude Code session that the dispatcher starts) has one board channel, the wrapper
`worker-edit.ts`. The close reads the stream of the session, saves the work and moves the task to `Blocked`.
Measured with the real Backlog.md 2.1.0:

- `task ask` stores more than 12,000 characters, several lines, `---`, backticks and braces without a cut.
  A text that starts with `--` needs `--` before it. The same text twice makes two questions.
- `task view --json` gives `questions[]` with `index`, `body` and `answers[]`; unanswered means `answers` is
  empty. The CLI reports `isReady: true` for a task with open questions, so the guard must look by itself.

## Goals / Non-Goals

Goals: a question is stored whole; an unanswered one stops the launch; its answer reaches the next worker.

Non-goals: converting old comments into questions; relaunching a task when its last question is answered;
detecting a repeated question; blocking an interactive session by code.

## Decisions

### 1. The worker records the question; the close does not extract it

Alternative: the close parses a `questions:` block of the final report. Rejected on the measurement: 3 of 20
reports carry the block. A question written by the worker is also stored if the session dies afterwards.

### 2. `--ask-file <path>`, one question per call, and the wrapper removes the file

The permission matcher denies command lines with `$'…'`, `<`, `{` or `#`, which is why `--desc-file` exists.
There is no inline variant: two ways to do the same thing would leave the one that fails. The path rules are
those of `--desc-file` (relative, no `..`). The file is removed only after the CLI succeeds, because both
closes run `git add -A` and would commit it. The author is `worker`, not the assignee: the assignee is the
person who answers.

### 3. The guard sits after the permission guard and before the dependency guard

Before the waits, because a person can answer while the dependency finishes. After the refusals, because an
answer cannot fix a wrong declaration. The existing requirement "Twelve dispatch guards" is not rewritten:
it still describes the lanes that T-536 removed, and that correction is not part of this change.

### 4. The block runner reads the open questions, for every reason

The runner already owns the board read. A session can ask and then crash, and the guard would stop its retry
too, so the notice names open questions whatever the reason. The statement "recorded none" applies only to
`needs-guidance`. The report stays in the comment, now as context and no longer as the only copy of the
question.

### 5. Answers travel in the prompt on every attempt

A question can be answered before the first launch. The prompt takes them from the `Task` of the pass, so
there is no second board read. Only answered questions go in; the guard leaves no other kind.

### 6. One reader of the last `result` event

`classifyStreamOutcome` and `extractResultText` both looked for the first one. They now share one function,
so the outcome and the report cannot come from different turns. This also stops reading a session that ended
on a usage limit as a completed one.

### 7. Test strategy

`node --test` through `pnpm test:backlog`, test first. The last check runs the real CLI on a throwaway board:
ask through the wrapper, `--needs-feedback`, guard, answer, prompt.

## Risks / Trade-offs

- **A worker may still stop without a question.** The notice says so, which makes the cause visible to the
  person. No parser is added behind it.
- **In a session nothing enforces the rule.** It is an instruction in `CLAUDE.md`, the skill and `/task`; the
  queue is where the dispatcher enforces it.
