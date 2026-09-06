---
name: catalyst-backlog
description: >
  Creates and manages Backlog.md tasks for Aurora Catalyst's headless dispatch workflow: the
  label taxonomy (`tier:`/`lane:`/`path:`/`bc:`), the field mapping from a triage decision to
  `backlog` CLI flags, the PRD planning loop, subtask rules, and how to release a `Blocked`
  task. Trigger: creating a task for a Medium/Complex request, queueing or releasing a task,
  planning a PRD, or ANY mention of backlog, tarea, task, Queued, Blocked, dispatcher, encolar,
  planificación, PRD, subtarea, tier, or lane — even if the user only says "encola esto" or
  "por qué está bloqueada AU-12". Does NOT cover the executor's own system prompt (see
  `worker-system-prompt.md`, beside this file) or the reconciler's internals (see
  `scripts/backlog/README.md`) — this skill is for the orchestrator CREATING and MANAGING
  tasks, not for the dispatched worker or the dispatcher process itself.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  triggers:
    - backlog
    - tarea
    - task
    - Queued
    - Blocked
    - dispatcher
    - encolar
    - planificación
    - PRD
    - subtarea
    - tier
    - lane
---

## When to Use

- Creating a task for a Medium or Complex request (Task-Weight Triage's mandatory rule — every
  Medium/Complex request gets one, Minor only if the user defers it).
- Queueing a `To Do` task (`Queued`) or naming one in a session ("trabajemos AU-12").
- Planning a PRD: a request larger than one change, decomposed into pieces.
- Creating subtasks under a decomposed Complex task.
- Releasing a `Blocked` task after answering its question.

The executor's own system prompt lives beside this file at
`.claude/skills/catalyst-backlog/worker-system-prompt.md` — the dispatcher passes it via
`--append-system-prompt-file`. That file is for the dispatched local-lane worker; this SKILL.md
is for the orchestrator that creates and manages tasks on the board.

## 1. Field mapping table

Triage output → `backlog task create`/`task edit` fields. There is no CLI field for "files to
touch" or "a scoped test command" (see the Note below the table) — the convention this skill
defines fills that gap.

| Triage output | Field | Flag | Notes |
| --- | --- | --- | --- |
| Outcome, one line, no implementation detail | `title` | positional argument | |
| The WHY: problem, trigger, user value; **and** `Test command: <cmd>` on its own line | `description` | `-d`/`--desc` | See the Note below |
| feature / bug / chore / docs / spike / enhancement | `type` | `--type` | |
| Urgency | `priority` | `--priority High\|Medium\|Low` | |
| `tier:`/`lane:`/`path:`/`bc:` | `labels` | `-l tier:...,lane:...,path:...,bc:...` | Comma-separated or repeatable `-l` |
| PRD piece | `milestone` | `-m <milestone>` | |
| Design docs, API specs, manuals | `documentation` | `--doc <path-or-url>` (repeatable) | |
| GitHub issues/PRs/tickets/URLs | `references` | `--ref <path-or-url>` (repeatable) | |
| What will be true when done | `acceptanceCriteria` | `--ac <text>` (repeatable) | One atomic, testable item per criterion |
| Task-specific completion hygiene, beyond the project defaults | `definitionOfDone` (task-specific only) | `--dod <text>` (repeatable) | Do not copy project defaults here — see DoD defaults below |
| Subtask's parent | — | `-p`/`--parent <taskId>` | Not a milestone id |
| Ordering between decomposed pieces | `dependencies` | `--depends-on <taskIds>` (`task edit`) | |
| Implementation plan | `plan` | `--plan <text>` | **Only** for already-started work created directly in an active status (e.g. `In Progress`) — never at `To Do` creation, and never used by this skill's own creation flow |
| Progress notes during execution | `notes` | `--notes` (`task edit`, append with `--append-notes`) | Worker/orchestrator writes these while working the task, not at creation |
| PR-style completion summary | `finalSummary` | `--final-summary` (`task edit`) | Written at `Done`, not at creation |

