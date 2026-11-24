## 1. Catalog validator

- [x] 1.1 Write failing tests (`node --test` through `tsx`, run by a new `pnpm test:processes`) for the catalog schema: only the declared keys, `steps` non-empty with `screen` and optional `optional`, `status` in `planned | active | retired`; verify they fail
- [x] 1.2 Implement the schema check in `scripts/processes/validate.ts` (`pnpm processes:validate`) and verify the 1.1 tests pass
- [x] 1.3 Write failing tests for the references: duplicate id within a BC (same id in two BCs passes), screen absent from the BC navigation tree, rule id absent from `blueprint/business-rules-index.json`, `derogated` rule; verify they fail
- [x] 1.4 Implement the reference checks and verify the 1.3 tests pass and `pnpm processes:validate` passes on a repository with no `processes.yaml`
- [x] 1.5 Run `pnpm processes:validate` in CI where `br:validate` runs and verify the workflow file lists it

## 2. Manual: dossier and coverage

- [x] 2.1 Write failing tests in `scripts/manual/dossier.test.ts`: the dossier holds the BC processes with no release, and only the added, changed or retired ones within a release range; verify they fail
- [x] 2.2 Implement the processes in `scripts/manual/dossier.ts` and verify `pnpm test:manual` passes
- [x] 2.3 Write failing tests in `scripts/manual/compile.test.ts` for the `<!-- process: <id> -->` marker: missing marker of an `active` process per language, duplicate marker, marker of an unknown or non-`active` id, BC without manual folder reported not failed; verify they fail
- [x] 2.4 Implement the marker checks in `scripts/manual/compile.ts` and verify `pnpm test:manual` and `pnpm manual:compile` pass
- [x] 2.5 Update `.claude/skills/catalyst-user-manual/SKILL.md` («Processes across several screens», «Process coverage») and the `/manual:write` and `/manual:release` commands so coverage is the compile result over the catalog, and the marker is placed on the section that narrates a process; verify no text still derives the process list from PRDs

## 3. Skill, commands and orientation

- [x] 3.1 Create the `processes-guard` skill (format, what belongs in a process and what goes to the manual or to a rule, how to judge whether a diff changes a process, lifecycle `planned | active | retired`, one-way relation to rules) with `catalyst-skill-creator`; verify its frontmatter triggers name `processes.yaml`, `/processes:*` and «proceso»
- [x] 3.2 Create `/processes:check` (validate a branch, pull request or working tree against the catalog, as `/business-rules:check`) and `/processes:document <bc>` (draft the catalog and migrate `CONTEXT.md`, per design D7 and D9); verify each names the skill path
- [x] 3.3 Create `.claude/rules/route-processes.md` (`paths: blueprint/*/processes.yaml`) that routes to the skill; verify opening a `processes.yaml` in a fresh session injects it
- [x] 3.4 Create `docs/processes/README.md` (orientation and links to the skill, no copy of the format) and update the root `CLAUDE.md` «Bounded Context Documentation» section to name `CONTEXT.md` (developer context) and `processes.yaml` (processes); verify both link the skill
- [x] 3.5 Run `catalyst-update-skill-registry` and verify `REGISTRY.md` lists `processes-guard`

## 4. Backlog and OpenSpec wiring

- [x] 4.1 Write a failing test for the soft list: a diff touching `blueprint/<bc>/processes.yaml` is reported as soft by the scope verification; verify it fails
- [x] 4.2 Add `blueprint/*/processes.yaml` to `HUMAN_REVIEW_PATHS` in `scripts/backlog/guards.ts` and verify the 4.1 test and the existing guards tests pass
- [x] 4.3 Update `.claude/skills/catalyst-backlog/SKILL.md`: a task labelled `bc:<bc>` is created with the review criterion of the spec, one per `bc:` label, and a decomposed PRD adds its processes as `planned`; verify the worker system prompt and frontier addendum do not contradict it
- [x] 4.4 Add to `openspec/config.yaml` the proposal rule for `## Processes affected` (placed before `## Business rules affected`, `None` allowed); verify `openspec instructions proposal` returns it

## 5. Distribution to installed projects

- [x] 5.1 Mirror the skill, the commands, the path rule and the README into `packages/cli/src/templates/monorepo/`, beside the business-rules ones, and the validator and its scripts where the business-rules scripts ship; verify the template tests and `pnpm cli:test` pass

## 6. Pilots

- [x] 6.1 Run `/processes:document tools` after the `tools` manual is on `main`; verify `pnpm processes:validate` and `pnpm manual:compile` pass with the markers in both languages and `blueprint/tools/CONTEXT.md` has no «Key Business Rules» or «Main Flows»
- [x] 6.2 Run `/processes:document iam` the same way and verify the same three conditions for `iam`
- [x] 6.3 Update the proposal's `## Business rules affected` with the rules the pilot processes cite (`mantiene`) and any `CONTEXT.md` statement declared as a new rule (`Nuevas`); verify every rule id of the pilot catalogs is listed

## 7. Verification

- [x] 7.1 SPEC CONFORMITY, in fresh context by a read-only verifier: walk every requirement and scenario of the four delta specs and classify each as implemented, partial or missing with file:line and the covering test; any partial or missing item returns to implementation before 7.2
- [x] 7.2 `judgment-day` (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; fix verified findings and verify `pnpm test:processes`, `pnpm test:manual`, `pnpm processes:validate` and `pnpm manual:compile` pass
- [x] 7.3 After `/opsx:archive`, run `/business-rules:promote` if 6.3 declared any `Nuevas` rule; verify the new rules exist with state `proposed`
