# add-backlog-task-dispatch

## Tracking

- Backlog task: **T-1**
- Diagram (source of the seven tramos): `/Users/carlos/Downloads/Flujo Catalyst.pdf`
- Design pages:
  - https://claude.ai/code/artifact/4658c42a-e8d4-469a-8679-fe893434b4f4 — the model and the seven tramos
  - https://claude.ai/code/artifact/7031d80f-662c-4d15-960b-b6c550d5c901 — dispatcher and dispatch close
  - https://claude.ai/code/artifact/641f72af-0371-4813-b2af-9206ee3a5099 — session, SDD execution, task creation
  - https://claude.ai/code/artifact/58ca2f10-f889-4822-ad39-1d16caff9505 — final touches

## Why

The Aurora Catalyst harness (Intent Gate, Task-Weight Triage, Worktree Gate, Architectural Artifact
Gate, quality gates, delegation contracts, SDD) exists only inside an interactive session, so every
queued piece of work waits for a human to open one and every small fix pays the full frontier price —
measured on 2026-09-04 at **62,155 input tokens and 721 s** for a single startup turn. The same Phase 0
probes showed a locally served 6-bit model finishing a real Minor task under a stripped executor
profile in **168 s, 8 turns, 7 tool calls and 0 tool errors**, which makes an unattended queue with a
cheap local lane a measured option rather than a bet.

## What Changes

- A **task queue in Backlog.md** becomes the audit trail of the triage decision: `.backlog/config.yml`
  declares the five states `To Do`, `Queued`, `In Progress`, `Done`, `Blocked` (no `Review`), the label
  taxonomy `tier:minor|medium|complex`, `lane:local|frontier`, `path:direct|sdd`, `bc:<context>`, the
  Definition of Done defaults, `auto_commit: false`, `check_active_branches: false`, and an
  `onStatusChange` callback that launches the dispatcher detached. Replacing the default status list is
  a board-vocabulary change, not a code contract: nothing in the repository reads those strings today.
- A **task-creation protocol**: Minor is executed on the spot with no task (a task only if the user
  defers it); Medium and Complex always get a task in `To Do`, created by the orchestrator with the new
  `catalyst-backlog` skill, carrying files to touch, acceptance criteria, DoD, a scoped test command and
  an explicit *allowed new artifacts* field (empty by default).
- A **board handoff with two ways to work a task**: a person moves it to `Queued` ("do it whole" — a
  worker takes proposal, design and code, reviewed together in one PR) or names it in a session
  ("trabajemos T-12"), which sets `In Progress` and follows today's flow.
- A **dispatcher/reconciler** (`scripts/backlog/dispatch.ts`) driven by three triggers (`onStatusChange`,
  a launchd timer, PR merged via `gh` polling): a maintenance pass (dead locks, orphan slots, merged PRs
  to `Done`, parent recomputation), then six guards over the first `Queued` task (missing triage,
  Complex on the local lane, unmet dependency, security path on the local lane, attempts exhausted, no
  free slot), then slot acquisition over a pool of three reusable worktrees under `.claude/worktrees/`
  with a per-task lock and the anti-loop sentinel `BACKLOG_DISPATCH_ACTIVE=1`.
- **Two lanes as Claude Code settings files**: `scripts/backlog/lanes/local.settings.json` (LM Studio's
  Anthropic-compatible endpoint, one request at a time, `tier:minor` only) and `frontier.settings.json`
  (Sonnet for `path:direct`, Opus for `path:sdd`), plus a minimal `lanes.yaml` for what Claude Code does
  not know (settings path, `maxParallel`, `bare`, `effort`).
- A **dispatch close** shared by both lanes: mechanical scope verification by lane, prettier, lint-barrels
  and the scoped test, a Sonnet reviewer for local-lane work (defects plus conformity with each acceptance
  criterion), AC/DoD evidence, commit on `task/AU-nn` and PR to `main` or to the parent's branch. Any
  failure saves the work first (WIP commit and push, logs under `.backlog/.dispatch/AU-nn/intento-N/`)
  and then moves the task to `Blocked` with cause, question, branch link and log path; cap of 3 attempts.
- **Blocked is a column for people**: the dispatcher never takes a task out of it. Every harness gate that
  needs a human (Intent Gate ambiguity, an artifact not declared in the task, judgment-day ESCALATED,
  `needs-guidance`, a promote decision) ends in `Blocked` with the question written in the task — never in
  an assumed decision.
- **Derived parent state** for decomposed work: any child Blocked wins; Queued/In Progress or a Done/To Do
  mix means In Progress; all Done plus the parent's own merged PR means Done; all To Do means To Do.
  Recomputed on every child transition, on subtask creation (`onStatusChange` does not fire on create) and
  on every reconciler pass.
- **Observability**: `pnpm backlog:watch T-12` tails the human-rendered log of the running attempt,
  `pnpm backlog:watch` lists busy slots, the worker writes plan and notes through the `backlog` CLI, the
  Claude session id is recorded for `--resume`, and macOS notifications fire on Blocked and on PR opened.

