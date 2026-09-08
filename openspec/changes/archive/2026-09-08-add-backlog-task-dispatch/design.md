## Context

See `proposal.md` — Why. Only what shapes the approach is recorded here.

**Phase 0 (2026-09-04, this repo, real Minor task in `packages/core-back`).** One startup turn with the
full harness costs **62,155 input tokens / 721 s** locally (prefill about 80 tok/s); `--bare` costs
**1,410 tokens / 35 s**; `CLAUDE.md` alone costs 37,420. Under the stripped executor profile the 6-bit
local model finished the task in **168 s, 8 turns, 7 tool calls, 0 tool errors**; the 4-bit quant took
591 s with 16 tool calls, one permission denial and scope creep. So: the harness is unaffordable for an
executor and affordable for a frontier orchestrator.

**Constraints:**

- Claude Code resolves its endpoint **per process** (`ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`,
  `ANTHROPIC_MODEL`, `ANTHROPIC_DEFAULT_{SONNET,OPUS,HAIKU}_MODEL`). A lane is a process environment,
  not a runtime switch, and sub-agents inside a worker share their parent's server.
- LM Studio serves `/v1/messages` at `localhost:1234`, accepts `effort: medium`, and answers **one
  request at a time** — the local lane is capped at one slot.
- Backlog.md `onStatusChange` runs `sh -c <cmd>` **synchronously** from the repo root with
  `TASK_ID OLD_STATUS NEW_STATUS TASK_TITLE`, fires on transitions (CLI, MCP, web) but **never on
  create**; `BACKLOG_CWD` points the CLI at another checkout. A blocking callback freezes the caller's
  UI, so the callback may only detach.
- `.backlog/config.yml` is stock today (`statuses: ["To Do","In Progress","Done"]`,
  `auto_commit: false`, `check_active_branches: true`, `task_prefix: "au"`); nothing in the repo reads
  those strings.
- `.claude/settings.json` wires 13 hooks. `inject-prompt-context.ts` (UserPromptSubmit) reads
  `{prompt, cwd}` on stdin, writes plain text to stdout, emits three labeled blocks with independent
  budgets (`MAX_RULES_INJECTED`, `MAX_HR_RULES_INJECTED`, `MAX_SKILL_POINTERS`), and fails open on every
  path. `business-rules-injector.ts` (PreToolUse) reads `{tool_name, tool_input:{file_path}, cwd}` and
  answers with the `hookSpecificOutput.additionalContext` envelope.
- `scripts/` convention: TypeScript run with `tsx`, tests as
  `node --import tsx --test "<folder>/**/*.test.ts"` behind a per-folder npm script.
  `scripts/worktree-link.sh` prepares a worktree (links `backend/.keys` and `backend/.env`, refuses to
  run in the main checkout); a slot is a normal worktree and installs its own dependencies.

Visual source: the user's diagram `/Users/carlos/Downloads/Flujo Catalyst.pdf` and the four design pages
listed in `proposal.md` — Tracking. This document is the written form of both.

## Goals / Non-Goals

**Goals:** turn the triage decision into durable board state and let a queued task run end to end with
no human present; keep ONE harness, where the only headless difference is who decides (a person, or
`Blocked` with the question written down); make the cheap lane genuinely cheap without letting a weak
model widen its own scope; never lose work — a failed attempt is preserved on a pushed branch with its
logs before anything is released.

**Non-Goals** (proposal — Out of scope, plus design-level boundaries): Medium on the local lane, a
`PostToolUse` queueing hook, tmux panes, a webhook receiver, a CI check for the tracking line, splitting
the root `CLAUDE.md`, Rapid-MLX. Also: no scheduler beyond "first Queued by priority then age" (no
fairness, no preemption); no multi-machine coordination (one host, one main checkout); no product code,
bounded context or `packages/cli/` template.

## The model

**Six sentences.** (1) A request enters one head and is classified once: Minor, Medium or Complex.
(2) Minor is done immediately, without a task — a task only if the user defers it. (3) Medium and
Complex always create a task in `To Do`, written by the orchestrator with the `catalyst-backlog` skill.
(4) A `To Do` task is worked one of two ways, chosen by a person on the board: moved to `Queued` (a
worker does it whole) or named in a session ("trabajemos AU-12"). (5) Both tiers admit both ways; a
Complex in the queue is always `lane:frontier`, and `Queued` means *do it whole* — proposal, design and
code reviewed together in one PR. (6) If the SDD needs subtasks they are born in `To Do` and the parent
follows its children.

**Five states.** `To Do`, `Queued`, `In Progress`, `Done` (= PR merged), `Blocked` (= stopped, needs a
person). There is no `Review`.

**Tramo 1 — Entrada de prompt (gate).** One criterion: does the prompt name an existing task in order to
work it? Mechanical half in the hook (prefix regex, existence check, task attached); judgment half in
the orchestrator (work it vs ask about it). Yes: skip classification, the task carries the triage. No:
tramo 2. A headless worker always enters with `trabajemos AU-nn`, so its path is deterministic.

**Tramo 2 — Solicitud y razonamiento (head).** Hook, orchestrator, Intent Gate (clarify if ambiguous),
then "does it fit in one change?". No means a PRD and the planning loop (6a). Yes goes to Task-Weight
Triage, feature/bug, direct/SDD, tier: Minor executes now (task only if deferred); Medium and Complex
create a task. The Worktree Gate is not here — classifying touches no code.

**Tramo 3 — Sesion con el harness.** Pre-check: `Done`, `Blocked`, or `In Progress` with a live lock →
warn and do not start. Otherwise set `In Progress`, pass the Worktree Gate (headless: satisfied by the
slot), then branch by path: SDD → tramo 4 (headless mode = automatic, no question); direct → tramo 5
through sub-agents carrying the `catalyst-delegation` contract. Two actors walk this lane: the human
with the orchestrator, and the headless orchestrator.

