# `backlog` dispatcher

The reconciler that turns a `Queued` Backlog.md task into a running headless worker and, on
completion, into a merge-ready PR. It is triggered three ways (a `onStatusChange` callback, a
`launchd` timer, and — inside the maintenance pass — a `gh` poll for merged PRs), but every trigger
runs the exact same idempotent pass over observable state: sweep dead locks and orphan slots,
close out merged PRs, recompute every parent's derived status, pick the next `Queued` task by
priority then age, run it through six guards, acquire a worktree slot, launch the right lane
(`local`, a curated LM Studio executor, or `frontier`, a headless Claude Code orchestrator), and
close — mechanical scope check, format/lint/test, a reviewer or an AC/DoD check, then a PR — or,
on any failure, save the work before ever releasing the slot. See
`openspec/changes/add-backlog-task-dispatch/design.md` for the full rationale and decision log;
this file documents how the pieces fit together operationally.

## Module table

| Module | Responsibility |
| --- | --- |
| `entry.ts` | Orchestration root: resolves `BACKLOG_CWD`, serializes concurrent invocations with a single-flight file lock, applies the anti-loop guard to a status-change trigger, selects the next `Queued` task, and wires maintenance → selection → guards → slot acquisition → launch → close into one pass (`runOnce`) |
| `maintenance.ts` | Runs first on every pass: drops locks with a dead PID or an expired heartbeat, releases slots with no live process, moves a task with a merged PR to `Done` (via `gh`), recomputes every parent's derived state, kills a manually-cancelled `In Progress` task's worker only after its work is saved, and commits any pending `.backlog/**` changes with a conventional message |
| `guards.ts` | `evaluateGuards(task, board, slots)` — the six dispatch guards over the selected task, in fixed order (missing triage, Complex on local, unmet dependency, security path on local, attempts exhausted, no free slot), returning `launch` / `wait` (stays `Queued`) / `block` (moves to `Blocked` with a Spanish cause) |
| `slots.ts` | Acquires and releases one of the three reusable worktrees, the dispatch-lock lifecycle (PID + heartbeat), the lockfile-hash install check, and branch resolution (checkout the existing `task/AU-nn` branch on retry, branch from the parent on a first-time subtask, branch from `main` otherwise) |
| `launch.ts` | Per-lane launch preparation: lane/model resolution from task labels, the exact `claude` command for each lane, and the LM Studio `/api/v0/models` readiness check before a local-lane launch |
| `close.ts` | The dispatch close: `checkScope` (declared-files allowlist + security paths on local, forbidden-paths list on frontier), `planClose` (a pure planner over the ordered steps), and `executeClose` (walks the plan through injected runners, always saving work before releasing a slot on any failure) |
| `parent.ts` | `deriveParentStatus(children, ownPrMerged)` — the parent-state precedence table, applied recursively to grandchildren; parent state is NEVER written by hand |
| `render.ts` | Maps one `stream-json` event to a human-readable log line (`renderEvent`) and replays a whole recorded session (`renderStream`); shared by the close's `run.log` writer and `watch.ts`'s live tail |
| `watch.ts` | `pnpm backlog:watch <id>` tails that attempt's rendered `run.log`; with no id, lists busy slots from `slots.json`. Read-only — never writes board state, a lock, or a slot |
| `notify.ts` | Fires a macOS notification (`osascript`) on `Blocked` and on PR-opened; a no-op on any non-`darwin` platform so unit tests and non-Mac runs never fail on a missing `osascript` binary |
| `dispatch.ts` | The executable entry point every trigger invokes: wires the REAL collaborators (real `fs` under `.backlog/.dispatch/`, real `git`/`gh`/`backlog` shell-outs, a real `claude` spawn) and calls `entry.ts`'s `runOnce` |

`types.ts` holds the shared shapes (task labels, `slots.json`, `locks/<TASK_ID>.json`) every other
module imports from, so the on-disk contract has one source of truth; `prompt.ts` assembles the
local-lane executor's five-block user prompt (see `.claude/skills/catalyst-backlog/SKILL.md` for
the worker-facing side of that contract).