**Note — no native "files to touch"/"test command" fields.** The `backlog` CLI has no flag for
either. This skill's convention: state the scoped test command as a `Test command: <cmd>` line
inside `description` (the dispatch prompt assembler parses it back out — see
`scripts/backlog/prompt.ts`'s `parseTestCommand`); state the files a task may touch as part of
the description's WHY, since the mechanical scope check (dispatch close) still runs against the
real diff even when the declared list is thin. Do not invent a new label or field for either —
extending `description` is the existing declarative surface, not a new one.

## 2. Label taxonomy

Every task carries all four labels, no exceptions:

| Label | Legal values | Notes |
| --- | --- | --- |
| `tier:` | `minor` \| `medium` \| `complex` | Task-Weight Triage's tier |
| `lane:` | `local` \| `frontier` | **`tier:complex` always implies `lane:frontier`**, regardless of where the task is later queued — the local lane accepts `tier:minor` only (Phase 0 measured one Minor task, not a Medium; see design.md decision (n)) |
| `path:` | `direct` \| `sdd` | Resolves the frontier lane's orchestrator model: `direct` → Sonnet, `sdd` → Opus |
| `bc:` | free text | The bounded context this task's work lives in; not enumerated — there is no fixed BC list |

A **Complex task queued on `lane:local` is a dispatcher guard failure** (`Blocked`, not a silent
downgrade) — never label a Complex task `lane:local` to "make it fit."

## 3. The task rule

- **Minor**: execute now, no task. Create one only if the user explicitly asks to defer it.
- **Medium or Complex**: always create a task in `To Do`, before any code change, regardless of
  who will end up working it (a person in a session, or a dispatched worker).

## 4. When the orchestrator creates it

| Path | Creation point |
| --- | --- |
| SDD (`path:sdd`) | At `/opsx:propose` — the change references the task, and the proposal carries the task id |
| Direct (`path:direct`), Medium | Before the first code change |

A subtask (SDD decomposition, or a PRD piece) follows the same rule as its own path once
created.

## 5. The PRD planning loop

A request larger than one change becomes a PRD, not a single task:

1. Create a backlog document (`backlog doc create`) and a milestone (`backlog milestone add`) with
   the user.
2. Decompose the PRD into pieces. For EACH piece, dry-run the head: Intent Gate, Task-Weight
   Triage, feature/bug, direct/SDD, lane, files, AC, DoD, allowed new artifacts.
3. Create every piece as a `To Do` task linked to the milestone (`-m <milestone>`) — **including
   Minor pieces**, not just Medium/Complex ones.
4. Wire cross-piece ordering with `--depends-on` before either task is queued.
5. The human reviews the full decomposition before any piece is queued.

Triage at this stage is an estimate. A dispatched worker that finds a piece's tier wrong moves it
to `Blocked` proposing the correction (see release flow below) rather than silently reclassifying
or executing under the wrong label; in an interactive session, the orchestrator corrects the
label with the user directly instead.

## 6. Subtask rules

- Create with `-p`/`--parent <taskId>` — never pass a milestone id here.
- A subtask's branch is created from its **parent's branch**, not from `main`.
- Its PR targets the **parent's branch**, not `main` — the parent's own PR is what reaches `main`.
- The parent's state is **derived**, never written by hand (`scripts/backlog/parent.ts`'s
  precedence rule: any child `Blocked` wins; any child `Queued`/`In Progress`, or a `Done`+`To Do`
  mix, means `In Progress`; all children `Done` plus the parent's own PR merged means `Done`; all
  `To Do` means `To Do`).
- After an SDD design phase splits a Complex task into subtasks: **headless**, the parent moves to
  `Blocked` asking a person to review the split before queueing; **in an interactive session**,
  the parent returns straight to `To Do` — the human already approved the split in conversation.

## 7. Allowed new artifacts