**Tramo 4 — Ejecucion SDD.** `opsx:explore`, `opsx:propose` (the change references the task, the
proposal carries the task id), then the decomposition question: subtasks needed (it does not fit one
change, or `tasks.md` holds independent deliveries)? Yes: create them in `To Do` with `--parent`, then
headless → the parent goes to `Blocked` with "automatic decomposition: review AU-x..AU-y, then move this
to To Do"; in session → the parent returns to `To Do` (the human approved the split in chat); the
execution ends there. No: sub-agents, TDD, `opsx:apply` under the PreToolUse hooks, `opsx:verify`,
`/security-review` if the surface is touched, `judgment-day`, `opsx:archive`, spec sync and
`business-rules:promote`, PR (to `main`, or to the parent's branch), `Done` when a person merges.

**Tramo 5 — Ejecucion directa.** TDD, single writer, PreToolUse hooks, `/security-review` if the surface
is touched, `/code-review`; dispatched work then goes to the close, session work opens its own PR. The
**executor variant** (local lane) moves the knowledge-injecting hooks *before* the launch — the
dispatcher runs `inject-prompt-context.ts` over the task text and `business-rules-injector.ts` over each
declared file — and the format/guard hooks *after*, in the close. It never runs `/security-review`: a
task touching a security path never reaches the local lane. Its review is the close's reviewer.

**Tramo 6 — Creacion de tarea y tablero.** Inputs: a Medium or Complex request, a deferred Minor, or
subtasks of a designed Complex. The `catalyst-backlog` skill writes the task with labels `tier:`,
`lane:`, `path:`, `bc:`, files to touch, acceptance criteria, DoD, a scoped test command, and **allowed
new artifacts: none** by default; a PRD piece links its document and milestone, an SDD task its change,
a child its `--parent` and `--depends-on`. State `To Do`. A person then moves it to `Queued` or names it
in a session; a prompt naming a task never leaves it in `Queued`.

**6a — Planning loop (PRD).** A request larger than one change becomes a PRD: a backlog document plus a
milestone, decomposed into pieces; each piece is checked for "fits in one change?", dry-run through the
head (Intent Gate, triage, feature/bug, direct/SDD, lane, files, AC, DoD, allowed artifacts) and created
as a `To Do` task — Minor pieces included — then wired with `--depends-on` and reviewed whole by the
human. Triage here is an estimate: a worker that finds the tier wrong ends in `Blocked` proposing the
relabel.

**Tramo 7 — Dispatcher y worker (reconciler).**

```mermaid
flowchart TD
  T1[trigger onStatusChange to Queued] --> R
  T2[trigger launchd timer every N min] --> R
  T3[trigger gh poll PR merged] --> R
  R[dispatch.ts with BACKLOG_CWD = main checkout] --> M
  M[maintenance pass] --> M1[drop locks with dead PID or expired heartbeat]
  M1 --> M2[release slots with no live process]
  M2 --> M3[merged PR moves task to Done]
  M3 --> M4[recompute every parent state]
  M4 --> P[pick first Queued task by priority then age]
  P --> G1{has tier lane and path}
  G1 -- no --> B[Blocked with cause and question]
  G1 -- yes --> G2{Complex on local lane}
  G2 -- yes --> B
  G2 -- no --> G3{any dependency not Done}
  G3 -- yes --> Q[stays Queued for the next pass]
  G3 -- no --> G4{local lane and a declared file under a security path}
  G4 -- yes --> B
  G4 -- no --> G5{attempts exhausted three}
  G5 -- yes --> B
  G5 -- no --> G6{free slot for this lane}
  G6 -- no --> Q
  G6 -- yes --> S[take slot: reset hard, clean, checkout task branch or create it]
  S --> L[write lock with PID and timestamp, set In Progress]
  L --> LA{lane}
  LA -- local --> W1[executor: bare, curated prompt, allowlist, effort medium]
  LA -- frontier --> W2[headless orchestrator: sonnet for direct, opus for sdd]
  W1 --> C[dispatch close]
  W2 --> C
```

Anti-loop: act only when `NEW_STATUS == Queued` and `OLD_STATUS != Queued`; the worker environment
carries `BACKLOG_DISPATCH_ACTIVE=1`; the per-task lock is the second barrier. Slot pool: three reusable
worktrees under `.claude/worktrees/` with neutral names, installing only when the lockfile changed,
`CLAUDE_PROJECT_DIR` set to the slot; caps 1 local, 2 frontier. Moving an `In Progress` task to `Blocked`
or `To Do` by hand cancels the worker, after its work is saved. `Blocked` is a column for people: the
reconciler never takes a task out of it.

**Cierre dispatch.**

```mermaid
flowchart TD
  E[worker process ends] --> LK{this pass still owns the task lock}
  LK -- no --> SKIP[skip the close: another pass already swept this slot]
  LK -- yes --> BI{board still In Progress and criteria unchanged}
  BI -- yes --> V{completed and mechanical scope check by lane}
  V -- pass --> F[prettier write then check, lint-barrels, scoped test]
  F -- pass --> MR{attempt touched a packager-mirrored root}
  MR -- no --> RV
  MR -- yes --> RG[regenerate the CLI scaffold mirror: node scripts/packager/publish.mjs]
  RG -- pass --> RV{lane}
  RV -- local --> SR[sonnet reviewer: defects plus conformity per acceptance criterion]
  RV -- frontier --> AC[check AC and DoD with evidence]
  SR -- accepted --> AC
  AC --> PR[commit on task branch, push, PR to main or to the parent branch]
  PR --> REL[release slot, recompute parent, drain queue]
  REL --> D[Done when a person merges, set by the reconciler]
  BI -- no --> SAVE
  V -- fail --> SAVE
  F -- fail --> SAVE
  RG -- fail --> SAVE
  SR -- rejected --> SAVE
  E -- needs-guidance, timeout, budget, crash --> SAVE
  SAVE[SAVE WORK FIRST: WIP commit on task branch, push, write logs] --> PUSHED{push succeeded}
  PUSHED -- no --> KEEP[Blocked no se pudo guardar; slot NOT released; reconciler retries the push]
  PUSHED -- yes --> BL[Blocked with cause, question, branch and compare link, log path, attempt plus one]
  BL --> REL2[release slot]
```

The mirror regen sits between the triad and the reviewer because both edges are load-bearing: the
triad's `prettier --write` rewrites the attempt's own source files, so a mirror copied before it
would be stale immediately; and the reviewer judges the diff that will actually be pushed. It also
sits AFTER the scope check, which is what keeps `packages/cli/` forbidden to the WORKER — the scope
verdict is taken over the pre-regen file set, so a hand-written mirror edit is still a violation and
the dispatcher-owned output arrives once the judging is done. The mirrored roots are read at close
time from the slot's `.github/workflows/cli-template-drift-check.yml` `paths:` filter (minus
`packages/cli/**`, which is packager output rather than a source root); a repo without that workflow
— a generated project — skips the step entirely.

A retry checks out the existing `task/AU-nn` branch: fresh context, same code, with the `Blocked`
comment and the reviewer findings in the prompt. Starting over means deleting the remote branch before
queueing. Cap: 3 attempts.

**Parent derivation** (precedence, recursive for grandchildren): any child `Blocked` wins; any child
`Queued`/`In Progress`, or a mix of `Done` and `To Do`, means `In Progress`; all children `Done` plus the
parent's own PR merged means `Done`; all `To Do` means `To Do`. Recomputed on every child transition, on
subtask creation (the creator calls it, since `onStatusChange` does not fire on create) and on every
reconciler pass. A new `To Do` child reopens a `Done` parent.

## Decisions

**(a) A reconciler with three triggers, not a pure callback.** `onStatusChange` is a hint: it does not
fire on create, it does not fire on merge, and a detached process can die between hint and work. Every
trigger runs the *same* idempotent pass over observable state (board, locks, slots, PRs). *Rejected:* a
pure callback dispatcher — one missed event strands a task in `Queued` with nothing to notice it.

**(b) `Queued` means "do it whole".** A queued Medium or Complex runs proposal, design and code in one
attempt, reviewed together in the PR. *Rejected by the user:* stopping after `propose` behind a `Review`
state — a sixth state and a second human touchpoint for the common case. The real need behind it (a
decomposition a human must approve) reuses `Blocked`: the parent parks there with the subtask ids.

**(c) `Done` means the PR is merged, and only the reconciler sets it.** A worker cannot mark its own work
done; merging is the human act that closes the loop. Detected by `gh` polling in the maintenance pass.
*Rejected:* the worker setting `Done` on a green close (success reported for code nobody accepted), and a
webhook receiver (an always-on service, deferred).