## On-disk data layout

Everything the dispatcher writes at runtime lives under `.backlog/.dispatch/`, which is
gitignored (unlike `.backlog/` itself, which IS tracked — see "Where board state lives" below):

```
.backlog/.dispatch/
  <TASK_ID>.log                 # nohup redirect of the reconciler run this status transition started
  launchd.log                   # StandardOutPath/StandardErrorPath of the launchd timer
  slots.json                    # [{ name, path, lane, taskId|null, pid|null, lockfileHash }]
  locks/<TASK_ID>.json           # { taskId, slot, pid, startedAt, heartbeatAt, lane, attempt, branch }
  <TASK_ID>/intento-<N>/
    stream.jsonl                 # raw stream-json emitted by the worker
    run.log                      # human-rendered (this is what `pnpm backlog:watch` tails)
    test.log
    review.md
    meta.json                    # sessionId, lane, model, branch, startedAt, endedAt, exitReason
```

A lock is dead when `process.kill(pid, 0)` throws (no such process) or when `heartbeatAt` is older
than the TTL (10 minutes, `dispatch.ts`'s `ttlMs: 10 * 60_000`) even with a live PID — the stream
reader refreshes `heartbeatAt` while the worker emits events, so a genuinely hung worker still
gets swept. `slots.json` is the allocation mutex (which of the three worktrees — named
`dispatch-a`, `dispatch-b`, `dispatch-c` — is occupied, by which task, for which lane);
`locks/<TASK_ID>.json` is the liveness detail for whoever currently holds that task. Both are
read and written only through `slots.ts`.

`.backlog/.dispatch/` must exist before the first `onStatusChange` fires — the shell it runs
(`nohup ... > ".backlog/.dispatch/$TASK_ID.log" 2>&1 &`) redirects into that directory and cannot
create it itself. See step 2 of the launchd install below; run `mkdir -p .backlog/.dispatch` once
per checkout that will ever dispatch.

## Lane profiles (`lanes.json`)

`scripts/backlog/lanes.json` holds only what Claude Code itself cannot already express (slot
pool, `maxParallel`, `bare`, `effort`, the direct/sdd model split, the LM Studio health-check URL).
Everything Claude Code DOES already understand — `model`, `env`, `permissions` — lives in a
standard settings file per lane (`scripts/backlog/lanes/local.settings.json`,
`scripts/backlog/lanes/frontier.settings.json`), loaded with `--settings <path>`. This split means
**changing the local model is editing one field**: swap `local.settings.json`'s `model` (and the
matching `ANTHROPIC_*` env values) to point at a different LM Studio model id, nothing in
`lanes.json` or any `.ts` module needs to change. Using Sonnet locally instead of an LM Studio
model is deleting `local.settings.json`'s `env` block entirely.

`local.settings.json` sets every `ANTHROPIC_DEFAULT_{SONNET,OPUS,HAIKU}_MODEL` to the SAME LM
Studio model id — the local lane only ever runs `tier:minor`, so there is no direct/sdd split to
alias differently, but a sub-agent spawned inside the local worker that happens to ask for "opus"
must still resolve to the one model actually loaded. `frontier.settings.json` carries no `env` at
all (it uses the logged-in account); the direct/sdd split there is resolved by `launch.ts` from the
task's `path:` label (`path:direct` → Sonnet, `path:sdd` → Opus, matching
`catalyst-delegation`'s model table) and passed as `--model` on the `claude` invocation itself, not
through env.

**Cost knob:** `ANTHROPIC_DEFAULT_OPUS_MODEL` is the value to change if Opus-priced frontier work
gets too expensive — set it in `frontier.settings.json`'s `env` (currently absent) to redirect
every internal "opus" alias to a cheaper model without touching `launch.ts`'s path-to-alias logic
at all. On the local lane this same key is already set (to the local model id) for the reason
above.

## Where board state lives (`BACKLOG_CWD`, `auto_commit: false`)

