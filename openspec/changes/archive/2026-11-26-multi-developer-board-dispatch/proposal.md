# Proposal

## Why

The board harness assumes one developer on one machine. Solution repositories (T-414) will be worked
by 2–3 developers, and T-415 asks for a design that holds for N. Measured on 2026-11-17: the
dispatcher never reads `assignee` (all 283 catalyst tasks have it empty), so two daemons can take the
same `Queued` task, since its only lock is a local file (`.backlog/.dispatch/slots.lock`); the
reconciler (`runMaintenance`) writes tasks of any developer (step 3 closes every merged task, step 5
recomputes every parent, step 5b rewrites the graph holder — 757 commits); and board commits land on
the local `main` and are never pushed, so another clone never sees them, including a `Done` that
should release a dependent task (guard 3 reads the main checkout's working tree).

## What Changes

- **Team roster.** A versioned `.backlog/team.yaml` lists the developers of the repository, each with
  exactly `id`, `name` and `email`. The task's `assignee` is `@<id>`. This is a NEW architectural
  artifact; the owner gave explicit consent for it (Architectural Artifact Gate, recorded in T-415's
  planning session). Its README section states what belongs in it (id, name, email) and what never
  does (credentials, preferences).
- **Machine identity.** A local, gitignored `.backlog/.dispatch/assignee` holds the id of the
  developer of this machine. The daemon and the interactive Task Gate read it. A missing file, or an
  id absent from `team.yaml`, is a visible error. Nothing is inferred from `git config user.email` or
  from the GitHub login.
- **One task, one developer.** Task selection and every reconciler step that reads a task to act on
  it, or writes it, consider only tasks whose `assignee` equals the machine identity. An unassigned
  task is never dispatched. Guard 3 still reads the whole board, so a dependency owned by another
  developer stays visible.
- **Assignee required at two transitions.** Entering `Queued` (the `onStatusChange` pass on the
  machine that queued) moves a task with no assignee, more than one, or one absent from the roster to
  `Blocked` with a comment naming the cause. Entering `In Progress` from the interactive Task Gate
  writes `assignee` = machine identity, so the merged-PR sweep of that machine closes it.
- **Board synchronization each pass.** Before loading tasks, every pass commits pending board
  changes, fetches, rebases the main checkout's `main` onto `origin/main`, and pushes with a bounded
  `pull --rebase` + retry on rejection. A `Done` from another developer then arrives before guard 3
  reads it, and the waiting task launches on its own.
- **Graph moves to CI.** A GitHub Action, on every push to `main` that changes `.backlog/tasks/**`,
  runs `pnpm backlog:graph --write` and commits and pushes the `board:graph` holder with the default
  `GITHUB_TOKEN`, under a `concurrency` group, with `backlog.md@1.57.4` pinned in the workflow. The
  local reconciler stops refreshing the holder (step 5b and its result fields are removed).
  **BREAKING** for any reader of `MaintenanceResult.graphHolder*`.
- **One daemon per repository.** A new operator command `pnpm backlog:daemon install --assignee @id |
  status | uninstall` validates the id against the roster, writes the machine identity, renders the
  launchd plist with a per-repository label and `WorkingDirectory`, validates it, and reloads it.
  It replaces the manual README procedure. The owner consented to this new command.
- **Branch protection (decision, AC #6).** Solution repositories carry no GitHub rule on `main`: the
  harness imposes a pull request for code, board commits (dispatchers and the Action) go by direct
  push, and a developer who pushes code to `main` outside the flow owns that risk. No GitHub App.
- **Scaffold.** `catalyst new` ships the graph workflow and an empty `team.yaml`, and creates the
  `board:graph` holder task after `pnpm install`.
- **catalyst stays single-developer.** Its `team.yaml` lists one developer (`carlos`), and its open
  tasks get `@carlos` so the filter does not orphan them. Accepted consequence: every catalyst task
  needs an assignee before it is queued.

### Acceptance criteria coverage (T-415)

| AC | Covered by |
| --- | --- |
| #1 filter by assignee, never an unassigned task | dispatcher specs (selection, maintenance, queue admission); tasks 2.x–4.x |
| #2 fetch + push with `pull --rebase` and retry, measured with two clones | board-sync requirement; task 5.x; measurement task 9.1 |
| #3 cross-developer dependency released by a fetched `Done`, measured | guard 3 delta; measurement task 9.2 |
| #4 graph Action, no loop, no concurrent runs; reconciler no longer writes the graph | graph spec deltas; tasks 6.x, 9.4 |
| #5 `catalyst new` creates the holder task and the Action | scaffold spec delta; tasks 7.x |
| #6 direct pushes vs branch protection | decided above; recorded in README by task 8.3 |
| #7 harness processes and business rules reviewed | task 10.1 |
| #8 technical documentation reviewed with `catalyst-docs-from-spec` | task 10.2; developer onboarding guide (new project and existing repository) in task 10.3 |
| #9 one daemon per repository, N daemons measured | daemon requirement; tasks 8.x; measurement task 9.3 |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `backlog-task-dispatcher`: triggers (per-repository timer), main-checkout requirement (synced
  `main`), maintenance pass (assignee filter, no graph refresh, commits pushed by the sync), task
  selection (assignee filter), guard 3 (whole-board read), plus ADDED requirements for the team
  roster and machine identity, queue admission by assignee, board synchronization, and the
  per-repository daemon command.
- `backlog-task-lifecycle`: ADDED requirement that a queued or worked task carries exactly one
  assignee from the roster, written by the Task Gate on `In Progress`.
- `backlog-dependency-graph`: the on-demand query and the graph-holder requirements now name the CI
  workflow as the holder's only writer; ADDED requirement for the workflow itself.
- `scaffold-harness-runtime`: ADDED requirement that `catalyst new` ships the graph workflow and an
  empty roster and creates the holder task.

## Processes affected

None. The `harness` bounded context has no `blueprint/harness/processes.yaml`, and no other bounded
context's process changes. Task 10.1 records the `/processes:check` outcome.

## Business rules affected

None. No business rule lists the `harness` bounded context in `blueprint/business-rules-index.json`.
Task 10.1 records the `/business-rules:check` outcome.

## Harness rules applicable

- HR-ARTIFACTS-001 COMPLY — the template mirror under `packages/cli/src/templates/monorepo/` (the new
  workflow, the empty `team.yaml`, the `scripts/backlog/**` edits) is regenerated by
  `scripts/packager/monorepo.mjs` and stays under `cli-template-drift-check.yml`, whose `paths:`
  filter gains the new workflow path (`drift-check-paths.test.mjs` enforces it).

No other active rule's `byPath` pattern matches the touched paths (`scripts/backlog/**`,
`.github/workflows/**`, `.backlog/**`, `packages/cli/src/generator/**`, `CLAUDE.md`,
`.claude/skills/catalyst-backlog/**`).

