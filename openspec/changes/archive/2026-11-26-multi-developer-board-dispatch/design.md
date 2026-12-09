# Design

## Context

See `proposal.md` (Why) for the measured problem. The constraints that shape the approach, read in the
code on 2026-11-25:

- One pass is `dispatch.ts` `main()` → `runPass()`: `loadAllTasks` (dispatch.ts:2414) reads the board
  through the `backlog` CLI in the main checkout's working tree, then `git fetch origin --prune`
  (dispatch.ts:2469), then `entry.ts` `runOnce()` → `runMaintenance()` (maintenance.ts:968) →
  `reloadTasks()` → `selectNextTask()` over `Queued` (entry.ts:445) → `evaluateGuards()`.
- Maintenance step 6 (`commitBacklogChanges`, dispatch.ts:964) commits `.backlog/**` with
  `--no-verify` and never pushes. Step 3 (~1180) closes merged tasks, 3b (~1221) reverts a hand-written
  `Done`, 3c (~1273) blocks an orphan `In Progress`, 5 (~1360) recomputes parents, 5b (~1404) refreshes
  the graph holder.
- Guard 3 (`checkDependencies`, guards.ts:1248) reads `board.tasksById[dep].status`. Whatever the
  working tree says is what it sees.
- `Task` (types.ts:105) has no `assignee`; `task-view.ts` does not parse it. The `backlog` CLI 1.57.4
  replaces all assignees with `-a` and filters with `--unassigned`.
- The plist template (`dev.aurora.backlog-dispatch.plist`) hard-codes the label
  `dev.aurora.backlog-dispatch`; logs, slots (`lanes.json` `slotsRoot: .claude/worktrees`) and the
  single-flight lock are already relative to the repository.
- `scripts/backlog/**` is on `SUPERVISED_ONLY_PATHS` and is mirrored into
  `packages/cli/src/templates/monorepo/` by `scripts/packager/monorepo.mjs`.

## Goals / Non-Goals

**Goals:**

- Each task file has one writer: its assignee's machine, or the graph workflow for the holder.
- A board change made on one clone reaches every other clone within one pass of each side.
- Installing the dispatcher in a second repository on the same machine is one command.

**Non-Goals:**

