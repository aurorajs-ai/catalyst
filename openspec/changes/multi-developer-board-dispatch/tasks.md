# Tasks

TDD is active for every hand-written code task (red → green → refactor, `superpowers:test-driven-development`).
Runner: `pnpm test:backlog`, scoped to the file under test
(`node --import tsx --test scripts/backlog/<file>.test.ts`). Tests stay colocated in
`scripts/backlog/*.test.ts`. After every group that edits `scripts/backlog/**`, `.github/workflows/**`
or another mirrored path, regenerate the template mirror with `node scripts/packager/publish.mjs` and
verify `git status --porcelain -- packages/cli/src/templates/monorepo` lists exactly the mirrored
copies of that group's edits. This change is supervised: `scripts/backlog/` is on
`SUPERVISED_ONLY_PATHS`, so it is never dispatched.

## 1. Team roster and machine identity

- [x] 1.1 Write failing tests in `scripts/backlog/team.test.ts` for `loadTeam`: valid roster, empty `developers`, missing key, extra key (`token`), duplicated `id`, missing file; and for `readIdentity`: missing file, empty file, id not in roster, valid id, main-checkout resolution from a worktree path. Verify they fail for the missing module.
- [x] 1.2 Implement `scripts/backlog/team.ts` (`loadTeam`, `readIdentity`, `isOwnedBy`) per design D1–D2 with the `yaml` package already in the root `package.json`; verify 1.1 passes.
- [x] 1.3 Create catalyst's `.backlog/team.yaml` with one entry (`id: carlos`, `name: José Carlos Rodríguez Palacín`, `email:` the owner's real address, asked of the owner, never invented); verify `loadTeam` on the repository returns one developer.
- [x] 1.4 Add a "Team roster and machine identity" section to `scripts/backlog/README.md` (what belongs in `team.yaml`: `id`, `name`, `email` only; what never does: credentials, tokens, preferences; the identity file and how it is written) and a pointer to it from `.claude/skills/catalyst-backlog/SKILL.md`; then run `catalyst-update-skill-registry` and verify `.claude/skills/REGISTRY.md` is regenerated without drift.

## 2. Assignee on the task model

- [x] 2.1 Capture the real `backlog task view --plain` output (CLI 1.57.4) of a task with no assignee, one assignee and two assignees as fixtures; write failing tests in `scripts/backlog/task-view.test.ts` for `assignees` parsing and `ownerOf`; verify they fail.
- [x] 2.2 Add `assignees: string[]` to `Task` in `scripts/backlog/types.ts` and parse it in `scripts/backlog/task-view.ts`; update fixtures/builders that construct `Task`; verify `pnpm test:backlog` is green.
- [ ] 2.3 Assign `@carlos` to every catalyst task in `Queued`, `In Progress` or `Blocked` (`backlog task list --unassigned -s <status> --plain`, then `backlog task edit <id> -a @carlos`, excluding the `board:graph` holder); `To Do` tasks stay unassigned — queue admission requires the assignee when they are queued. Verify no task in those three statuses is listed by `backlog task list --unassigned --plain`. Run it BEFORE 8.4: a per-repository daemon started first leaves an unassigned `In Progress` task without any reconciler to close it.

## 3. Queue admission and selection filter (`entry.ts`)