The board (`.backlog/tasks/`, `.backlog/config.yml`) lives ONLY in the main checkout, never in a
slot. Every dispatcher process — the reconciler itself and every `backlog` CLI invocation it
makes — is pointed there via `BACKLOG_CWD=<main checkout>`, resolved with
`findRepoRoot`/`scripts/_catalog-runtime/repo-root.ts`. A slot never touches its own `.backlog/`
copy: it is excluded from the scope check (`checkScope` strips any `.backlog/`-prefixed path
before comparing) and from every work PR. This is deliberate, not an oversight — three worktrees
independently writing the same task files would be a merge-conflict generator, which is why
`check_active_branches: false` in `.backlog/config.yml` too (cross-branch resolution would read
stale copies out of three slots that never see each other's writes).

`.backlog/config.yml` sets `auto_commit: false`, which is the opposite of what you might expect
from a tool that manages its own state file. Backlog.md's own auto-commit writes messages like
"Create task AU-2" — not a Conventional Commit — and this repo's `commit-msg` hook (husky +
commitlint) rejects them; worse, with `bypass_git_hooks: false` the rejection is not a loud
failure, the task file is never persisted at all (silently losing the write). So instead, the
reconciler's maintenance pass (`maintenance.ts`, `commitBacklogChanges`) commits any pending
`.backlog/**` change itself, in the main checkout, through the repo's normal (hooked) commit path,
with a Conventional Commit message — e.g. `chore(backlog): sync board state (AU-12 -> In
Progress)`. Board moves still land through the same commit-msg hook every other commit in this
repo goes through; nothing bypasses it.

## Trigger wiring

`.backlog/config.yml`'s `onStatusChange` (single-quoted so YAML preserves `$TASK_ID` literally,
letting the shell expand it):

```yaml
onStatusChange: 'nohup npx --loglevel=error tsx scripts/backlog/dispatch.ts > ".backlog/.dispatch/$TASK_ID.log" 2>&1 &'
```

The `nohup ... &` is REQUIRED, not an optional optimization: Backlog.md runs this callback
**synchronously** and blocks the caller (CLI, MCP, or web UI) until it returns. Measured: a
detached callback returns control in ~0.13s regardless of a 30s background job; a non-detached
one blocks for the job's full duration. Without `nohup ... &`, moving a task to `Queued` would
freeze whoever moved it for the entire dispatched run.

`onStatusChange` never fires on task creation and never fires on a merge — it is a hint, not a
guarantee. Two things cover what it misses: the `launchd` timer below (a missed or crashed
callback), and the maintenance pass's `gh` poll (a merge that happened outside any callback).
Every trigger runs through the identical idempotent pass, so a missed or duplicated event
self-heals on the next one.

## npm scripts

| Script | Command | Use |
| --- | --- | --- |
| `backlog:dispatch` | `tsx scripts/backlog/dispatch.ts` | Run one reconciler pass manually (what every trigger ultimately invokes) |
| `backlog:watch` | `tsx scripts/backlog/watch.ts` | Tail a running attempt's log, or list busy slots — see below |
| `test:backlog` | `node --import tsx --test "scripts/backlog/**/*.test.ts"` | Run every dispatcher unit/contract test |

## Observability: `pnpm backlog:watch`

```bash
pnpm backlog:watch AU-12   # tails the human-rendered run.log of AU-12's current attempt
pnpm backlog:watch         # no id: lists busy slots (name, lane, taskId, pid) from slots.json
```

`watch.ts` only reads — it never writes board state, a lock, or a slot. The log it tails is the
SAME `run.log` the close writes per attempt (`.backlog/.dispatch/<TASK_ID>/intento-<N>/run.log`),
rendered through the shared `render.ts` so a live tail and a post-hoc read of the same file show
identical lines. `meta.json` in that same directory records the session id, so a stuck or
interesting attempt can also be resumed interactively with `claude --resume <sessionId>`.

## Installing the launchd recovery timer

The `onStatusChange` callback in `.backlog/config.yml` is the primary trigger; the launchd agent
below is the recovery path for a trigger that never fires (a missed status change, a crash before
the callback ran). Both invoke the same `scripts/backlog/dispatch.ts` entry point.