**(d) Parent state is derived, never written by hand.** Derivation makes disagreement with the children
impossible and is one pure function. `Blocked` leads the precedence because a stuck child is the fact a
human must see first. *Rejected:* a manually maintained parent status — every missed update is a lie on
the board.

**(e) Subtasks branch from the parent's branch; their PRs target it.** The parent integrates to `main`
with one PR, so review sees the whole delivery and `main` never holds half a decomposed change.
*Rejected:* children straight to `main` — partial states merged, parent PR empty.

**(f) Lane profiles are Claude Code settings files plus a minimal dispatcher config.** What Claude Code
already understands (`env`, `permissions`, and the local lane's `model`) lives in a standard
`.settings.json` per lane; only what it cannot know (`settings` path, `maxParallel`, `attempts`,
`effort`, the direct/sdd model split, the LM Studio health-check URL, the close reviewer's model)
lives in `lanes.json`. `maxParallel` and `attempts` are read by the guards and the slot acquisition
at runtime, so editing them changes behaviour; there is no `bare` field, because a lane's `--bare`
is a property of what that lane IS rather than a knob anyone may turn. Changing the local model is one value; using Sonnet locally is deleting `env`.
*Rejected:* a bespoke lane schema translated into flags — it reimplements a format the tool already
parses and drifts on every CLI release.

Two details the implementation settled, both measured in Phase 1: the config is `lanes.json`, not
`lanes.yaml` (JSON needs no hand-rolled parser to own), and the settings files are **read by
`launch.ts` and translated into flags and spawn env** rather than passed with `--settings` — spike 1.1
measured spawn-env as the injection mechanism that actually takes effect, with `--settings` kept only
as a validated fallback. Both lanes are translated the same way (`permissions.allow`/`deny` become
`--allowedTools`/`--disallowedTools`, `env` is injected); the frontier file declares no `model`,
because decision (g) below derives it from the task's `path:` label and would always win.

**(g) The headless orchestrator's model follows the path label.** `path:direct` runs Sonnet, `path:sdd`
runs Opus, matching the `catalyst-delegation` table (propose/design/verify are Opus work). Cost knob:
`ANTHROPIC_DEFAULT_OPUS_MODEL` in the profile env. *Rejected:* one model for both — Sonnet under-serves
architectural decisions, Opus overpays for a direct fix.

**(h) The executor gets `--bare`, a curated ~600-token prompt, and dispatcher-run hooks.** It receives
the *output* of the knowledge hooks (computed before launch), not the machinery; the format and guard
hooks run in the close, where a deterministic script enforces them. *Rejected:* the full harness on the
local lane — 721 s of prefill for one turn erases the lane's reason to exist.

**(i) Scope is checked mechanically, per lane.** Local: the diff touches only files the task declared
(allowlist) and nothing under a security path. Frontier: the diff touches nothing on the forbidden-paths
list — a frontier orchestrator legitimately discovers files a task could not predict, so an allowlist
there would fail correct work. *Rejected:* trusting the model's own report — the 4-bit probe produced
scope creep while reporting success.

**(j) The security gate is a path list, checked twice.** Before launch (declared files, to keep the
surface off the local lane) and on the real diff (to catch an undeclared file). It does not replace
`/security-review`; it is the routing that guarantees a human-grade review happens on the frontier lane.
*Rejected:* a model-judged classification — non-deterministic on exactly the decision that must not be.

**(k) Save the work before releasing the slot.** Every failure path WIP-commits on `task/AU-nn`, pushes,
and writes its logs before the task moves or the slot frees. If the push fails, the task is `Blocked` as
"no se pudo guardar" and the slot is **not** released, so the reconciler retries the push instead of
reusing a worktree holding the only copy. A retry continues on that branch. *Rejected:* release first,
save after — the next acquisition's `git reset --hard` destroys the evidence being diagnosed.

**(l) Backlog state lives only in the main checkout.** Reached via `BACKLOG_CWD`; `.backlog/` tracked,
`auto_commit: false` and the reconciler's maintenance pass commits any pending `.backlog/**` changes
in the main checkout itself, with a Conventional Commit message (e.g.
`chore(backlog): sync board state (AU-12 -> In Progress)`) — board moves still land where they belong,
in Conventional Commit shape, with the message held by `buildBoardCommitMessage`'s own tests. Every
dispatcher-owned commit runs `--no-verify`: a slot's `.husky/` hooks are files in the working tree
the WORKER writes in, so committing its work through them would execute code the model under
dispatch authored, and the board commit runs unattended in the main checkout where a stashing hook
would reach into a person's work in progress. `check_active_branches: false` (cross-branch
resolution would read stale copies out of three slots). Slots never touch their own `.backlog/`, which
is excluded from work PRs and from the scope check; `.backlog/.dispatch/` is gitignored. *Rejected:*
Backlog.md's own `auto_commit: true` — its auto-generated commit messages ("Create task AU-2", "Update
task AU-2") are not Conventional Commits and are rejected by the repo's `commit-msg` hook
(commitlint); with `bypass_git_hooks: false` this does not merely fail loudly, it silently loses the
write (the task file never lands on disk — measured 2026-09-06). `bypass_git_hooks: true` was also rejected: it would let every
Backlog-authored commit skip the repo's Conventional Commits rule wholesale, whereas the reconciler
(which already owns writing to the main checkout) builds its messages itself and has them verified
against the real commitlint config in `close.test.ts`. *Also rejected:* per-worktree backlog state — three checkouts writing the same
task files is a merge-conflict generator.

**(m) `Blocked` is the only human column; there is no `Review`.** Ambiguity, an undeclared artifact,
`judgment-day` ESCALATED, an unanswered `needs-guidance`, a promote decision, an exhausted retry budget
— all land in one place with the question written in the task. *Rejected:* a state per reason — the
board shows what is stuck, it does not classify why.

**(n) The local lane takes `tier:minor` only, for now.** Phase 0 measured one Minor task, not a Medium;
Phase 2 widens it after five real tasks. *Rejected:* opening Medium now — the 4-bit probe already showed
scope creep on a much smaller task.

**Harness rules.** No active `HR-<TOPIC>-<NNN>` governs any path this change touches (all nine `byPath`
patterns are anchored under `backend/src/**` or `frontend/src/**`), so there is nothing to COMPLY with or
DEROGATE; `proposal.md` records the resolution. No business rule is affected and no aggregate state
machine changes — the five states are board vocabulary, not a domain invariant.

**Test strategy and runner.** All dispatcher logic is hand-written and written test-first with
`node --import tsx --test`, exposed as `pnpm test:backlog`
(`node --import tsx --test "scripts/backlog/**/*.test.ts"`), matching the `scripts/` convention; the hook
extension rides the existing `pnpm test:hooks`. Detail in Testing strategy below.

## Component design

`scripts/backlog/dispatch.ts` modules — pure functions wherever possible, so they unit-test without a
worktree:

| Module | Responsibility |
| --- | --- |
| `entry` | Triggers and env, resolve `BACKLOG_CWD`, single-flight file lock, orchestrate the pass |
| `maintenance` | Dead locks, orphan slots, merged PRs to `Done`, recompute every parent |
| `guards` | `evaluateGuards(task, board, slots, limits, permissions)` returns dispatch / requeue / block(reason); `permissions` is the frontier lane's loaded-vs-granted allow lists, composed by the caller so this module reads no files |
| `slots` | Acquire and release a worktree, lock lifecycle, lockfile-hash install check |
| `launch` | Build the per-lane command, env and prompt; spawn; stream `stream-json` to disk |
| `close` | Scope check, format, test, reviewer, AC/DoD evidence, commit and PR, or save-and-block |
| `parent` | `deriveParentStatus(children, ownPrMerged)` and its recursive walk |
| `render` | `stream-json` event to human line (shared with `watch.ts`) |

Data on disk:

```
.backlog/.dispatch/
  <TASK_ID>.log                 # nohup redirect of the reconciler run this transition started
  slots.json                    # [{ name, path, lane, taskId|null, pid|null, lockfileHash }]
  locks/<TASK_ID>.json          # { taskId, slot, pid, startedAt, heartbeatAt, lane, attempt, branch }
  <TASK_ID>/intento-<N>/
    stream.jsonl                # raw stream-json
    run.log                     # human-rendered (what backlog:watch tails)
    test.log  review.md
    meta.json                   # sessionId, lane, model, branch, startedAt, endedAt, exitReason
```

A lock is dead when `process.kill(pid, 0)` throws or `heartbeatAt` is older than the TTL; the stream
reader refreshes `heartbeatAt` while the worker emits events.

`scripts/backlog/lanes.json` and one settings file per lane:

```json
{
  "slotsRoot": ".claude/worktrees",
  "slots": ["dispatch-a", "dispatch-b", "dispatch-c"],
  "attempts": 3,
  "lanes": {
    "local": {
      "settings": "scripts/backlog/lanes/local.settings.json",
      "maxParallel": 1,
      "effort": "medium",
      "maxTurns": 40,
      "timeoutMinutes": 30,
      "healthCheckUrl": "http://localhost:1234",
      "reviewerModel": "sonnet",
      "reviewerTimeoutMinutes": 15
    },
    "frontier": {
      "settings": "scripts/backlog/lanes/frontier.settings.json",
      "maxParallel": 2,
      "maxTurns": 120,
      "timeoutMinutes": 90,
      "model": { "direct": "sonnet", "sdd": "opus" }
    }
  }
}
```

`healthCheckUrl` is LM Studio's BASE url — the dispatcher appends `/api/v0/models` itself. There is
no `tiers` field: `launch.ts`'s `resolveLane` is what refuses anything but `tier:minor` on the local
lane, so a second declaration of the same rule could only drift from it. `reviewerTimeoutMinutes`
bounds the close reviewer, which runs while the dispatcher still owns the slot — omit it and it
defaults to 15. `lanes.frontier.maxBudgetUsd` is OPTIONAL and omitted above: set a number when the
machine authenticates with an API key and you want a hard dollar stop; omit it on a subscription
login, where Claude Code's cost ESTIMATE is not billed and the cap only truncates work — `maxTurns`
and `timeoutMinutes` are the guards that always apply.

```json
// scripts/backlog/lanes/local.settings.json — standard Claude Code settings
{
  "model": "<lm-studio-model-id>",
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:1234",
    "ANTHROPIC_AUTH_TOKEN": "lm-studio",
    "ANTHROPIC_MODEL": "<lm-studio-model-id>",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "<lm-studio-model-id>",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "<lm-studio-model-id>",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "<lm-studio-model-id>"
  },
  "permissions": {
    "allow": ["Read", "Grep", "Glob", "Edit(./**)", "Write(./**)"],
    "deny": [
      "Bash(git push:*)", "Bash(git push*)", "Bash(gh:*)", "Bash(gh *)",
      "WebFetch", "WebSearch",
      "Edit(.backlog/**)", "Write(.backlog/**)",
      "Edit(.husky/**)", "Write(.husky/**)",
      "Edit(.claude/**)", "Write(.claude/**)",
      "Edit(scripts/**)", "Write(scripts/**)",
      "Edit(package.json)", "Write(package.json)",
      "Edit(pnpm-lock.yaml)", "Write(pnpm-lock.yaml)",
      "Edit(node_modules/**)", "Write(node_modules/**)",
      "Edit(.git/**)", "Write(.git/**)"
    ]
  }
}
```

`Edit`/`Write` are path-scoped to the slot (the cwd) rather than granted bare, and the deny half
refuses everything that GOVERNS or RUNS the dispatcher itself — the close's `LOCAL_FORBIDDEN_PATHS`
re-checks the same paths against the real diff, because a permission rule that silently fails to
match must not be the only barrier.

The allowlist carries no `backlog` rule and no `pnpm` rule. Both are granted PER LAUNCH, scoped to
this task: `launch.ts`'s `backlogRulesForTask` appends ONE rule, the dispatcher-owned
`worker-edit.ts` wrapper bound to the task id, and `testCommandRuleForTask` appends the task's own
snapshotted `Test command:`. The raw CLI is granted in neither direction — not the write
(`Bash(backlog task edit AU-nn --notes:*)` still admitted a trailing `--status Done`) and not the
read (`Bash(backlog task view AU-nn:*)` matched any longer command line starting with those words),
because **a permission rule matches a PREFIX and cannot narrow what follows it**. The wrapper reads
the whole argv instead, and does the read too (`--view`).

Before every local launch the dispatcher polls `healthCheckUrl` and requires the profile's `model` to
be loaded, else `Blocked` with "servidor local sin el modelo".

**Frontier permissions.** `frontier.settings.json` carries `env: {}` — the cost knob, currently
empty because the lane runs on the account — and its `allow` list is EXPLICIT: `launch.ts` emits that
list plus the two grants the dispatcher itself decides on (the `worker-edit.ts` wrapper and the
validated test command), and nothing else. Both `--allowedTools` and `--disallowedTools` are ALWAYS
emitted, on BOTH lanes, even when a list is empty — `--permission-mode dontAsk` with no
`--allowedTools` is unrestricted, not restricted.

The list is `Read`, `Grep`, `Glob`, `Edit(./**)`, `Write(./**)`, `Agent`, `Skill`, `TodoWrite`,
`Bash(git status:*)`, `Bash(git diff:*)`, `Bash(git log:*)`, `Bash(git show:*)`,
`Bash(git rev-parse:*)`, `Bash(git symbolic-ref:*)`, `Bash(openspec:*)`, `Bash(catalyst:*)`,
`Bash(pnpm --filter * test)` + `Bash(pnpm --filter * test *)`,
`Bash(pnpm --filter * exec prettier --check)` + `Bash(pnpm --filter * exec prettier --check *)` and
`Bash(pnpm --filter * exec tsc --noEmit)` + `Bash(pnpm --filter * exec tsc --noEmit *)` — each command
shipped as an exact-form/with-arguments PAIR rather than one colon-terminated rule: measured (AU-7,
2026-09-07, Claude Code 2.1.263) a Bash rule combining a mid-rule `*` with a trailing `:*` matches
NOTHING, so the single-rule form this section originally described was dead on arrival. The file tools are there because under `dontAsk` a tool
with no allow rule is denied, and a lane holding only `Bash` rules is not a restricted worker but a
worker that cannot open a file; `Agent` and `Skill` because a frontier worker is a full orchestrator,
which means it delegates and reads skills. The commands are what that job needs: inspect the tree
(read-only `git` verbs), run the SDD flow (`openspec`), run the generator (`catalyst`), and verify
its own work in a workspace. **None of them executes a script out of the tree the worker can write
to** — no `node`, `tsx`, `npx`, bare `pnpm run` or `pnpm test:` — which is what makes the
`Edit`/`Write` allowance over `scripts/**` a permission to EDIT a script rather than to run one.

It used to be the project's own list, subtracted from: `launch.ts` read `.claude/settings.json`'s
`permissions.allow` and dropped the dangerous rules by command prefix, on the
theory that the rules people maintain should stay one list that cannot drift. **The subtraction was
the mistake.** An inherited list is a moving target, so the filter had to be right about commands
that did not exist when it was written — in a file whose whole purpose is a person approving a
command for their own interactive session. Measured against the file as it stands: `Bash(fd:*)`,
`Bash(git restore:*)`, `Bash(git branch:*)`, `Bash(eslint:*)`, `Bash(npm test:*)` and
`Bash(pnpm test:hooks:*)` are all in it and no prefix in that filter covered one of them — a finder that reaches
`--exec`, two git verbs that discard work and move branches, and three runners that execute files out
of a tree the worker can write to. An explicit list has the opposite failure mode: it goes stale
towards LESS reach, and a worker that needs one more command says so instead of quietly having it.

**The launch is not the only source of `allow`.** The frontier lane passes
`--setting-sources user,project`, deliberately — this worker runs the FULL harness and needs the
project's hooks and the user file's MCP setup, where the memory protocol's engram server lives
(`.mcp.json` is not a settings source and loads regardless). What it must NOT inherit is
`.claude/settings.local.json`, the file a person's click-approvals accumulate in: 61 rules on this
machine, `Bash(git *)` and `Bash(pnpm *)` among them, and since Claude Code 2.1.211 a worktree reads
the MAIN checkout's copy, so a slot would inherit it whole. Excluding it at the source removes both
the inheritance and the dilemma its wildcards create for a subtraction. The two sources that do load
still bring their `permissions.allow`, and `--allowedTools` ADDS to what they grant instead of
replacing it: the project file's 43 approved rules reach the headless worker. The layering, in order:
(1) the two settings sources load, bringing the project hooks AND their `permissions.allow`; (2) the
launch adds the lane allow list plus the two per-task grants (wrapper, validated test command); (3)
the launch denies its static deny list PLUS every allow rule those loaded sources contribute and the
lane does not grant; (4) a deny outranks every allow, whatever its source. Step 3 is
`settingsSourcePaths` + `loadSettingsAllowRules` + `settingsAllowRulesToDeny`, reading the same two
files the flag names, from the DISPATCHER's own checkout — never from the slot, since the list that
bounds a worker cannot be a file that worker edits.

"Does not grant" is decided by COVERAGE, not by string inequality, because a deny is coarse: the
project file's `Bash(openspec status:*)` is already covered by the lane's `Bash(openspec:*)`, and
denying it would revoke the lane's own grant along with the SDD flow this lane exists to run. The
reverse overlap has no safe answer — a loaded rule BROADER than a rule the launch grants (the project
file's `Bash(pnpm test:hooks:*)` over a task whose test command is `pnpm test:hooks <file>`) is either
denied, revoking the task's own test grant, or kept, handing the worker a runner that executes files
out of a tree it can write to — so the task is blocked with both rules named, for a person to resolve,
which is the intended visibility. The same goes for a loaded rule that scopes a file tool the lane
does not cover AND whose deny would reach inside the slot: a deny on `Read`/`Edit`/`Write` does not
narrow the worker, it stops it opening files there. A scoping that only reaches outside the slot
(`/etc/**`, `~/x/**`, `../**`) is denied like any other rule, which is what the subtraction is for.
That verdict is `guards.ts`'s `findPermissionConflict`, and **guard 1b decides it before a slot is
acquired** — deciding it inside `buildLaunch` spent a worktree, a lock and an attempt to report a
conflict no attempt could resolve; the throw in `settingsAllowRulesToDeny` remains as the invariant
behind the guard. Over the shipped project file the case is per-task and has one shape, a declared
test command that is a narrower form of one of its five script rules (`pnpm test:hooks`,
`test:contracts`, `test:packager`, `test:catalyst-regen`, `cli:test`, each with an argument); the
remedy is to declare the command as `pnpm --filter <pkg> test <file>`, which the lane's
`Bash(pnpm --filter * test)` covers outright, or to narrow the settings rule.
The five engram MCP tools the memory protocol uses are now named in the
lane's `allow` for the same reason the subtraction exists: they reached this worker only through the
project list, and the subtraction would have denied them with the rest.

The whole layering rests on three pieces of documented Claude Code behaviour, none of them measured
in this repo yet — deny outranking allow from any source, a mid-rule `*` matching as a wildcard, and
a compound command line being split rather than admitted by its allowed prefix — so task 9.7 measures
all three in the end-to-end run.

The launch guard asks for CAPABILITIES rather than for a non-empty list: `assertLaneGrantsFileAccess`
throws unless the lane's allow list carries at least one read rule and at least one write rule, and
the task is blocked with that reason. "Non-empty" was satisfied by a list of `Bash` rules and a
worker that could not open a file.

The lane runs the full harness, so the project's `PreToolUse` hook on `Bash`
(`.claude/hooks/auto-allow-readonly-bash.ts`) applies too: it answers `permissionDecision: "allow"`
for a vetted read-only table (`find` without `-exec`/`-delete` included), refusing redirections,
substitutions, heredocs, path-invoked commands and every write-capable mode. That is kept
deliberately — an orchestrator needs to read the repo, and the alternative is one allow rule per
binary, which is the moving target this lane just stopped inheriting. So the EFFECTIVE surface here
is: the lane allow list, plus the read-only commands that hook vets, minus the deny list — and the
deny list is what cancels the project `permissions.allow` those settings files also bring. A deny rule
outranks any allow rule from any source, which is why the deny list keeps entries the lane's own
allowlist no longer contains.

The lane's `deny` is the local lane's list minus exactly two allowances, NARROWED: `Edit`/`Write` on
`.claude/**` and on `scripts/**` stay open here, because a frontier task may legitimately edit a
skill or the tooling (`FORBIDDEN_PATHS` still refuses `scripts/backlog/` and `.claude/settings.json`
against the real diff) — but the executable corners of `.claude/` do NOT: the lane denies
`Edit`/`Write` on `.claude/hooks/**`, `.claude/scripts/**`, `.claude/settings.local.json`,
`CLAUDE.md` and `**/CLAUDE.md` (plus the `Claude.md`/`claude.md` casings, since macOS is
case-insensitive while a permission glob compares the spelling it was given). The
harness EXECUTES the first two inside the slot: the project's `PostToolUse` hook runs
`$CLAUDE_PROJECT_DIR/.claude/hooks/format-with-prettier.ts` after every Write/Edit, and
`CLAUDE_PROJECT_DIR` is the slot the worker writes to — so a hook it writes there runs as the worker
on its very next edit, past every other rule; `.claude/scripts/` runs the same way from
`SessionStart`. `.claude/settings.local.json` is the same surface as `.claude/settings.json` and the
file read LAST, so a rule written there outranks the one it overlays. `CLAUDE.md` is the instruction
file the next reader treats as law. The close's `FORBIDDEN_PATHS`/`FORBIDDEN_BASENAMES` re-check all
of them against the real diff, on both lanes — and `.claude/settings.local.json` needed its own
entry, because those patterns are substrings and it does not contain `.claude/settings.json`.

The frontier list also adds, in both spellings each, the git verbs that stage, commit, move a branch
or throw work away (`git add`, `git commit`, `git restore`, `git branch`, `git clean`) and the two
file finders that can execute what they find (`find`, `fd`). Everything else is mirrored: `Bash(git push:*)`,
`Bash(git push*)`, `Bash(gh:*)`, `Bash(gh *)` — the worker never pushes and never opens a PR,
because the dispatcher's close does both itself; `Bash(backlog task edit:*)`,
`Bash(backlog task edit *)` and `mcp__backlog__task_{edit,create,complete,archive}` — the board is
reachable only through the `worker-edit.ts` wrapper; `WebFetch` and `WebSearch`; and the
`Edit`/`Write` pairs for `.backlog/**`, `.husky/**`, `node_modules/**`, `package.json`,
`pnpm-lock.yaml` and `.git/**` — everything that governs or runs the dispatcher itself.

MCP stays LOADED on this lane (no `--strict-mcp-config`), and that is a deliberate trade: the full
harness's memory protocol lives in an MCP server (engram), so switching it off would cost the worker
the one thing that survives its own context. The backlog MCP's write tools are neutralised by rule
instead, which is why they are enumerated in the deny list above.

**Executor prompt contract.** Both lanes pass `--append-system-prompt-file`, and each gets its own
file. The local executor gets the whole static one
(`.claude/skills/catalyst-backlog/worker-system-prompt.md`) — under `--bare` it is that worker's only
context. The frontier orchestrator gets a SHORT addendum on top of the harness it already loads:
`.claude/skills/catalyst-backlog/frontier-worker-addendum.md` is its template, and
`prompt.ts`'s `buildFrontierAddendum` renders the per-launch halves (the task id and the wrapper
command bound to it) into `.backlog/.dispatch/<id>/intento-N/frontier-addendum.md`, which is the path
the launch passes. It carries only what `CLAUDE.md` cannot: the dispatcher already set the task
`In Progress` and the worker never writes the status, the four wrapper flags and the fact that an
unchecked criterion blocks the attempt, `needs-guidance` as the end of a run that needs a person, and
no `git`/`gh`/install. Without it the frontier worker knew nothing about the wrapper, reached for
`backlog task edit`, was denied, and failed the AC gate every time.

The local lane's user prompt is assembled from six blocks, in order: (1) the task text (`backlog task view AU-nn --plain`), followed immediately by (2) the WORKING DIRECTORY block — the slot path, "every path in this task is relative to it", and the main checkout named as a tree the worker must never touch (the AU-5 executor read the board file's path out of the task text and aimed its first `Edit` at the main checkout); (3) the hook
output — `inject-prompt-context.ts` over the task text and `business-rules-injector.ts` over each
declared file, both fed synthetic stdin; (4) the exact `SKILL.md` paths matched for this task; (5) the
delegation contract verbatim (`skill_resolution` and `status` reporting fields plus the escalation
protocol from `.claude/skills/catalyst-delegation/SKILL.md`); (6) the operating envelope — allowed files,
forbidden paths, the scoped test command, AC and DoD, and on a retry the previous `Blocked` comment and
reviewer findings.

