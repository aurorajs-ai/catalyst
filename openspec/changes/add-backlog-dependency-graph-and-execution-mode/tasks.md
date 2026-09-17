## 1. Setup

- [x] 1.1 In the worktree run `bash scripts/worktree-link.sh` and `pnpm install`; verify `pnpm test:backlog` passes on the untouched tree (baseline)

## 2. Dependency view (`backlog-dependency-graph`)

- [x] 2.1 Write failing tests in `scripts/backlog/graph.test.ts` over literal boards: ready task, waiting task naming two open dependencies, `Done` dependency not listed, two-parent task listed once, waiting order after its dependencies, unknown id marked, cycle listed last, holder excluded, identical output for identical boards; verify they FAIL
- [x] 2.2 Implement the pure renderer in `scripts/backlog/graph.ts` (flat list, Kahn order, id tie-break) plus the constant holder header; verify 2.1 passes
- [x] 2.3 Parse `mode:` and the `board:graph` marker in `task-view.ts`/`types.ts`, test-first in `task-view.test.ts`; verify the new cases pass and the existing ones still do
- [x] 2.4 Add the CLI entry (print only; `--write` also refreshes the holder, resolving the board through the main checkout) and the `backlog:graph` script in `package.json`; verify `pnpm backlog:graph` prints the current board, edits nothing, and still reads the main checkout's board when run from this worktree
- [x] 2.5 Write a failing test in `task-view.test.ts` for a `Depends on` tree whose LAST direct branch carries a space-indented transitive child (and whose first carries a `│`-prefixed one): `dependsOn` holds the direct ids only; verify it FAILS
- [x] 2.6 Make `parseDependencies` count only unindented branches as direct, update the single-chain test to expect the one direct id, and state the rule in the JSDoc; verify 2.5 passes and `pnpm backlog:graph` shows each task waiting only for what it declares

## 3. Execution mode (`backlog-task-lifecycle`, `backlog-task-dispatcher`)

- [x] 3.1 Write failing tests in `guards.test.ts`: missing `mode` → guard 1 "sin triage" naming `mode`; `mode:supervised` → `Blocked` with the release comment; supervised + unfinished dependency → `Blocked`, not wait; `mode:headless` unaffected; verify they FAIL
- [x] 3.2 Extend `checkTriage` and add `checkSupervisedMode` after `checkComplexOnLocal` in `evaluateGuards`; verify 3.1 passes
- [x] 3.3 Write failing tests in `worker-edit.test.ts`: `--subtask` with no `mode:` or with two is refused before the CLI runs; verify they FAIL
- [x] 3.4 Require exactly one `mode:` in the `--subtask` label validation; verify 3.3 passes
- [x] 3.5 Write failing tests in `guards.test.ts`: a task declaring `scripts/backlog/` (a file, and the directory) blocks at guard 1e; a task declaring only `packages/cli/` does not; the list-pinning test expects the three paths and `HUMAN_REVIEW_PATHS` no longer holds `scripts/backlog/`; verify they FAIL
- [x] 3.6 Add `scripts/backlog/` to `SUPERVISED_ONLY_PATHS`, remove it from `HUMAN_REVIEW_PATHS`, and bring the doc comments of both lists (and any `close.ts` comment that names the soft list's contents) in line; verify 3.5 passes and `pnpm test:backlog` is green

## 4. Holder refresh in the maintenance pass

- [x] 4.1 Write failing tests in `maintenance.test.ts`: unchanged view → the write collaborator is NOT called; changed view → called once with the new text, before the commit step; incomplete board → not called; no holder / two holders → not called and reported; write throws → the pass still closes merged tasks, recomputes parents and commits; verify they FAIL
- [x] 4.2 Add the required `MaintenanceBacklog` description reader and writer and the refresh step between parent recomputation and the board commit; wire the real collaborator in `dispatch.ts`; verify 4.1 passes and `pnpm test:backlog` is green

## 5. Skill and documentation

- [x] 5.1 Edit `.claude/skills/catalyst-backlog/SKILL.md`: the `mode:` row and its guard in section 2.1; the dependency-detection step (listing command, three levels, direction rule for frozen tasks) in the creation flow; a section on the graph-holder task (generated, never edited or moved; an AI reads `pnpm backlog:graph`, not the task; the view shows declared links only); the supervised-mode floor (the refused paths force `mode:supervised` and the orchestrator says so with the path) and the list of signals it raises for the developer to decide; `mode:` in every example command. The skill stops enumerating refused paths: each list keeps its constant's name, kind, effect and reason, and the paths are read in `guards.ts`; verify each delta-spec requirement has its paragraph and that no refused path is written out in the skill
- [x] 5.2 Add `mode:` to the label list in `frontier-worker-addendum.md` and its `--subtask` example; verify the text matches what 3.4 enforces
- [x] 5.3 In `scripts/backlog/README.md`: document the renderer, the command and the maintenance step; bring the guard count and guards 0/1e up to date; and turn the list table's "Contents" column into a pointer to each constant, keeping kind, effect and reason; verify the README names the file and the step and writes out no path list that `guards.ts` owns
- [x] 5.4 Run `catalyst-update-skill-registry`; verify `.claude/skills/REGISTRY.md` and the CLAUDE.md footer index are current

## 6. Board migration and mirror

- [x] 6.1 From the MAIN checkout, with the owner deciding each value: add `mode:` to every `To Do`/`Blocked` task, and `board:graph` + `mode:supervised` to T-112; verify with `pnpm backlog:graph --write` that T-112 shows the flat list with the header
- [x] 6.2 Regenerate the packager mirror; verify `git status` shows the regenerated `packages/cli/src/templates/monorepo/scripts/backlog/` files and `pnpm test:packager` passes

## 7. Verification gates

- [x] 7.1 SPEC CONFORMITY — fresh context, read-only verifier (Read/Grep/Glob + scoped tests), not the implementer: walk every requirement and scenario of the three delta specs, classify each as implemented / partial / missing with file:line and the covering test; anything partial or missing returns to implementation before 7.2
- [x] 7.2 FINAL VERIFICATION — fresh context: `judgment-day` with two blind judges, the orchestrator verifies every severe finding against the code, fixes go through one scoped re-judge; add `/code-review high` (Framework mode). Judges must rule on test quality: would each new test fail if its logic were broken?
- [x] 7.3 Tick every acceptance criterion of T-113 with its evidence, append the «Registro de ejecución» block, and open the PR `task/T-113` → `main` (title and body in Spanish, no AI attribution)