- No machine-wide cap across repositories: `maxParallel` stays per repository (see Risks).
- No notification between developers; a cross-developer dependency is a human conversation.
- No reassignment automation and no load balancing between developers.
- No GitHub branch protection, App or ruleset (decided, proposal AC #6).

## Decisions

### D1 — Roster: `.backlog/team.yaml`, parsed by a new `scripts/backlog/team.ts`

Shape: `developers: [{ id, name, email }]`, exactly those keys. `team.ts` exports
`loadTeam(mainCheckoutPath)` returning either the roster or a typed error naming the entry and the
offending key (extra key, missing key, duplicate id). It uses the `yaml` package already declared in
the root `package.json` (so the scaffold's copied manifest declares it too). Strict keys on purpose:
the file is versioned and shared, and a stray `token:` key would be a secret in git; refusing it
makes that visible at the first read instead of relying on review.

Alternative rejected by the owner: deriving developers from `git log` authors or GitHub collaborators
(inference, golden rule 1).

### D2 — Identity: `.backlog/.dispatch/assignee`, bare id

The file holds the bare id (`carlos`); a task's assignee is `@carlos`; ownership is the exact string
comparison `task.assignee === '@' + identity`. Readers always resolve the MAIN checkout through
`entry.ts`'s `resolveContext` (`.backlog/.dispatch/` exists only there), so a session in a worktree
reads the same file. The path is already gitignored (`.gitignore:48`).

Rejected by the owner: `git config user.email`, the GitHub login (`gh api user`). Both are
inference, and both change for reasons unrelated to who owns the dispatcher of this checkout.

### D3 — `assignee` on `Task`: a list, validated where it matters

`task-view.ts` parses the `Assignee:` line of `backlog task view --plain` into
`assignees: string[]` (empty when absent). Keeping the list rather than collapsing to one value lets
queue admission name "two assignees" as its own cause. A helper `ownerOf(task)` returns the single
assignee or `null`; every filter uses `ownerOf(task) === '@' + identity`. The exact plain-output
shape is captured from the real CLI as a fixture before the parser test is written (task 2.1).

### D4 — Invocation order: admission → lock → roster → sync → identity → load → maintenance → select

```
main()
 ├─ dispatcher-owned callback? → exit           (unchanged)
 ├─ queue admission       only for the trigger's TASK_ID, NEW=Queued, OLD≠Queued;
 │                        BEFORE the single-flight, so a trigger that finds a pass
 │                        running still blocks a malformed queueing
 ├─ acquireSingleFlight() already running → exit
 ├─ loadTeam()            invalid → report, stop
 ├─ syncBoard()           commit → fetch → rebase origin/main → push (≤3 tries)
 │                        failure → report + notify, run maintenance, skip selection
 ├─ readIdentity()        missing/unknown → report + notify, stop
 ├─ loadAllTasks()        now sees what other clones pushed
 ├─ runMaintenance(identity)
 └─ select (owned Queued only) → guards (whole board) → slot → launch
```

Why admission and sync precede the identity check: a person can queue a task for a colleague from a
machine that runs no dispatcher. That machine must still block a malformed queueing (owner decision:
the check runs where the transition happened) and still push the change, or the colleague never
receives it. Neither step needs to know who this machine is.

Why the identity check stops the pass before maintenance: steps 3–5 cannot be filtered without an
identity, and running them unfiltered is exactly the multi-writer defect this change removes.

### D5 — Board synchronization: `scripts/backlog/board-sync.ts`

A pure function over an injected git collaborator, so every branch is unit-tested without a
repository:

1. Refuse unless `git rev-parse --abbrev-ref HEAD` is `main` (reason: a rebase of another branch onto
   `origin/main` would rewrite a person's work).
2. Commit pending board changes with the existing `commitBacklogChanges` (same pathspec, same
   `--no-verify`, same foreign-file exclusion).
3. `git fetch origin --prune` — this REPLACES the fetch at dispatch.ts:2469; the remote branch list
   for guard 4b is read after it, unchanged.
4. `git rebase origin/main`. On conflict: `git rebase --abort`, report the conflicting paths. No
   `--autostash`: a dirty tracked file in the main checkout is a visible refusal, not something to
   hide and restore behind the person's back (golden rule 2).
5. `git push origin main`. On a non-fast-forward rejection: back to step 3, at most 3 attempts total;
   any other push error is reported at once.

Alternative considered: also push right after maintenance step 6, in the same pass. Rejected: a
second push path with its own failure handling, for a latency the next pass (≤ the 300 s timer, or
the next status change) already bounds. One sync point keeps the order the owner fixed.

Why the rebase cannot normally conflict: every task file has one writer (D6) and the holder is
written only in CI. A conflict therefore means a person edited another developer's task by hand; the
pass stops and says so.

### D6 — Filter placement: selection and four maintenance steps

- `entry.ts`: `selectNextTask(queued.filter(owned))`. `evaluateGuards` keeps receiving the WHOLE
  board, so guard 3 resolves a dependency owned by anyone.
  Selection evaluates the owned candidates in priority-then-age order and skips one that waits on an
  unfinished dependency, so a dependency owned by another developer cannot starve the queue.
- `maintenance.ts`: `MaintenanceContext` gains `identity: string`. Steps 3, 3b and 3c skip tasks not
  owned; step 5 reads all children and writes a parent only when the parent is owned. Steps 0, 1, 2
  and 4 work on locks and slots, which only exist on the machine that dispatched them, so they stay
  unfiltered.
- Queue admission (D4) is the one write on a task this machine may not own: the trigger's own task,
  moved to `Blocked`, on the machine where a person queued it. It is bounded to that task id.

### D7 — Interactive Task Gate writes the assignee

Root `CLAUDE.md` Task Gate, `.claude/skills/catalyst-backlog/SKILL.md` and `.claude/commands/task.md`
change from "set it `In Progress`" to one edit: `backlog task edit T-nn -s "In Progress" -a @<id>`,
`<id>` read from the main checkout's `.backlog/.dispatch/assignee`. Missing identity → stop and say
how to declare it. Task already assigned to another developer → report and ask (a question means
stop), never overwrite. Reason it is required (measured): steps 3 and 3c only act on owned tasks, so
an unassigned `In Progress` task would never be closed by any reconciler.

### D8 — Graph workflow `.github/workflows/backlog-graph.yml`

```yaml
on:
  push:
    branches: [main]
    paths: ['.backlog/tasks/**']
concurrency: { group: backlog-graph, cancel-in-progress: false }
permissions: { contents: write }
```

Steps: `actions/checkout@v4` with `ref: main` and `fetch-depth: 0`; pnpm and Node 26 as
`tooling-tests.yml` does (`pnpm/action-setup@v4` reads `packageManager`, so no corepack is needed);
`npm i -g backlog.md@1.57.4`; `pnpm install --frozen-lockfile`; `pnpm backlog:graph --write`; if the
holder file changed, commit only that path as `chore(backlog): refresh dependency graph` and run
`git pull --rebase origin main && git push origin HEAD:main`, at most 3 attempts.

Open points decided here:

- **`ref: main`, not the event SHA.** GitHub keeps at most one pending run per concurrency group and
  drops the older pending ones, so the run that survives must render the latest `main`, not the
  commit that happened to trigger it.
- **`fetch-depth: 0`.** The rebase before the push needs the merge base with the newer `main`, and the
  board CLI with `remote_operations: true` runs its own `git fetch` and reads git history; a depth-1
  clone makes both depend on what GitHub happens to have in the shallow pack. The board repository is
  small, so the full clone costs seconds.
- **`remote_operations` / `check_active_branches` unchanged.** CI must read the board exactly as every
  developer machine does, or the holder would show a view nobody else computes. Whether the CLI's own
  fetch needs credentials stops mattering: `actions/checkout` persists the job's `GITHUB_TOKEN` in the
  clone's git config, so that fetch authenticates either way. Task 9.4 measures parity (CI holder text
  equals local `pnpm backlog:graph` on the same commit).
- **No loop.** GitHub documents that events triggered with the job's `GITHUB_TOKEN` create no new
  workflow run (verified by the owner in GitHub docs). Independently, `decideGraphWrite` returns
  `unchanged` on a second run over the same board, so even a re-trigger would commit nothing.
- **Version pinned in the workflow, not a devDependency.** The owner measured 1.57.4 against 1.55.3:
  identical `task list --plain` / `task view --plain` output and 1565/1565 `pnpm test:backlog`. Every
  machine runs the same global version; a devDependency would make `pnpm install` pull a second copy
  nobody calls locally.

The same file ships in the template (D10), so it carries nothing catalyst-specific.

### D9 — Remove the local graph refresh

Delete maintenance step 5b, `MaintenanceResult.graphHolderRefreshed|graphHolderAmbiguous|
graphHolderRefreshError`, and `MaintenanceBacklog.setDescription`/`readDescription` (only step 5b
uses them; `graph-cli.ts` binds `realBacklog`'s own methods directly). `graph.ts` and
`backlog:graph --write` are unchanged: the workflow calls the same CLI.

### D10 — Daemon command `scripts/backlog/daemon.ts` (`pnpm backlog:daemon`)

- Label: `dev.aurora.backlog-dispatch.<slug>`, `<slug>` = basename of the main checkout, lowercased,
  every character outside `[a-z0-9-]` replaced by `-`. The template gains a `__LABEL__` marker.
- `install --assignee @<id>`: `loadTeam` → id must exist → write identity → compute `__NODE_BIN__`,
  `__REPO_ROOT__`, `__PATH__` exactly as README's block does today → render to a temp file →
  `plutil -lint` and zero surviving `__[A-Z_]*__` markers → refuse if
  `~/Library/LaunchAgents/<label>.plist` exists with a different `WorkingDirectory` (two repositories
  with the same basename would otherwise overwrite each other's agent, silently) → move into place →
  `launchctl bootout gui/<uid>/<label>` (a "not loaded" answer is fine) → `launchctl bootstrap`.
- `status`: identity, label, `launchctl print` loaded or not, `WorkingDirectory`.
- `uninstall`: bootout and delete this repository's plist only; the identity file stays, since the
  interactive Task Gate still reads it.
- Every effect is injected, as in the other modules, so the command is unit-tested without launchd.

The legacy unsuffixed agent is removed once, by hand, on the machines that installed it from the
README (catalyst's own machine today): a one-line README migration note, not code, because no
machine installs it any more after this change.

### D11 — Scaffold

- `scripts/packager/monorepo.mjs`: add `.github/workflows/backlog-graph.yml` to the `fg` list, and
  write `publish/.backlog/team.yaml` as `developers: []\n` instead of copying catalyst's (it names a
  real developer). Deterministic output, so the drift check stays meaningful (HR-ARTIFACTS-001).
- `cli-template-drift-check.yml`: add the workflow path to `paths:`; `drift-check-paths.test.mjs`
  already fails when an `fg` glob is missing there.
- `monorepo.handler.ts`: after `regenerateBusinessRulesIndex`, `createGraphHolderTask(appName)` runs
  `backlog task create` with catalyst's holder title and labels (`tier:minor`, `lane:frontier`,
  `path:direct`, `bc:board`, `mode:supervised`, `board:graph`, ordinal 1), then
  `pnpm backlog:graph --write`. After the install because the second command needs `tsx`. A missing
  `backlog` binary fails `catalyst new` with the command's error: the harness needs it anyway.

### D12 — Test strategy

TDD, red → green → refactor, runner `pnpm test:backlog` scoped to the file under test
(`node --import tsx --test scripts/backlog/<file>.test.ts`). New pure modules (`team.ts`,
`board-sync.ts`, `daemon.ts`) get colocated `*.test.ts` with injected effects; `entry.test.ts` and
`maintenance.test.ts` gain cases for the filter, and lose the step-5b cases. The packager and the
handler are covered by `pnpm test:packager` and `pnpm cli:test`. Behavior that unit tests cannot
prove — two clones against one bare remote, N launchd agents, the workflow on GitHub — is measured
explicitly in tasks group 9, with the evidence recorded in T-415.

## Risks / Trade-offs

- [A developer's machine is off, so their merged task never reaches `Done` on the board and a
  dependent task of a colleague waits] → Accepted by design (one task, one writer). The waiting task
  shows its dependency in the graph; the colleague asks. No code path writes the task for its owner.
- [Latency: a `Done` takes up to one pass on each side to propagate, ~10 min with the 300 s timer]
  → Acceptable for task-sized work; a status change triggers a pass at once on the machine where it
  happens.
- [N repositories on one machine multiply concurrent workers, since `maxParallel` is per repository]
  → Measured in task 9.3; no machine-wide cap until a measured incident asks for one (YAGNI).
- [A person edits another developer's task by hand and the rebase conflicts] → The pass aborts the
  rebase, names the paths and selects nothing; the person resolves it. No automatic resolution.
- [The main checkout has uncommitted tracked changes, so the rebase refuses] → Reported every pass
  until cleaned; the Worktree Gate already forbids editing there.
- [A workflow with `contents: write` and a push path] → It runs only on `push` to `main` (no
  `pull_request_target`, no untrusted ref), executes code already merged, and stages one path.
  `/security-review` evaluates it (task 11.2).
- [Removing step 5b changes `MaintenanceResult`] → No consumer outside `scripts/backlog/` reads those
  fields (verified by grep in task 6.1 before deleting).

## Migration Plan

1. Merge with catalyst's `team.yaml` (`carlos`; the email is filled by the implementer, never
   invented) and every open catalyst task assigned `@carlos` (`backlog task list --unassigned`).
2. On catalyst's machine: remove the legacy `dev.aurora.backlog-dispatch` agent, run
   `pnpm backlog:daemon install --assignee @carlos`, confirm `status`.
3. Confirm the first workflow run writes the holder and the next local pass leaves it alone.
4. Rollback: revert the PR, reinstall the legacy agent with the old README block; `team.yaml` and the
   identity file are inert without the code that reads them.