```bash
# local (executor)
claude -p "<assembled prompt>" --bare --strict-mcp-config --setting-sources user --disable-slash-commands \
  --append-system-prompt-file .claude/skills/catalyst-backlog/worker-system-prompt.md \
  --permission-mode dontAsk \
  --allowedTools "<lane allowlist> Bash(<worker-edit.ts wrapper bound to AU-nn>:*) Bash(<task test command>:*)" \
  --disallowedTools "<lane deny list>" \
  --effort medium --max-turns 40 --output-format stream-json --verbose \
  --model "<lm-studio-model-id>"

# frontier (headless orchestrator)
claude -p "trabajemos AU-nn" \
  --setting-sources user,project \
  --append-system-prompt-file .backlog/.dispatch/AU-nn/intento-N/frontier-addendum.md \
  --permission-mode dontAsk \
  --allowedTools "<lane allow list + the per-task wrapper and test-command rules>" \
  --disallowedTools "<lane deny list>" \
  --max-turns 120 [--max-budget-usd <n>] --output-format stream-json --verbose \
  --model "<sonnet for path:direct, opus for path:sdd>"
```

Neither lane passes `--settings`. Phase 1 spike 1.1 measured spawn-env as the injection mechanism that
actually takes effect (`--settings` is kept only as a validated fallback), and the settings FILES are
read by `launch.ts` and translated into the flags above.