### Architectural artifacts requiring explicit consent

Six artifacts change the shape of the project rather than filling an existing one. Per the Architectural
Artifact Gate, the human consents to each one on this proposal; a rejected item is recorded as a deferred
follow-up instead of built.

1. **Skill `.claude/skills/catalyst-backlog/SKILL.md`** (plus `REGISTRY.md` regeneration via
   `catalyst-update-skill-registry`) — the orchestrator needs one documented mapping from triage to task
   fields, labels, DoD defaults, subtask rules and the planning loop. *Considered instead*: the root
   `CLAUDE.md` (it already costs 62,155 tokens per turn and this protocol is only needed when a task is
   actually created — a skill loads on demand); the Backlog.md MCP overview resource (it documents the
   generic tool, not the Aurora label taxonomy, the five states or the Entrada gate criterion).
2. **Backlog config `.backlog/config.yml`** — new state machine, labels, DoD defaults and the
   `onStatusChange` callback; `.backlog/` tracked in git, `.backlog/.dispatch/` gitignored.
   *Considered instead*: keeping the stock statuses and marking the queue with a label — rejected because
   `onStatusChange` fires only on status transitions, so a label queue has no trigger and no board column
   for the human handoff.
3. **Dispatcher folder `scripts/backlog/`** (`dispatch.ts`, `watch.ts`, tests with
   `node --import tsx --test`, npm scripts `backlog:dispatch`, `backlog:watch`, `test:backlog`, a launchd
   plist, a `README.md`, the lane profiles, the security-path and forbidden-path lists) — a new top-level
   script area with its own runner and timer. *Considered instead*: a Claude Code hook (hooks run
   synchronously inside a session process and cannot own a detached worker or a timer); the existing
   `scripts/harness-rules/` and `scripts/business-rules/` runtimes (catalog tooling — a different concern,
   and folding a process supervisor into them would blur both); CI (workers must run on the developer's
   machine to reach LM Studio and the local worktree pool).
4. **Executor worker prompt `.claude/skills/catalyst-backlog/worker-system-prompt.md`** (~600 tokens) — a
   new category of asset: a system prompt shipped for a non-interactive model. *Considered instead*:
   reusing the root `CLAUDE.md` (measured unusable on the local lane at 721 s of prefill) or the skill
   bodies (same budget problem); the executor needs a behavior contract, not the orchestrator's rulebook.
   It lives beside the skill that owns the workflow, not in a new directory.
5. **Root `CLAUDE.md` amendments** — the Worktree Gate headless clause (the slot satisfies it), the
   tier-table exception (a dispatched Minor carries TDD and a Sonnet review because a weak model executes
   it), the rule that Medium and Complex always get a task created by the orchestrator, the Entrada gate,
   and the rule that headless gates end in Blocked. This edits the project's governing convention, so it
   needs consent even though no file is created. *Considered instead*: encoding the headless behavior only
   in the worker prompt — rejected: the same rules must hold for a human session and a headless one, and a
   divergence between the two is invisible drift.
6. **Hook extension `.claude/hooks/inject-prompt-context.ts`** — a new injected block (the task named in
   the prompt, attached after verifying it exists) with its own budget, beside the existing Business Rules,
   Harness Rules and skill blocks. *Considered instead*: letting the orchestrator query the backlog MCP on
   every prompt (non-deterministic, and the headless worker must enter deterministically with
   "trabajemos AU-nn"); a second hook process (the harness-rules and skill-trigger specs both require the
   injection to happen within one `inject-prompt-context.ts` invocation).

## Out of scope

Deliberate follow-ups, not omissions:

- Medium tasks on the local lane (Phase 2, gated on measuring five real tasks first).
- A `PostToolUse` hook that queues a task straight from the orchestrator session.
- One tmux pane per slot.
- A GitHub webhook receiver for merges (this change starts with `gh` polling).
- A CI check requiring the tracking line in proposals.
- Splitting the root `CLAUDE.md` into an orchestrator core plus on-demand references — motivated by the
  62K measurement, but a separate change.
- Rapid-MLX as the local server, if LM Studio's prompt cache proves insufficient.

## Capabilities

### New Capabilities

- `backlog-task-lifecycle`: what a task is and how it moves. Field mapping and label taxonomy, the five
  states, the rule that Minor is done now and Medium/Complex always get a task, the two ways to work a
  `To Do` task from the board, the Entrada-de-prompt gate (mechanical detection plus the orchestrator's
  intent judgment), subtask creation, derived parent state, and the PRD planning loop.
- `backlog-task-dispatcher`: the reconciler. Its three triggers, the maintenance pass, the six guards, slot
  acquisition over the worktree pool with locks and the anti-loop sentinel, lane profiles and model
  resolution, per-lane launch preparation, the dispatch close (mechanical scope check, formatting, scoped
  test, reviewer, PR), failure handling with work preservation and the 3-attempt cap, and observability.