Every task carries an "allowed new artifacts" field, **empty by default**. Leave it empty unless
the task explicitly anticipates a new architectural artifact (new directory, new category of
anything, new convention — see the root `CLAUDE.md`'s Architectural Artifact Gate). Anything a
worker discovers it needs beyond what this field names is NOT a green light to create it: the
worker stops and asks (session), or moves the task to `Blocked` describing the need (headless) —
it never creates the artifact itself.

## 8. Entrada-de-prompt gate criterion

One criterion decides whether a prompt naming a task enters its session: **does it express
intent to work the task now**, or does it only ask about it?

- "trabajemos AU-12", "continúa AU-12", "haz AU-12" → intent to work it → the task moves to
  `In Progress` directly (never through `Queued`).
- "¿por qué está bloqueada AU-12?", "¿qué hace AU-12?" → a question → the task's state is
  unchanged, no session gate fires.

Before starting a session on a named task, check its current state: `Done` or `Blocked` warns and
refuses to start; `In Progress` under a live lock warns about the conflict instead of starting a
competing session.

## 9. DoD defaults

Project-level Definition of Done defaults live in `.backlog/config.yml`'s `definition_of_done`
list (today: scoped tests pass with the declared command, Prettier and barrels lint pass, every
AC is checked with evidence, PR opened to `main` or the parent branch). These apply automatically
to every new task — do not copy them into `--dod` when creating a task. Use `--dod` only for
genuinely task-specific completion hygiene beyond the project defaults; use
`--no-dod-defaults` only when a task truly should skip the project defaults (exceptional).

## 10. Releasing a `Blocked` task

1. Read the task's comment — it states the cause and the open question (design.md decision (m):
   `Blocked` is the ONLY human column, so the comment always carries enough to act on).
2. Answer the question: correct a mislabeled tier, resolve an ambiguity, approve a decomposition,
   or fix whatever stopped the push.
3. Record the answer as a comment (`--comment`), then move the task:
   - `Queued` — the dispatcher retries on the **same branch**, with the prior comment and any
     reviewer findings carried into the retry prompt automatically.
   - `To Do` — a person will work it in a session instead.

Never re-queue a task whose `Blocked` question was never answered — that reproduces the same
failure with a fresh context and no new information.

## Commands

```bash
# Create a Medium direct task, To Do, before the first code change
backlog task create "Fix session expiry redirect" \
  --desc $'Users are bounced to /login with no message when the session token expires mid-request.\n\nTest command: pnpm --filter backend test -- session.spec.ts' \
  --type bug --priority High \
  -l tier:medium,lane:frontier,path:direct,bc:o-auth \
  --ac "Expired-token requests redirect to /login with a visible message" \
  --ac "A refreshed token never triggers this redirect" \
  --ref "https://github.com/aurora/aurora-catalyst/issues/123"

# Queue it for the dispatcher
backlog task edit AU-42 -s Queued

# From a worktree slot, the CLI must read/write the MAIN checkout's board state (design.md
# decision (l): backlog state lives only there) — point it there with BACKLOG_CWD
BACKLOG_CWD=/Users/carlos/Projects/aurora/aurora-catalyst backlog task view AU-42 --plain

# Create a PRD document (opens the editor for content; use `doc update --content` to set it
# non-interactively) and a milestone, then a decomposed piece (including a Minor one)
backlog doc create "Desktop application" -t specification
backlog doc update doc-1 --content "$(cat prd-desktop-app.md)"
backlog milestone add "Desktop application" -d "Electron shell, IPC bridge, UI adaptation, packaging"
backlog task create "Electron shell setup" -m "Desktop application" \
  -l tier:minor,lane:local,path:direct,bc:desktop --ac "App window opens and loads the renderer"

# Record a dependency between two decomposed pieces
backlog task edit AU-12 --depends-on AU-11

# Create a subtask under a decomposed Complex task
backlog task create "IPC bridge" -p AU-10 -m "Desktop application" \
  -l tier:medium,lane:frontier,path:direct,bc:desktop \
  --ac "Renderer can invoke a main-process handler and receive its result"

# Release a Blocked task: read the comment, answer it, then re-queue on the same branch
backlog task view AU-42 --plain
backlog task edit AU-42 --comment "Corrected tier to Medium per the worker's proposal." -s Queued
```