The LOCAL lane passes `--setting-sources user` — the narrowest value the flag accepts (an empty one is
not in the grammar). It used to pass none at all, on the reading that `--bare` already kept settings
out; measured wrong (AU-5, 2026-09-07): `claude --help` lists what `--bare` skips — hooks, LSP, plugin
sync, attribution, auto-memory, background prefetches, keychain reads, `CLAUDE.md` auto-discovery —
and settings files are not among them. What the flag's absence actually got was the DEFAULT set, so
the project file's 43 allow rules AND `.claude/settings.local.json`'s 61 click-approvals loaded into
the executor: that attempt ran `python3 -c` (writing a file in the MAIN checkout, outside its slot),
`npx prettier` and `pnpm exec prettier` through rules the lane grants nowhere. With one source named,
the lane composes its deny list from it exactly as the frontier lane does — every loaded allow rule
the lane does not grant becomes a deny — and guard 1b decides the overlaps with no safe answer before
a slot is taken, on both lanes now.

The FRONTIER lane loads two of them — `--setting-sources user,project` — deliberately: it runs the
full harness and needs what those files carry (the project's hooks, the user file's MCP setup, where
the memory protocol's engram server lives). The click-approval overlay
(`.claude/settings.local.json`) is excluded at the source, because a headless worker must never
inherit a person's ad-hoc approvals. `--allowedTools` ADDS to what the two loaded files grant, so the
launch denies back out every allow rule they contribute and the lane does not grant — and when a
loaded rule is BROADER than one the launch grants (or scopes a file tool the lane does not cover),
neither answer is safe, so guard 1b blocks the task with both rules named before any slot is taken.

Both run with `CLAUDE_PROJECT_DIR=<slot>`, `BACKLOG_CWD=<main checkout>` and `BACKLOG_DISPATCH_ACTIVE=1`,
under a wall-clock timeout owned by the dispatcher.

**Trigger wiring.** In `.backlog/config.yml`, single-quoted so YAML keeps `$TASK_ID` literal and the
shell expands it:

```yaml
onStatusChange: 'mkdir -p .backlog/.dispatch && nohup npx --loglevel=error tsx scripts/backlog/dispatch.ts >> ".backlog/.dispatch/$TASK_ID.log" 2>&1 &'
```

The launchd user agent (`~/Library/LaunchAgents/dev.aurora.backlog-dispatch.plist`, template in
`scripts/backlog/`) runs the same entry point on `StartInterval` with `WorkingDirectory` set to the main
checkout — the recovery path for every missed event.

**Observability.** `pnpm backlog:watch AU-12` tails `run.log` of the running attempt; with no argument it
lists busy slots from `slots.json`. The worker writes plan, notes and AC evidence through the `backlog`
CLI, so `backlog browser` shows progress; `meta.json` records the session id for `claude --resume`. macOS
notifications fire on `Blocked` and on PR opened:
`osascript -e 'display notification "AU-12 blocked: <cause>" with title "Aurora dispatch"'`.

## Skill `catalyst-backlog` — outline

`SKILL.md` sections: (1) when to use; (2) **field mapping table** (triage output to task fields);
(3) **label taxonomy** — `tier:`, `lane:`, `path:`, `bc:`, legal values, and Complex implies
`lane:frontier`; (4) **the task rule** — Minor now with no task, Medium/Complex always a task; (5) **when
the orchestrator creates it** — at `/opsx:propose` on the SDD path, before the first code change on the
direct path; (6) **the planning loop** for a PRD (document, milestone, pieces, dry-run of the head,
`--depends-on`, human review of the decomposition); (7) **subtask rules** — `--parent`, branch from the
parent, PR to the parent's branch, derived parent state, who moves the parent after an automatic
decomposition; (8) the **allowed-new-artifacts field**, empty by default — anything else is the
Architectural Artifact Gate asking a human; (9) the **Entrada gate criterion** (work it vs ask about it);
(10) **DoD defaults**; (11) **how to release a `Blocked`** — read the comment, answer the question in the
task, then move it to `Queued` (retry on the same branch) or `To Do` (a session).

`worker-system-prompt.md` (~600 tokens): role and single objective; the loop (read the task, write the
failing test, make it pass, run the scoped test, report); hard limits (only the declared files, never
`.backlog/`, never a security path, no new artifacts); the Phase 0 fixes — no indentation number, "match
the Prettier config"; **on any permission denial or any doubt, stop and return `needs-guidance` with the
question**; and the report format (what changed per file, test command and result, AC coverage,
`skill_resolution` and `status`).

## Root `CLAUDE.md` amendments (candidate wording)

- **Worktree Gate, closing clause:** "**Headless execution:** a task dispatched by
  `scripts/backlog/dispatch.ts` already runs in a reserved worktree slot on its own `task/AU-nn` branch.
  The gate is satisfied by the slot — do not offer it, do not create anything, go straight to the work."
- **Task-Weight Triage, note under the table:** "**Exception — dispatched Minor:** a Minor executed
  headlessly on the local lane carries TDD and a reviewer pass anyway. The tier exempts a human writing
  two lines, not a weak model writing them unattended."
- **Task-Weight Triage, new paragraph:** "**Every Medium and Complex request gets a Backlog task**,
  created by the orchestrator with `.claude/skills/catalyst-backlog/SKILL.md` — at `/opsx:propose` on the
  SDD path, before the first code change on the direct path. Minor is executed on the spot with no task;
  create one only if the user defers it."
- **New Task Gate, before the Intent Gate:** "### Task Gate (ZEROTH gate) — Does the prompt name an
  existing task in order to work it? The `inject-prompt-context.ts` hook attaches the task when the
  prompt matches the backlog prefix and the task exists; you judge the intent. Working it ('trabajemos
  AU-12', 'continúa AU-12') → skip classification, the task already carries the triage: set it
  `In Progress` and go to the Worktree Gate. Asking about it → answer, change no state. No task named →
  continue to the Intent Gate."
- **Architectural Artifact Gate, closing clause:** "**Headless invariant.** With
  `BACKLOG_DISPATCH_ACTIVE=1` there is no human to ask. Any gate that needs a person — Intent Gate
  ambiguity, an artifact not listed in the task's *allowed new artifacts*, `judgment-day` ESCALATED, a
  `needs-guidance` you cannot answer, a `business-rules:promote` decision — ends the run by moving the
  task to `Blocked` with the question written into it. Never assume the answer."
- **SDD Workflow, new clause:** "In a headless run the execution mode is **Automatic**; the mode question
  is not asked."

## Hook extension — `inject-prompt-context.ts`

A fourth labeled block, built like the existing three: read `task_prefix` from `.backlog/config.yml`
(today `au`), match `/\b<prefix>-\d+\b/i` against the prompt, verify the task with
`backlog task view <id> --plain` (run with `BACKLOG_CWD` set to the root returned by `findRepoRoot`), and
emit the task text under its own heading. Conventions inherited: its own budget constant
(`MAX_TASK_BLOCK_CHARS`, one task, truncated) so it never competes with the BR, HR and skill budgets;
`null` means emit nothing; every failure path (no match, task absent, CLI missing or slow, non-zero exit)
degrades silently to `null` with exit 0; the block is emitted **before** the skill block, which the
existing spec pins as last; and the builder is exported so `pnpm test:hooks` drives it without stdin. The
block states the fact only — the intent judgment stays with the orchestrator per the Task Gate.

## Testing strategy

Unit tests (`pnpm test:backlog`, written first): `evaluateGuards` over a table covering all six guards
including the requeue-vs-block distinction, plus guard 1b's permission-composition refusal (blocked
with both rules named, nothing acquired) and the coverage comparison it decides with; `deriveParentStatus` over the precedence table plus grandchild
recursion and "a new To Do child reopens a Done parent"; lock lifecycle (acquire, heartbeat, dead PID,
expired TTL, release, double-acquire refused); lane selection from labels (Complex on local refused, only
`tier:minor` on local); **close ordering** — the planner returns save-then-release, and a failing push
leaves the slot held; the watch renderer over `stream-json` events. Contract tests replay recorded
`stream-json` fixtures under `scripts/backlog/__fixtures__/` (success, `needs-guidance`, mid-run crash,
budget exhaustion) through the renderer and the close planner. The new hook block is unit-tested inside
`pnpm test:hooks`.

Manual end-to-end checklist (evidence recorded on the tracking task): a Minor local task from `Queued` to
an open PR; an SDD frontier task on the security frontier from `Queued` to an open PR with
`/security-review` executed; a deliberately failing task to `Blocked`, re-queued, completed on the same
branch.

**Verifications — Phase 1 spikes (measured 2026-09-06, evidence under the spike scratchpad;
raw logs and JSON results not committed, only the conclusions below)**:

- **`--settings` env injection (1.1):** CONFIRMED. `claude --settings <file>` with an `env` block
  injects it into the spawned process, with and without `--bare` — verified by unsetting every
  `ANTHROPIC_*` var (including the real `ANTHROPIC_API_KEY`) from the parent shell and still getting
  a successful `qwen/qwen3.8-27b` response, corroborated by the LM Studio server log receiving the
  request in the same window. `--bare` still strips the harness cost as before (1,215 vs 23,844 input
  tokens). Decision: spawn-env stays the default (simpler, already proven in Phase 0, no stale
  settings-file risk across lane profiles); `--settings` is a validated fallback if `launch.ts` ever
  needs to carry more than env vars in one file.
- **Path-scoped Edit/Write rules (1.2):** CONFIRMED for `Edit(<relative-glob>)` — `Edit(allowed/**)`
  let an edit inside the glob succeed and denied one outside it (`permission_denials` recorded the
  denied `file_path`; the model's own denial text was the generic "Claude Code is running in don't
  ask mode" message, not a path-specific one). INCONCLUSIVE for `Write(<glob>)` — the local model
  never attempted a `Write` tool call at all under that rule (no `Write` entries in
  `permission_denials`), so neither a pass nor a fail was observed; this looks like a weak-model
  quirk, not a syntax failure, but it is not verified. Decision: use `Edit(<glob>)` as the executor
  allowlist's primary path-scoping mechanism (task 1.2's premise holds); re-verify `Write(<glob>)`
  with a stronger model before relying on it for new-file creation.
- **Hook scripts via synthetic stdin (1.3):** CONFIRMED for both. `inject-prompt-context.ts` accepts
  `{prompt, cwd}` on stdin and emits its plain-text blocks to stdout (exit 0), no live
  UserPromptSubmit event needed. `business-rules-injector.ts` accepts the PreToolUse envelope
  `{tool_name, tool_input:{file_path}, cwd}` and emits the documented
  `{"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":...}}` JSON (exit 0).
  Discovery: this hook WRITES `.claude/.cache/br-injected.json` (a running set of already-injected
  rule IDs) that persists across invocations outside a real session (no SessionStart to wipe it); a
  second run against the same file emitted nothing because both rules were already marked injected.
  Decision: the dispatcher's per-attempt hook-precompute step (task 4.3) MUST delete/reset
  `.claude/.cache/br-injected.json` before each dispatched task attempt, or a rule injected for one
  task silently fails to surface for the next.
- **`--max-budget-usd` semantics (1.4):** CONFIRMED as a hard stop (`is_error:true`,
  `subtype:"error_max_budget_usd"`, `terminal_reason:"budget_exhausted"`), never warning-only. But it
  is enforced at TURN BOUNDARIES, not pre-flight and not mid-generation: the turn already in flight
  always completes and its real cost can overshoot the cap arbitrarily (every run here blew past its
  cap on the very first turn that ran), and the exact turn at which the check catches the overshoot
  varied (1 turn vs. 3 turns for the identical near-zero budget and prompt) — likely a race between
  cost accounting and turn/tool-result processing. Decision: `--max-budget-usd` is a coarse,
  approximate safety net layered on top of `--max-turns`, never the sole or precise stop mechanism.
  Superseded in part (AU-3, 2026-09-07): the cap compares this ESTIMATE against a dollar figure, and
  on a claude.ai subscription login nothing is billed per token — a free local-lane run measured
  `cost=$2.40` for work nobody was charged for. `lanes.json`'s `maxBudgetUsd` is therefore OPTIONAL
  on the frontier lane: present only when the machine authenticates with an API key; `maxTurns` and
  `timeoutMinutes` are the guards that apply regardless of login kind.
- **`onStatusChange` detached latency (1.5):** CONFIRMED via `strings` on the installed Backlog.md
  1.51.0 binary (`Bun.spawn(["sh","-c",command],...)` then `await W.exited` plus draining
  stdout/stderr) and an empirical timing test: a detached callback
  (`nohup sh -c "sleep 30" > /dev/null 2>&1 &`) returned control to `backlog task edit -s ...` in
  ~0.13 s regardless of the 30 s background job; a non-detached callback (`sleep 5`) blocked the same
  command for the full ~5.15 s. Decision: the `nohup ... &` form in tasks.md 2.1's `onStatusChange`
  one-liner is a REQUIRED pattern, not an optional optimization — without it, any status edit
  (human, MCP, or script) blocks for the full dispatched run's duration.
- **LM Studio readiness check (1.6):** CONFIRMED. `GET /api/v0/models` returns
  `data[].{id, state, loaded_context_length, quantization, capabilities}`; the loaded model shows
  `"state":"loaded"` (others show `"not-loaded"`), e.g.
  `{"id":"qwen/qwen3.8-27b","state":"loaded","loaded_context_length":80896,"quantization":"6bit",
  "capabilities":["tool_use"]}`. Decision: the readiness check (task 3.10) matches on
  `data[].id === <configured model>` AND `data[].state === "loaded"`; `loaded_context_length` is
  useful as a secondary sanity check (non-zero implies actually warmed), not required for the
  pass/fail gate.

- **`auto_commit: true` vs. the repo's `commit-msg` hook (Phase 2, measured 2026-09-06):**
  CONFIRMED broken. Backlog.md's own auto-commit writes non-Conventional-Commit messages ("Create
  task AU-2", "Update task AU-2"); this repo's husky `commit-msg` hook (commitlint,
  `@commitlint/config-conventional`) rejects them, and — with `bypass_git_hooks: false` — the
  rejected commit is not a loud failure: the task file itself is never persisted (`backlog task
  create`/`task edit` silently loses the write; reproduced twice). Setting `bypass_git_hooks: true`
  makes the write succeed, but was rejected (see decision (l)) because it would let every
  Backlog-authored commit skip the repo's Conventional Commits rule. Decision: `auto_commit: false`;
  the reconciler's maintenance pass owns committing pending `.backlog/**` changes in the main
  checkout, with a machine-built Conventional Commit message whose shape its own tests hold.

