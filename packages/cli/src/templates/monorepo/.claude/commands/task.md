---
description: "Start working on a Backlog task after checking that it is ready. Usage: /task T-NN"
argument-hint: "T-NN"
---

Work on task $ARGUMENTS.

Before you change anything, check that the task is ready:

1. Read it with `backlog task view $ARGUMENTS --plain`.
2. Act on its status:
   - `To Do` → continue to step 3.
   - `Blocked` → the task was blocked; find out what happened. Follow section 10 of
     `.claude/skills/catalyst-backlog/SKILL.md` with me: read the comment that states the cause and
     the open question, and resolve it together before any work starts.
   - `Done`, `In Progress` or `Queued` → stop and report the status. `In Progress` means another
     session may hold it; `Queued` means the dispatcher may pick it up at the same time.
3. Every task in its dependencies must be `Done`. A task under `.backlog/completed/` still reports
   `Done`. If one is not `Done`, stop and list each one with its status.

If a check stops you, change no task state and wait for my answer.
If every check passes, follow the Task Gate in `CLAUDE.md` from "Working it".