- [x] 3.1 Write failing tests in `scripts/backlog/entry.test.ts`: a status-change trigger to `Queued` blocks the task with no assignee, with two assignees, and with an id absent from the roster, each with its own comment; leaves a task assigned to another roster developer `Queued`; `selectNextTask` input is filtered to owned tasks (another developer's higher-priority task is never selected; an unassigned task is never selected); guards still receive the whole board. Verify they fail.
- [x] 3.2 Implement queue admission and the owned-only selection in `scripts/backlog/entry.ts` per design D4/D6; verify 3.1 passes and the existing `entry.test.ts` cases stay green.
- [x] 3.3 Add a guard-3 test in `scripts/backlog/guards.test.ts` where the dependency is assigned to another developer and `Done` on the board: the task passes guard 3; and `To Do`: it waits. Verify it passes with no change to `checkDependencies` (it reads the whole board), and update the guard-chain section of `scripts/backlog/README.md` with the whole-board rule.
- [x] 3.4 Implement design D7 (the interactive Task Gate): edit the root `CLAUDE.md` Task Gate ("Working it"), `.claude/commands/task.md` and section 8 of `.claude/skills/catalyst-backlog/SKILL.md` so a session reads the identity from the MAIN checkout, stops without changing state when it is missing or not in the roster, asks before reassigning a task of another developer, and otherwise sets `In Progress` and `-a @<id>` in one `backlog task edit`; regenerate the mirror and run the registry check.

## 4. Maintenance acts only on owned tasks (`maintenance.ts`)

- [x] 4.1 Write failing tests in `scripts/backlog/maintenance.test.ts`: step 3 leaves another developer's merged task alone; steps 3/3b/3c never touch an unassigned `In Progress`; step 5 reads all children but writes a parent only when owned; steps 0/1/2/4 still rescue locks and slots regardless of assignee. Verify they fail.
- [x] 4.2 Add `identity` to `MaintenanceContext` and apply the filter in steps 3, 3b, 3c and 5 per design D6; update the module header comment and the spec citations to the new requirement names ("The maintenance pass precedes task selection on every pass", "Maintenance acts only on tasks assigned to this machine"); verify 4.1 passes.
- [x] 4.3 Update the `maintenance.ts` row of the README module table and its "Load-bearing invariants" with the single-writer rule; verify the README names no step that no longer exists.

## 5. Board synchronization each pass

- [x] 5.1 Write failing tests in `scripts/backlog/board-sync.test.ts` over an injected git collaborator: not on `main` refuses; commit → fetch → rebase → push order; non-fast-forward rejection retries up to 3 attempts then reports; rebase conflict aborts the rebase and reports the paths; any other push error reports at once; a clean board with nothing to push still fetches and rebases. Verify they fail.
- [x] 5.2 Implement `scripts/backlog/board-sync.ts` per design D5, reusing `commitBacklogChanges`; verify 5.1 passes.
- [x] 5.3 Wire the pass order of design D4 into `scripts/backlog/dispatch.ts` (roster → admission → sync → identity → load → maintenance → select), removing the standalone `git fetch origin --prune` at the old site and reading the remote branch list after the sync; add tests for the order where it is testable through `runOnce`/its context (sync failure: maintenance runs, selection skipped; missing identity: no maintenance, no selection); verify `pnpm test:backlog` is green.
- [x] 5.4 Document the pass order, the `main`-checked-out requirement and the sync failure modes in `scripts/backlog/README.md` ("Process model"); verify the section matches `dispatch.ts`.
- [x] 5.5 Fix where the loss starts: run queue admission of the triggering task BEFORE `acquireSingleFlight` in `scripts/backlog/dispatch.ts`, so a status change to `Queued` that arrives while another pass holds the lock is still admitted; write the failing test first (admission blocks the malformed task while the single-flight is held).

## 6. Graph refresh moves to CI

- [x] 6.1 Grep the repository for `graphHolderRefreshed`, `graphHolderAmbiguous`, `graphHolderRefreshError` and `MaintenanceBacklog.setDescription`/`readDescription` and confirm no consumer outside `scripts/backlog/`; then delete their step-5b tests and add a failing test that a maintenance pass over a board whose dependencies changed calls no description write; verify it fails.
- [x] 6.2 Remove step 5b, the three result fields and the two `MaintenanceBacklog` methods from `scripts/backlog/maintenance.ts` and its wiring in `scripts/backlog/dispatch.ts` per design D9; verify 6.1 passes and `graph.test.ts` stays green.
- [x] 6.3 Create `.github/workflows/backlog-graph.yml` per design D8 (push to `main` on `.backlog/tasks/**`, `concurrency` without cancel, `contents: write`, checkout `ref: main` + `fetch-depth: 0`, pnpm + Node 26 as `tooling-tests.yml`, `npm i -g backlog.md@1.57.4`, `pnpm backlog:graph --write`, commit only the holder path, `pull --rebase` + push with 3 attempts); verify with `actionlint` if available, otherwise by reading it against D8 line by line.
- [x] 6.4 Update the dependency-view section of `scripts/backlog/README.md` and section 13 of `.claude/skills/catalyst-backlog/SKILL.md` ("Refresh timing": the workflow is the holder's only writer; the holder can lag by one workflow run and by unpushed changes); run `catalyst-update-skill-registry`; verify no text still says the maintenance pass refreshes the holder (`grep -rn "step 5b\|5b" scripts/backlog .claude/skills/catalyst-backlog`).
- [x] 6.5 In `.github/workflows/backlog-graph.yml`, stage only the holder task's file (never every file under `.backlog/tasks`); verify with `actionlint`.

## 7. Scaffold ships the graph workflow, an empty roster and the holder task

- [x] 7.1 Write failing tests in `scripts/packager/` that the emitted template holds `.github/workflows/backlog-graph.yml` byte-equal to the source, and a `.backlog/team.yaml` with `developers: []` and no catalyst name or email; verify they fail.
- [x] 7.2 Add the workflow glob to `copyMonorepo()` and write the empty roster in `scripts/packager/monorepo.mjs` per design D11; add the workflow path to `cli-template-drift-check.yml` `paths:`; verify `pnpm test:packager` (including `drift-check-paths.test.mjs`) passes and the regenerated mirror is committed.
- [x] 7.3 Write a failing test in `packages/cli` for `newMonorepo` that, after `pnpm install` and `br:generate`, it runs `backlog task create` with the holder title and labels and then `pnpm backlog:graph --write`, and that a failure of either propagates; verify it fails.
- [x] 7.4 Implement `createGraphHolderTask` in `packages/cli/src/generator/handlers/monorepo.handler.ts`; verify 7.3 passes with `pnpm cli:test`, then run `catalyst new` against a scratch directory with the local CLI build and verify the new board has exactly one `board:graph` task whose description starts with the view header, and that `git show --name-only aurora/scaffold` lists no `.backlog/tasks/` file.
- [x] 7.5 Strengthen `packages/cli/test/generator/handlers/new-monorepo-graph-holder.test.ts` ("fails naming the binary" asserts the spawn ENOENT error; drop the tautological test-command assertion; check it fails without the binary check) and update the stale "step 5b" comments in `scripts/backlog/dispatch.test.ts`.
- [x] 7.6 Record the 7.4 evidence in `openspec/changes/multi-developer-board-dispatch/evidence/scaffold-7.4.md`: a fresh `catalyst new` with the local CLI has exactly one `board:graph` task whose description starts with the view header, and `.backlog/tasks/` is not in the `aurora/scaffold` commit.

## 8. One daemon per repository (`pnpm backlog:daemon`)

- [x] 8.1 Write failing tests in `scripts/backlog/daemon.test.ts` over injected effects: label slug derivation; `install` refuses an id absent from the roster (writes nothing); writes the identity; renders all four markers; refuses on `plutil -lint` failure or a surviving marker; refuses an existing plist of the same label with a different `WorkingDirectory`; runs bootout then bootstrap; is idempotent; `status` output; `uninstall` removes only this repository's agent and keeps the identity. Verify they fail.
- [x] 8.2 Add the `__LABEL__` marker to `scripts/backlog/dev.aurora.backlog-dispatch.plist`, implement `scripts/backlog/daemon.ts` per design D10, and add `"backlog:daemon": "tsx scripts/backlog/daemon.ts"` to the root `package.json`; verify 8.1 passes and `monorepo-script-paths.test.mjs` stays green.
- [x] 8.3 Replace README "Installing the `launchd` recovery timer" with the `backlog:daemon` command, add it to "Operator commands", add the one-line legacy-agent removal note, and record the branch-protection decision (AC #6: no GitHub rule on `main` in solution repositories, board commits by direct push, code by PR through the harness, a direct code push to `main` is the pusher's risk); verify every command in the section runs as written.
- [ ] 8.4 On catalyst's machine: boot out and delete the legacy `dev.aurora.backlog-dispatch` agent, run `pnpm backlog:daemon install --assignee @carlos`, and verify `pnpm backlog:daemon status` shows the per-repository label loaded with `WorkingDirectory` = the main checkout, and the next timer pass logs a sync and a selection in `reconciler.log`.

## 9. Measurements with evidence (recorded in T-415)

- [x] 9.1 AC #2: two clones (A, B) of one bare remote, each with its own identity in one roster; commit a board change on each and run a pass on both; verify both commits are on the remote, each clone sees the other's change after its next pass, and a forced concurrent push produces one rejection that the retry resolves. Record commands and output.
- [x] 9.2 AC #3: in the same setup, a task of B depends on a task of A; move A's task to `Done` on A and run A's pass, then B's pass; verify B's task leaves `Queued` for the guards with no manual edit. Record the log lines of both passes.
- [x] 9.3 AC #9: install the daemon in two repositories on the same machine; verify two labels are loaded with their own `WorkingDirectory`, each `reconciler.log` shows passes of its own repository only, and two simultaneous passes do not share a lock, slot or log. Record `launchctl print` and log excerpts.
- [ ] 9.4 AC #4: after the merge, verify on GitHub that a board push runs the workflow and the holder commit it pushes starts no further run; that two quick board pushes never overlap (run timestamps); and that the holder text equals local `pnpm backlog:graph` output on the same commit. Record run URLs.

## 10. Catalog and documentation reviews

- [x] 10.1 AC #7: run `/processes:check` and `/business-rules:check` over the branch for `bc:harness`; record the outcome (`sin cambios | actualizados <ids>`) in T-415's criterion #7. Outcome 2026-11-26: `sin cambios` — `pnpm processes:validate` OK (9 files), no `blueprint/harness/`, no BC file in the diff; `pnpm br:check --branch task/T-415`: 79 files, 0 rules impacted.
- [x] 10.2 AC #8: review the technical documentation with `catalyst-docs-from-spec` (task and diff); record `sin cambios | actualizada <PR de docs>` in T-415's criterion #8. Outcome 2026-11-26: `actualizada https://github.com/aurorajs-ai/docs/pull/20` (new concept page `concepts/workflow/multi-developer-board.md`; harness reference gains the Task Gate and the corrected Worktree Gate).
- [x] 10.3 Developer onboarding guide in the docs repo (`/Users/carlos/Projects/aurora/docs`), written after 8.x and 9.x so it describes measured behavior: `src/content/docs/{es,en}/guides/workflow/onboard-developer.md`, one guide with two entry paths — A. new project (`catalyst new`, linking the getting-started tutorial; add yourself to the empty `team.yaml`; create the GitHub remote and first push, which enables the graph workflow) and B. existing repository (`git clone`; onboarding PR with your `team.yaml` entry and your `age` key in `.sops.yaml`, reviewed by the owner) — converging on one common environment section (Node 26, pnpm, `backlog.md@1.57.4`, `gh auth login`; `backend/.env` and `backend/.keys`, `pnpm dev`; `pnpm backlog:daemon install --assignee @id` and `status`; first task: assignee, `Queued` or Task Gate, worktree, PR). Link to existing tutorials instead of repeating them, and add a closing link to this guide from `tutorials/getting-started/install-aurora.md` (es and en). Open the docs PR together with 10.2's. Done in https://github.com/aurorajs-ai/docs/pull/20; path B follows the owner-confirmed key flow (own `age` identity, the team's OAuth pair from a teammate, `sops updatekeys` by a teammate, `catalyst env decrypt --env local` then `cp .env.local .env`).

## 11. Verification gates (fresh context, never the implementer)

- [x] 11.1 SPEC CONFORMITY: a read-only verifier walks every requirement and scenario of the four delta specs and classifies each as implemented, partial or missing, with file:line and the covering test; ticked boxes here are not evidence. Any partial or missing item returns to implementation before 11.2.
- [x] 11.2 `/security-review` over the diff: the graph workflow holds a write-scoped `GITHUB_TOKEN` and pushes to `main`, and `daemon.ts` writes into `~/Library/LaunchAgents`; fix confirmed findings before 11.3.
- [x] 11.3 `judgment-day` with two blind judges (orchestrator verifies every severe finding, fix, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; each judge checks test quality ("would this test fail if the logic broke?"); fix verified findings and verify `pnpm test:backlog`, `pnpm test:packager` and `pnpm cli:test` are green. Outcome 2026-11-26: round 1 verified A1, B1, B3 (fixed: f2e9c6f93, cf0b79125, 5cf11083f), B2 kept as D5 by the owner, A2 refuted, B4/B5 INFO; scoped re-judge APPROVED with no findings; `/code-review high` 10 findings, none actionable (decided in design or no incident); `pnpm test:backlog` 1682/0, `pnpm test:packager` 514/0, `pnpm cli:test` 5227 passing.
- [x] 11.4 Judgment-day finding B3: a candidate waiting on an unfinished dependency no longer starves the owned `Queued` tasks behind it; `runOnce` walks the candidates in selection order (`orderQueued`), skips a dependency wait, and still stops on any other wait (`entry.test.ts`).

## Workflow follow-up

- Tick T-415's acceptance criteria with their evidence before opening the PR to `main`.
- Archive the change with `/openspec-archive-change`; no business-rules promote is expected (none declared).