1. Copy the template and fill in your machine's paths (`which npx` for the absolute binary path,
   and your main checkout path for `WorkingDirectory`/`StandardOutPath`/`StandardErrorPath`):
   ```bash
   cp scripts/backlog/dev.aurora.backlog-dispatch.plist \
     ~/Library/LaunchAgents/dev.aurora.backlog-dispatch.plist
   # edit the copied file: ProgramArguments[0] and every absolute path
   ```
2. Make sure `.backlog/.dispatch/` exists before the first load — the shell that runs
   `onStatusChange` redirects its output into that directory and cannot create it itself:
   ```bash
   mkdir -p .backlog/.dispatch
   ```
3. Load it:
   ```bash
   launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/dev.aurora.backlog-dispatch.plist
   ```
4. To stop and remove it:
   ```bash
   launchctl bootout gui/$(id -u)/dev.aurora.backlog-dispatch
   rm ~/Library/LaunchAgents/dev.aurora.backlog-dispatch.plist
   ```

Validate any edit to the plist before loading it: `plutil -lint dev.aurora.backlog-dispatch.plist`.

## Releasing a `Blocked` task

`Blocked` is the only human column — the reconciler never takes a task out of it on its own. To
release one:

1. Read the `Blocked` comment: it always carries the cause and, per design.md decision (m), the
   open question written in plain language (an ambiguity, an undeclared artifact, a
   `judgment-day` ESCALATED verdict, an unanswered `needs-guidance`, a failed push, or an
   exhausted attempt budget).
2. Answer the question in the task itself (a comment, or an edit to the task body/AC).
3. Move it:
   - to `Queued` — the dispatcher retries on the SAME `task/AU-nn` branch, with the prior
     `Blocked` comment and any reviewer findings included in the retry's assembled prompt (fresh
     context, same code). This is the right choice for a fixable failure (a red test, a scope
     violation, a push that failed to save).
   - to `To Do` — a human works it in an interactive session instead of redispatching it. Choose
     this when the question needs a person's judgment call the worker cannot make on retry (e.g.
     a genuine scope/requirement change).

Starting over from scratch (rather than retrying) means deleting the remote `task/AU-nn` branch
before moving the task back to `Queued` — otherwise the next dispatch reuses it. The attempt cap
is 3; a task `Blocked` on its third failed attempt has no automatic path back to dispatch and
needs the human decision above regardless.

## Known gotchas

- **`.backlog/.dispatch/` must exist before first use.** Neither `onStatusChange`'s shell nor the
  launchd agent creates it — `mkdir -p .backlog/.dispatch` once per checkout (see the install
  steps above).
- **`.claude/.cache/br-injected.json` must be reset per dispatched attempt.** The
  `business-rules-injector.ts` PreToolUse hook tracks already-injected rule IDs across
  invocations outside a real interactive session (there is no `SessionStart` to wipe it for a
  headless run). Without resetting this file before each dispatched attempt, a rule injected for
  a PREVIOUS task on the same lockfile-shared slot silently fails to surface for the next one —
  the hook prompt-precompute step (`prompt.ts`) deletes/resets it before assembling a fresh
  prompt.
- **`--max-budget-usd` stops at turn boundaries, not mid-generation.** It is a hard stop
  (`is_error:true`, `subtype:"error_max_budget_usd"`), never a warning, but the turn already in
  flight always completes first — real spend can overshoot the configured cap, sometimes on the
  very first turn. Treat it as a coarse safety net layered on top of `--max-turns`, never as a
  precise or sole stop mechanism.
- **`Write(<glob>)` path-scoped permission rules are unverified.** `Edit(<glob>)` (e.g.
  `Edit(allowed/**)`) is confirmed to scope correctly — a denied edit outside the glob is recorded
  in `permission_denials` with the file path. The equivalent `Write(<glob>)` rule was never
  exercised in the Phase 1 spike (the local model never attempted a `Write` tool call at all under
  that rule), so it is unverified, not confirmed broken — re-verify with a stronger model before
  relying on it to gate new-file creation on the local lane.