- `headless-harness-execution`: how the harness behaves with no human present. The executor lane's reduced
  contract (pre-injected hook output, allowlists, `--bare`, `--effort medium`, stop-and-report on any
  denial), the headless orchestrator's automatic SDD mode, the Worktree Gate satisfied by the slot, the
  dispatched-Minor exception to the tier table, and the invariant that every gate needing a human decision
  ends in `Blocked` with the question written in the task.

### Modified Capabilities

None. The change extends `inject-prompt-context.ts` with a new labeled block, which the existing
`skill-trigger-injection` and `harness-rules-catalog` specs explicitly allow (each block is declared by the
capability that owns it, with its own budget); no requirement of an existing spec changes.

## Business rules affected

None.

Conflict detection performed against `blueprint/business-rules-index.json` (87 rules, 76 active, 166 `byPath`
patterns). The touched paths are `.claude/**`, `scripts/backlog/**`, `.backlog/**`, root `CLAUDE.md`,
`package.json` and `openspec/changes/**`; no `byPath` pattern matches any of them (the only non
`backend/`, `frontend/`, `blueprint/` pattern in the whole index is
`scripts/contracts/masked-property-guard.test.ts`). No bounded-context code is touched, so no rule of the
twelve indexed BCs (`biller`, `business-partner-portal`, `common`, `dashboard`, `hub`, `iam`, `o-auth`,
`lacrem`, `production-planning`, `reporting`, `sap-integration`, `tools`) is in scope. Pass-of-grace: the
dispatcher reads and writes only harness artifacts and git state — it introduces no domain behavior — so no
further BC is plausibly affected. No contradiction found, no new rule declared, no
`/business-rules:promote` scheduled.

## Harness rules applicable

None.

Resolved from `blueprint/harness-rules-index.json` `byPath` against every path this change touches. All nine
patterns in the index are anchored under `backend/src/**` or `frontend/src/**`
(`@api`, `@app`, `@bridges`, `@aurora`, `frontend/src/app/**`, `frontend/src/@aurora/**`), so no active rule
governs `.claude/**`, `scripts/backlog/**`, `.backlog/**` or the root `CLAUDE.md`. Cross-checked `byKeyword`
for the harness concepts this change does mention: `framework mode` / `catalyst-dev-mode` resolves to
`HR-MODES-001`, whose paths are `backend/src/@app/**` and `frontend/src/app/**` — untouched here, and the
work is Framework mode by definition. No `blocking` rule is violated, so nothing halts.

## Impact

- **Paths touched**: `.claude/skills/catalyst-backlog/{SKILL.md,worker-system-prompt.md}`,
  `.claude/skills/REGISTRY.md` (regenerated), `.claude/hooks/inject-prompt-context.ts`, root `CLAUDE.md`,
  `.backlog/config.yml`, `.gitignore` (`.backlog/.dispatch/`), `scripts/backlog/**` (`dispatch.ts`,
  `watch.ts`, `lanes/{local,frontier}.settings.json`, `lanes.yaml`, path lists, tests, `README.md`, the
  launchd plist), root `package.json`.
- **npm scripts**: `backlog:dispatch`, `backlog:watch`, `test:backlog` (tests run with
  `node --import tsx --test`, matching the `scripts/` convention).
- **launchd**: a user LaunchAgent runs the reconciler every N minutes; it is the recovery path when
  `onStatusChange` misses an event.
- **Backlog state**: lives only in the main checkout, reached with `BACKLOG_CWD`; `.backlog/` is tracked,
  `auto_commit: false`, `check_active_branches: false`; slots never touch their own `.backlog/` copy, and
  `.backlog/` is excluded from work PRs and from the scope check.
- **Worktrees**: a pool of three reusable slots under `.claude/worktrees/` with neutral names, installing
  dependencies only when the lockfile changed and running with `CLAUDE_PROJECT_DIR` set to the slot; caps
  are 1 local and 2 frontier.
- **Session harness**: the orchestrator gains one gate (task named in the prompt) and one obligation
  (create a task for Medium/Complex); no existing gate is removed.
- **Dependencies**: Backlog.md 1.51 (`onStatusChange` with `TASK_ID`/`OLD_STATUS`/`NEW_STATUS`/`TASK_TITLE`,
  per-task frontmatter override, `BACKLOG_CWD`); Claude Code >= 2.1.260 (`--bare`, `--settings`,
  `--max-budget-usd`, `--effort`, `--strict-mcp-config`, `--append-system-prompt-file`); an LM Studio
  Anthropic-compatible endpoint at `localhost:1234` with the profile's model loaded (checked before every
  local launch, `Blocked` otherwise); `gh` for PR creation and merge polling; `tsx` (already present).
- **No product code**: no bounded context, no `packages/cli/` template, no generated file is touched.
