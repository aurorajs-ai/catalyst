# Tasks

## 1. Process reader and validator (TDD)

- [x] 1.1 Write failing tests in `scripts/processes/validate.test.ts` for: a step with `action` and `optional` is valid; `screen` fails with the migration error of design D4; a non-kebab-case `action` fails for any status; an `active` step whose action is not in its bounded context ids fails naming process and action (also when the id is only declared by another bounded context, and when the bounded context has no `actions.yaml`); a `planned` and a `retired` step over an undeclared action pass. Verify `pnpm test:processes` fails on them
- [x] 1.2 Change `validate.ts`: `STEP_KEYS = ['action', 'optional']`, the D4 error for `screen`, the reference context `actionIdsByBc` read from `blueprint/<bc>/actions.yaml` (D2), and drop the `readNavigationTree` import. Verify `pnpm test:processes` passes
- [x] 1.3 Write a failing test for `parseProcesses` returning `{ action, optional? }` steps and skipping a step without a string `action`; then change `scripts/processes/catalog.ts` (`CatalogProcessStep.action`). Verify `pnpm test:processes` passes
- [x] 1.4 Move the `screen:` step fixtures of `scripts/manual/dossier.test.ts` and `scripts/manual/compile.test.ts` to `action:` and update the dossier assertions. Verify `pnpm test:manual` passes

## 2. Catalog of catalyst

- [x] 2.1 Add the nine `open` actions (design D5) with `es` and `en` labels to `blueprint/automation/actions.yaml`, `blueprint/business-partner-portal/actions.yaml`, `blueprint/sap-integration/actions.yaml` and `blueprint/tools/actions.yaml`. Verify `pnpm manual:compile` passes
- [x] 2.2 Migrate every step of the nine `blueprint/<bc>/processes.yaml` (thirteen processes) to `action: <id>` per design D5, keeping order, `optional`, `rules` and `status`. Verify `pnpm processes:validate` and `pnpm manual:compile` pass, and `grep -rn "screen:" blueprint/*/processes.yaml` finds nothing

## 3. Harness documentation

- [x] 3.1 Update `.claude/skills/catalyst-processes-guard/SKILL.md`: a step references an action id of the bounded context `actions.yaml`, the D3 status exception, and drafting a process that needs a missing action declares that action. Run the `catalyst-update-skill-registry` skill afterwards. Verify `grep -n "screen" .claude/skills/catalyst-processes-guard/SKILL.md` names no process step
- [x] 3.2 Update `.claude/commands/processes/check.md` and `.claude/commands/processes/document.md` and `docs/processes/README.md` to describe the step as `{ action, optional? }`. Verify a grep for `screen:` in those files finds no step example

## 4. CLI template

- [x] 4.1 Run `node scripts/packager/monorepo.mjs` and verify the diff under `packages/cli/src/templates/monorepo/` holds only the files of groups 1 and 3 (no blueprint file of catalyst). Verify `pnpm test:packager` passes
- [x] 4.2 Add a BREAKING entry under `[Unreleased]` in `packages/cli/CHANGELOG.md`: a process step declares `action: <id>` instead of `screen: <bc>.<module>`; to migrate, for each step take the action of `blueprint/<bc>/actions.yaml` on route `/<bc>/<module>`, declare an `open` action when none exists, then run `pnpm processes:validate`. Verify the entry exists

## 5. Verification

- [x] 5.1 Review processes and business rules of the change: `/processes:check` over the branch and `/business-rules:check` over the branch; record the result (sin cambios | actualizados <ids>) in T-491 criterion #7
- [x] 5.2 SPEC CONFORMITY: in fresh context, a read-only verifier walks every requirement and scenario of `specs/bc-process-catalog/spec.md` and classifies each as implemented, partial or missing with file:line and covering test; partial or missing items go back to implementation
- [x] 5.3 Final gate: `judgment-day` (two blind judges, verified findings, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; fix verified findings. Verify `pnpm test:processes`, `pnpm test:manual`, `pnpm test:packager`, `pnpm processes:validate` and `pnpm manual:compile` pass after the fixes

## Workflow follow-up

- After merge: review the technical documentation with `catalyst-docs-from-spec` (task and diff) and record the result in T-491 criterion #8.
- `/openspec-archive-change`, then `/business-rules:promote` reports «sin cambios» (no rule declared as new or derogated).