Deferred (not part of Phase 1, not blocking): LM Studio's prompt-cache lifetime versus model load;
`check_active_branches: false` under three slots; Jest `testPathPatterns` matching a slot directory
name; `CLAUDE_PROJECT_DIR` avoiding the HR-BARRELS false positives worktrees are known to produce.

## Risks / Trade-offs

- A weak model widens its scope (measured on 4-bit) → mechanical allowlist check before the PR,
  `--max-turns`, `tier:minor` only, and a reviewer judging conformity per acceptance criterion.
- A worker dies holding a slot → heartbeat plus PID liveness in the maintenance pass; the timer recovers
  even if every callback is lost.
- Work lost on failure → save-before-release, and a failed push keeps the slot rather than freeing a
  worktree that holds the only copy.
- Three checkouts writing one board → all access through `BACKLOG_CWD`, `.backlog/` excluded from work
  PRs and from the scope check, `check_active_branches: false`.
- A dispatch loop → the `Queued`-transition-only rule, the `BACKLOG_DISPATCH_ACTIVE` sentinel, the
  per-task lock, the 3-attempt cap, and nothing leaving `Blocked` automatically.
- `gh` polling misses or duplicates a merge → `Done` is set from the PR's observable state on every pass,
  so it is idempotent and a missed poll self-heals.
- Board vocabulary change → nothing reads the status strings today; rollback is restoring the stock list
  in one file.
- CLI flag drift (`--bare`, `--settings`, `--effort`, `--max-budget-usd`) → the floor is pinned in
  `proposal.md` (Claude Code >= 2.1.260), and profiles keep everything Claude Code understands in its own
  format.
- The local lane never pays off → Phase 0 measured the win on one task; Phase 2 gates any widening on five
  more.

## Assumptions

No blocking open questions. Where the brief left an implementation detail open, the simplest option was
taken: slots named `dispatch-a|b|c`; lock TTL and launchd interval are configuration values with
conservative defaults, tuned after the first real runs; the reconciler serializes itself with a
single-flight file lock so concurrent triggers cannot double-dispatch; `stream-json` is the single
transport, with the human rendering derived from it; the launchd plist ships as a template the developer
installs; and the hook's task block holds one truncated task so it cannot crowd out the other blocks.
