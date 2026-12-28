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
     `.claude/skills/catalyst-backlog/SKILL.md` with me: read the comment that states the cause
     and the unanswered questions, and resolve them together before any work starts.
   - `Done`, `In Progress` or `Queued` → stop and report the status. `In Progress` means another
     session may hold it; `Queued` means the dispatcher may pick it up at the same time.
3. Every task in its dependencies must be `Done`. A task under `.backlog/completed/` still reports
   `Done`. If one is not `Done`, stop and list each one with its status.

4. Read this machine's identity from `.backlog/.dispatch/assignee` in the MAIN checkout. If the file
   is missing, or its id is not in `.backlog/team.yaml`, stop and tell me how to declare it:
   `pnpm backlog:daemon install --assignee @<id>`.
5. Every question of the task must have an answer ("Questions and Answers" in the view). If one has
   none, show it to me, resolve it with me, and record what I decide with
   `backlog task answer $ARGUMENTS <n> "<answer>" --author @<id>` before any work starts.
6. Read every decision of the task ("Decisions", and "Project decision" under an answer, in the view)
   with `backlog decision view <id>` in the MAIN checkout before you design anything. An accepted one is settled: do not ask me about it again.
7. If the task is assigned to another developer of `.backlog/team.yaml`, report the current assignee
   and ask me before reassigning it.

If a check stops you, change no task state and wait for my answer.
If every check passes, follow the Task Gate in `CLAUDE.md` from "Working it": one `backlog task edit
$ARGUMENTS -s "In Progress" -a @<id>` sets the status and the assignee together. If the task is
already assigned to `@<id>`, leave out `-a`. If I agreed to reassign it, the CLI refuses the first edit and
changes nothing: repeat it with the `--take-over <revision>` it prints.
