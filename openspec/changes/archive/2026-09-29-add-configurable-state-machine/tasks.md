> TDD IS ACTIVE for every hand-written unit (red → green → refactor, `superpowers:test-driven-development`).
> Declared command: `pnpm --filter aurora-back test`. Scoped run: `npx vitest run <path>` from `backend/`
> (`pnpm --filter aurora-back test -- <path>` does NOT scope). Acceptance: `npx vitest run --config ./vitest.config.e2e.ts <path>` from `backend/`.
> No TDD on files carrying `@aurora-catalyst-generated`; generator-owned behavior is proven by the acceptance suite.

## 1. Workspace and generator

- [x] 1.1 In the T-133 worktree run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm --dir packages/cli install`; verify `backend/.env` and `backend/.keys` resolve and install exits 0
- [x] 1.2 Run `pnpm cli:build` so the global `catalyst` runs the current `packages/cli/src`; verify `packages/cli/dist` is newer than `src`

## 2. Tools YAML (catalyst-schema)

- [x] 2.1 Write `blueprint/tools/state-machine-machine.aurora.yaml` and `state-machine-category.aurora.yaml` per design D1 (module/field descriptions, mandatory fields, unique indexes, `excludedOperations`); verify with ajv against `aurora-json-schema/aurora-2.0.json`
- [x] 2.2 Write `blueprint/tools/state-machine-state.aurora.yaml` (`createOnly` `machineId`/`code`, `readOnly` `isMinimum`, `color-picker` widget, unique (`machineId`, `code`) via `indexFields`); verify ajv and every index name ≤ 63 chars
- [x] 2.3 Write `blueprint/tools/state-machine-transition.aurora.yaml` with the `roles` many-to-many to `iam/role` following the `permissions` canon of `blueprint/iam/role.aurora.yaml` (pivot `state-machine-transition-role`, composite PK, `avoidConstraint: true`), unique (`fromStateId`, `toStateId`, `isAutomatic`); verify ajv
- [x] 2.4 Write `blueprint/tools/state-machine-history.aurora.yaml` (nullable `fromStateId`/`accountId`, `accountId` without relationship, every write operation excluded); verify ajv

## 3. Tools generation

- [x] 3.1 Generate backend for the six modules in one pass (`catalyst generate back module --name=tools/<module>`); resolve the design Open Question on `excludedOperations: create` by listing the emitted `@app/.../application/create/` files — if the create service is missing, restore `create` and exclude only its `@api` resolver/controller via `excludedFiles`, then regenerate; verify the files exist
- [x] 3.2 Check `git status` for `backend/src/@app/tools/tools.seed.ts` and revert any hunk not caused by the new modules (duplicate permission names break boot); reconcile every `.origin` one file at a time with `catalyst origin diff`; verify `catalyst origin list` is empty
- [x] 3.3 Generate frontend for the five non-pivot modules; check navigation and icons providers for unrelated drift and revert it; verify `catalyst origin list` is empty
- [x] 3.4 Generate the drizzle migration with `pnpm --filter aurora-back db:generate`; verify it only creates the new `tools_state_machine_*` tables, indexes and FKs
- [x] 3.5 Verify the `crossBcRelations` entry for the pivot → `iamRole` was emitted in `backend/src/@config/drizzle/aurora-drizzle-schema.ts`; update `CROSS_BC_INVENTORY` in `aurora-drizzle-schema.spec.ts` and verify `npx vitest run src/@config/drizzle/aurora-drizzle-schema.spec.ts` passes

## 4. State and transition guards (hand-written in generated handlers)

- [x] 4.1 Add `tools.error.stateMachine*` keys (en + es) in `backend/src/i18n/{en,es}/tools.json` for every rejection in specs/state-machine; verify both files parse and hold the same keys
- [x] 4.2 RED: specs for the state create/update-by-id handlers — foreign category rejected, minimum-state category change rejected, name/color change on a minimum state accepted, `isInitial: true` clears the previous initial in one transaction, unflagging the current initial rejected; verify they fail
- [x] 4.3 GREEN: implement those guards in the state handlers (translated `BadRequestException`, transaction through `repositoryOptions.transaction`); verify 4.2 passes
- [x] 4.4 RED: specs for the state delete-by-id handler — minimum state rejected, initial state rejected, plain state deleted; verify they fail
- [x] 4.5 GREEN: implement the delete guards; verify 4.4 passes
- [x] 4.6 RED: specs for the transition create/update-by-id handlers — from/to state of another machine rejected; verify they fail
- [x] 4.7 GREEN: implement the machine-consistency guard; verify 4.6 passes

## 5. Ports and adapters (`@bridges/tools/state-machine`)

- [x] 5.1 Write `ports/` (registrar, transitioner, reader interfaces, `ToolsStateMachineDeclaration` and `ToolsStateMachineStateSnapshot` DTOs, three tokens, barrel) and the module barrel exporting ports only (HR-BARRELS-002); verify `tsc` compiles the folder
- [x] 5.2 RED: spec for the declaration validator (exactly one initial, unique codes, unknown category/state code) naming the offending entry; verify it fails
- [x] 5.3 GREEN: implement the validator as a pure function; verify 5.2 passes
- [x] 5.4 RED: spec for the registrar adapter — first call creates machine, categories, minimum states and initial configuration in one transaction; second call writes nothing and never updates an existing row; a new minimum state is created with `isInitial: false`; an invalid declaration writes nothing; verify it fails
- [x] 5.5 GREEN: implement the registrar adapter (writes through generated create services, `DRIZZLE_CONNECTION.transaction` for the seed-once part); verify 5.4 passes
- [x] 5.6 RED: spec for the transitioner adapter — `enter` returns the initial state and writes a history row with empty from; missing row rejected; manual without matching role rejected; manual with empty roles rejected; manual with matching role accepted and records the account; automatic ignores roles and records no account; every write carries the consumer's transaction; verify it fails
- [x] 5.7 GREEN: implement the transitioner adapter; verify 5.6 passes
- [x] 5.8 RED/GREEN: spec then implementation of the reader adapter (`findStateByCode` hit and miss); verify it passes
- [x] 5.9 Register and export the three adapters in `backend/src/@api/tools/tools.module.ts`, add `@bridges/providers/tools-state-machine-{registrar,transitioner,reader}.bridge.ts`, export them from the providers barrel, register and export the tokens in `bridges.module.ts`; verify the backend boots (`pnpm dev` or the acceptance bootstrap) with no DI error

## 6. Fixture consumer

- [x] 6.1 Write `blueprint/fixture/stateful-item.aurora.yaml` (`code`, `stateId` `readOnly` many-to-one to `tools/state-machine-state` field `state`, `additionalApis` mutation `fixture/stateful-item/transition`); verify ajv
- [x] 6.2 Generate backend and frontend for `fixture/stateful-item`; revert unrelated drift in `fixture.seed.ts`, navigation and icons; reconcile `.origin` files; verify the fixture → state `crossBcRelations` entry exists, update `CROSS_BC_INVENTORY`, and verify the drizzle-schema spec passes
- [x] 6.3 Generate the `fixture_stateful_item` migration with `db:generate`; verify it creates only that table
- [x] 6.4 RED: spec for the fixture registration provider — calls the registrar once at bootstrap with the declaration of design D8 (including `PENDING_APPROVAL` with no incoming transition); verify it fails
- [x] 6.5 GREEN: implement `backend/src/@app/fixture/shared/services/fixture-state-machine.registration.ts` (two-barrel `shared/` layout) and register it in `fixture.module.ts`; verify 6.4 passes
- [x] 6.6 RED: spec for the fixture create handler — opens a transaction, calls `enter`, persists the returned id as `stateId`; verify it fails
- [x] 6.7 GREEN: implement it in the generated create handler; verify 6.6 passes
- [x] 6.8 RED: spec for the fixture transition handler — passes the stored `stateId` as from, the current account, the transaction; writes the new `stateId` only after the port accepts; a port rejection leaves the item untouched; verify it fails
- [x] 6.9 GREEN: implement the scaffolded transition handler, resolver and controller (one handler for both transports, HR-FLOWS-001); verify 6.8 passes

## 7. Acceptance

- [x] 7.1 Write `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts` covering every scenario of specs/state-machine-consumer plus: idempotent re-registration, minimum-state delete rejected, `PENDING_APPROVAL` unreachable, history rows (entity, item, from, to, who, when, mode), category filter with matching count, generic update with `stateId` rejected; verify it passes with the e2e config
- [x] 7.2 Run `pnpm --filter aurora-back test`; verify the full unit suite passes

## 8. Documentation

- [x] 8.1 Update `blueprint/tools/CONTEXT.md`: purpose "cross-cutting platform capabilities", the six modules, a state-machine capability section, Dependencies (`iam` role via declarative pivot only); verify every module in `blueprint/tools/` appears in the table
- [x] 8.2 Update `blueprint/fixture/CONTEXT.md` with `stateful-item`, its `tools` dependency and its removal steps; verify the removal list names the new table and files
- [x] 8.3 Add a state-machine section to `backend/.claude/skills/catalyst-tools/SKILL.md` (and its trigger description): what belongs in the machine (states, transitions, roles, history) and what does not (retry counting, scheduling, notices, rule engine, concurrency on the consumer row), the consumer contract of design D7, and the fixture as live example; then run the `catalyst-update-skill-registry` skill; verify `REGISTRY.md` lists the updated description
- [ ] 8.4 Optional: add `@rule` JSDoc citations to the guards and adapters once `/business-rules:promote` assigns ids

## 9. Hygiene

- [x] 9.1 Run prettier on the diff (`pnpm --filter aurora-back format` scoped to changed files, frontend likewise), `pnpm back:lint` and `pnpm hr:lint-barrels`; verify all exit 0
- [x] 9.2 Run `tsc --noEmit` for the backend and `npx ng build` for the frontend; verify both succeed

## 10. Verification gates (fresh context, not the implementer)

- [x] 10.1 SPEC CONFORMITY: a read-only verifier walks every requirement and scenario of `specs/state-machine/spec.md` and `specs/state-machine-consumer/spec.md`, classifying each as implemented, partial or missing with file:line and covering test; any partial or missing item returns to implementation before 10.2
- [x] 10.2 `/security-review` over the change's diff (role authorization in the transition port, the new fixture endpoint, new tools endpoints and permissions); fix confirmed findings and verify the affected tests pass
- [x] 10.3 `judgment-day` with two blind judges, orchestrator-verified findings and one scoped re-judge; judges assess test quality ("would this test fail if the logic broke?"); fix verified findings and verify the suites pass

## 11. Close

- [x] 11.1 Tick every T-133 acceptance criterion with its evidence (test name or file:line) in `.backlog/tasks/t-133*.md`; verify all seven are checked
- [x] 11.2 Commit with conventional commits and open the PR from `task/T-133` to `main`; verify the PR URL
- [ ] 11.3 After `/opsx:archive`, run `/business-rules:promote` to crystallize the BR-TOOLS-STATE-MACHINE rules into `blueprint/tools/business-rules/state-machine.md`; verify `pnpm br:generate && pnpm br:validate` exit 0