## Impact

- `scripts/backlog/`: `types.ts`, `task-view.ts` (parse `assignee`), `entry.ts` (selection filter,
  queue admission), `maintenance.ts` (filter, remove step 5b), `dispatch.ts` (sync before load,
  identity wiring), new `team.ts`, `board-sync.ts`, `daemon.ts`; `dev.aurora.backlog-dispatch.plist`
  (label marker); `README.md`. All mirrored under `packages/cli/src/templates/monorepo/`.
- New `.github/workflows/backlog-graph.yml`; `cli-template-drift-check.yml` `paths:`.
- `package.json`: new `backlog:daemon` script.
- `.backlog/team.yaml` (new), open catalyst tasks (assignee `@carlos`).
- `scripts/packager/monorepo.mjs`, `packages/cli/src/generator/handlers/monorepo.handler.ts`.
- Root `CLAUDE.md` Task Gate, `.claude/skills/catalyst-backlog/SKILL.md` (roster pointer, holder now
  refreshed by CI, assignee at queue/In Progress), skill registry regeneration.
- Every developer machine: `backlog.md@1.57.4` global install (already upgraded by the owner), one
  `pnpm backlog:daemon install` per repository, removal of the legacy unsuffixed launchd agent.
- Supervised work: `scripts/backlog/` is on `SUPERVISED_ONLY_PATHS`, so this change is never
  dispatched.
