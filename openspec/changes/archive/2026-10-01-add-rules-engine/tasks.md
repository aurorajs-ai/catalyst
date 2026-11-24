> TDD IS ACTIVE for every hand-written unit (red → green → refactor, `superpowers:test-driven-development`).
> Declared command: `pnpm --filter aurora-back test`. Scoped run: `npx vitest run <path>` from `backend/`
> (`pnpm --filter aurora-back test -- <path>` does NOT scope). Acceptance: `npx vitest run --config ./vitest.config.e2e.ts <path>` from `backend/`.
> No TDD on files carrying `@aurora-catalyst-generated`; generator-owned behavior is proven by the acceptance suite.

## 1. Workspace and generator

- [x] 1.1 In the T-134 worktree run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm --dir packages/cli install`; verify `backend/.env` and `backend/.keys` resolve and both installs exit 0
- [x] 1.2 Run `pnpm cli:build` so the global `catalyst` runs the current `packages/cli/src`; verify `packages/cli/dist` is newer than `src`
- [x] 1.3 Record the green baseline: run `pnpm --filter aurora-back test` and write the pass count into the task notes

## 2. Automation YAML (catalyst-schema)

- [x] 2.1 Write `blueprint/automation/rules-engine-entity.aurora.yaml`, `rules-engine-field.aurora.yaml`, `rules-engine-operator.aurora.yaml` and `rules-engine-action-type.aurora.yaml` per design D3 (catalog shape of `state-machine-machine`: `create` excluded on `api`/`ui` only, delete files in `excludedFiles`, `createOnly` codes, `readOnly` `requiresValue`); verify with ajv against `aurora-json-schema/aurora-2.0.json`
- [x] 2.2 Write `rules-engine-rule.aurora.yaml` (`createOnly` `entityId`, `priority`, `isActive`, one-to-many `conditions` and `actions` with `grid-elements-manager`), `rules-engine-condition.aurora.yaml` and `rules-engine-action.aurora.yaml` (`embedSupport`, `detailMode: dialog`, `createOnly` `ruleId`, `parameters` jsonb with the opaque-config justification in its description, `sort`); verify ajv
- [x] 2.3 Write `rules-engine-mailbox.aurora.yaml` (unique `email`) and `rules-engine-destination-code.aurora.yaml` (unique `code`, `mailboxes` many-to-many with the pivot `rules-engine-destination-code-mailbox` declared inside, following the `permissions` canon of `blueprint/iam/role.aurora.yaml`); verify ajv
- [x] 2.4 Compute every generated index name of the nine YAMLs and add an explicit `indexName` to any one over 63 characters; verify the computed list in the task notes shows none over 63

## 3. Automation generation

- [x] 3.1 Generate backend for the nine modules in sequence (`catalyst generate back module --name=automation/<module>`; the destination-code run emits the pivot); verify the application create services of the four catalog modules exist and their `@api` create and delete files do not
- [x] 3.2 Check `git status` for `automation.seed.ts` and revert any hunk not caused by the new modules; verify the seed holds unique permission names only (the regen-review hook reports no duplicate) and the state-machine permissions are intact; reconcile every `.origin` one file at a time with `catalyst origin diff` and verify `catalyst origin list` is empty
- [x] 3.3 Generate the drizzle migration with `pnpm db:generate --name add-rules-engine-tables`; verify it only creates the ten `automation_rules_engine_*` tables, their indexes and FKs, and `pnpm db:check` is clean
- [x] 3.4 Verify no `crossBcRelations` entry was added for the rules-engine modules and `npx vitest run src/@config/drizzle/aurora-drizzle-schema.spec.ts` still passes with `CROSS_BC_INVENTORY` unchanged

## 4. Save-time guards (hand-written in generated handlers)

- [x] 4.1 Add `automation.error.rulesEngine*` keys (en + es) to `backend/src/i18n/{en,es}/automation.json` for every rejection in specs/rules-engine; verify both files parse and hold the same keys
- [x] 4.2 RED: specs for the condition create and update-by-id handlers — field of another entity rejected, missing value for a value operator rejected, value (including empty string handling) for a no-value operator rejected, valid condition delegated to the service; verify they fail
- [x] 4.3 GREEN: implement the condition guards (translated `BadRequestException`, `Obj.diffAtomic` delta kept); verify 4.2 passes
- [x] 4.4 RED: specs for the action create and update-by-id handlers — action type of another entity rejected, valid action delegated; verify they fail
- [x] 4.5 GREEN: implement the action guard; verify 4.4 passes
- [x] 4.6 RED: spec for the rule delete-by-id handler — deletes conditions and actions then the rule, all with the same transaction; verify it fails
- [x] 4.7 GREEN: implement the cascade in the rule delete-by-id handler; verify 4.6 passes

## 5. Ports (`@bridges/automation/rules-engine/ports`)

- [x] 5.1 Write the registrar and evaluator ports, the declaration, action-context, destination-snapshot and evaluation-result DTOs and the two tokens of design D4, the `ports/` barrel and the module barrel exporting ports only (HR-BARRELS-002); verify `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json` compiles

## 6. Engine core (`@app/automation/shared`)

- [x] 6.1 RED: spec for the four built-in operators (D6 semantics: `null`, `undefined`, `''`, `[]` do not exist; exact text equality for string, number and boolean; object or array never equal; `NOT_EQUALS` of a missing fact holds); verify it fails
- [x] 6.2 GREEN: implement the operators as pure functions in `shared/functions/` with the two-barrel layout; verify 6.1 passes
- [x] 6.3 RED: spec for the in-memory registry — stores entities and operators by code, rejects a second registration of the same `entityType` or operator code, returns `undefined` for an unknown code; verify it fails
- [x] 6.4 GREEN: implement the registry service in `shared/services/`; verify 6.3 passes
- [x] 6.5 RED: spec for the pure run function — priority ascending then `rowId`; actions by `sort` then `rowId`; rules processed one at a time (rule 2's conditions are evaluated after rule 1's actions); every condition evaluated and reported; a resolver called once per field while no rule acts; the almanac cleared after a rule that ran an action, both when it succeeded and when it failed, so a later rule re-resolves and matches on the changed value; a rule evaluated before an action that changes its fact is not re-evaluated; rule with no conditions matches; a failing action reported failed and the next ones run; results in run order; unregistered field, operator and action type reported with their error codes; a throwing resolver reported as `FACT_RESOLUTION_FAILED`; result shape of D4; verify it fails
- [x] 6.6 GREEN: implement the run function in `shared/functions/` with an injected savepoint runner; verify 6.5 passes
- [x] 6.7 RED: spec for the destination resolver — by code returns distinct mailboxes, unknown code returns `null`, by field uses the run's almanac value as code and a non-existing fact returns `null`; verify it fails
- [x] 6.8 GREEN: implement the destination resolver service; verify 6.7 passes
- [x] 6.9 RED: spec for the `MOVE_TO_STATE` service — resolves the state code through the reader, transitions automatically with no account from the run's current state inside the savepoint, then calls `writeStateId` with the same options; unknown code fails; transition rejection fails and `writeStateId` is not called; target equal to current succeeds with `isUnchanged` and calls nothing; a second move starts from the first one's target; verify it fails
- [x] 6.10 GREEN: implement the service injecting `AUTOMATION_STATE_MACHINE_READER` and `AUTOMATION_STATE_MACHINE_TRANSITIONER`; verify 6.9 passes

## 7. Adapters (`@bridges/automation/rules-engine/adapters`)

- [x] 7.1 RED: spec for the declaration validator — empty code, duplicate field code, duplicate action code and a consumer `MOVE_TO_STATE` each throw naming the entity and the entry; verify it fails
- [x] 7.2 GREEN: implement the validator as a pure function; verify 7.1 passes
- [x] 7.3 RED: spec for the registrar adapter — first `registerEntity` creates entity, fields and action types (plus `MOVE_TO_STATE` when `stateMachine` is declared) in one transaction; a second boot with existing rows writes nothing and never updates; a code dropped from the declaration is not deleted; an invalid declaration writes nothing; `registerOperator` ensures the operator row with `requiresValue` and fills the registry; verify it fails
- [x] 7.4 GREEN: implement the registrar adapter (generated create services, `DRIZZLE_CONNECTION.transaction`, no update or delete service injected); verify 7.3 passes
- [x] 7.5 RED: spec for the evaluator adapter — unregistered `entityType` throws; loads only active rules of the entity with their relations; uses the consumer's transaction when given and opens its own otherwise; runs every action in its own savepoint; passes the destination resolver and the almanac to the action context; verify it fails
- [x] 7.6 GREEN: implement the evaluator adapter on top of the run function; verify 7.5 passes
- [x] 7.7 RED/GREEN: spec then implementation of the built-in operator boot provider in `@app/automation/shared/services/`, registering `EXISTS`, `NOT_EXISTS`, `EQUALS` and `NOT_EQUALS` through `AUTOMATION_RULES_ENGINE_REGISTRAR` at bootstrap; verify it passes
- [x] 7.8 Wire: register the registry, resolver, `MOVE_TO_STATE` service and operator boot provider in `automation.module.ts`, register and export the two adapters there (zero-leak), add `@bridges/providers/automation-rules-engine-{registrar,evaluator}.bridge.ts` to the providers barrel, register the bridges and export the two tokens in `bridges.module.ts`; verify the backend boots with no DI error (the acceptance bootstrap or `pnpm dev`) and, if Nest rejects the token injection inside `AutomationModule`, apply the design Risks fallback and re-verify

## 8. Fixture consumer

- [x] 8.1 Add the nullable `channel` varchar(64) to `blueprint/fixture/stateful-item.aurora.yaml` with its description (design D13); verify ajv
- [x] 8.2 Regenerate `fixture/stateful-item` backend and frontend with `--force`; reconcile every `.origin` file by file, adopting only the `channel` hunks and keeping the create and transition handler customizations; revert unrelated drift in `fixture.seed.ts`, navigation and icons; verify `catalyst origin list` is empty and the state-machine unit specs still pass
- [x] 8.3 Generate the column migration with `pnpm db:generate --name add-fixture-stateful-item-channel`; verify it only adds `fixture_stateful_item.channel` and `pnpm db:check` is clean
- [x] 8.4 RED: spec for the fixture registration provider — registers `FixtureStatefulItem` at bootstrap with fields `CODE`, `CHANNEL` and `STATE` (`STATE` reads the persisted state code through the stateful-item find service with the given options, never the in-memory item), actions `RECORD_DESTINATIONS` and `FAIL`, and a state binding reading `stateId` and writing through the stateful-item update service with the given options; `RECORD_DESTINATIONS` returns the emails and throws when nothing resolves; `FAIL` throws; verify it fails
- [x] 8.5 GREEN: implement `backend/src/@app/fixture/shared/services/fixture-rules-engine.registration.ts` (two-barrel `shared/`) and register it in `fixture.module.ts`; verify 8.4 passes

## 9. Frontend

- [x] 9.1 Generate frontend for the nine non-pivot modules (`catalyst generate front module --name=automation/<module>`); verify the four catalog screens have no create entry point (`/new` route, "new" button, create mutation) and the rule detail embeds conditions and actions (or apply the design Open Question fallback); check `automation.navigation.ts` and `automation-icons.providers.ts` for unrelated drift and revert it; verify `catalyst origin list` is empty
- [x] 9.2 Add the missing relation-column i18n keys of the new modules and the `automation.error.rulesEngine*` keys to `frontend/public/i18n/automation/{en,es}.json`; verify every key the generated columns and the backend errors use exists in both files
- [x] 9.3 Run `npx ng build` in `frontend/`; verify it succeeds

## 10. Acceptance

- [x] 10.1 Write `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts` covering every scenario of specs/rules-engine-consumer plus: reboot idempotency and a client-edited label preserved, each operator, priority order and the `rowId` tie-break, a later rule matching on an earlier rule's `MOVE_TO_STATE` (`STATE EQUALS "READY"`), an earlier rule not re-evaluated after a later move, a later rule seeing the rolled-back state after a failed action, a no-condition rule, an inactive rule, a failing action between two succeeding ones with the failing action's write rolled back, an unregistered field and action type, re-evaluation, `MOVE_TO_STATE` accepted, rejected and unchanged, destination by code and by field, and the save-time guards through the API; ask the owner to run it with the e2e config (the shared database is blocked for sub-agents) and record the result in the task notes
- [x] 10.2 Run `pnpm --filter aurora-back test`; verify the full unit suite passes and the count is the 1.3 baseline plus the new specs

## 11. Packager and documentation

- [x] 11.1 In `scripts/packager/backend/application.mjs`, remove the `@bridges/automation/rules-engine/index.js` import, the two `automationRulesEngine*Bridge` providers and the two `AUTOMATION_RULES_ENGINE_*` exports from the mirrored `bridges.module.ts`, following the state-machine lines; verify `pnpm test:packager` passes
- [x] 11.2 Update `blueprint/automation/CONTEXT.md`: the ten modules in the table and a "Rules engine capability" section (ports, registration, evaluation semantics, failure isolation, consumer contract, `MOVE_TO_STATE`, destinations, live example); verify every module in `blueprint/automation/` appears in the table
- [x] 11.3 Update `blueprint/fixture/CONTEXT.md` with the rules-engine proof, the `channel` column, its `automation` dependency and its removal steps; verify the removal list names the registration provider and the acceptance suite
- [ ] 11.4 Optional: add `@rule` JSDoc citations to the run function, guards and `MOVE_TO_STATE` service once `/business-rules:promote` assigns ids

## 12. Hygiene

- [ ] 12.1 Run prettier on the diff (backend and frontend, scoped to changed files), `pnpm back:lint` and `pnpm hr:lint-barrels`; verify all exit 0
- [ ] 12.2 Run `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json`; verify it succeeds
- [x] 12.3 Regenerate the packager mirror LAST (`node scripts/packager/publish.mjs`, after any `br:generate`), then `pnpm test:packager`; verify the drift gate passes

## 13. Verification gates (fresh context, not the implementer)

- [x] 13.1 SPEC CONFORMITY: a read-only verifier walks every requirement and scenario of `specs/rules-engine/spec.md` and `specs/rules-engine-consumer/spec.md`, classifying each as implemented, partial or missing with file:line and the covering test; checked boxes do not count as evidence; any partial or missing item returns to implementation before 13.2
- [x] 13.2 `/security-review` over the change's diff (the new generated endpoints and permissions of ten modules, the `parameters` jsonb input, the guards, the evaluator running consumer code inside a transaction); fix confirmed findings and verify the affected tests pass
- [x] 13.3 `judgment-day` with two blind judges, orchestrator-verified findings and one scoped re-judge; judges assess test quality ("would this test fail if the logic broke?"); fix verified findings and verify the suites pass

## 14. Close

- [x] 14.1 Tick every T-134 acceptance criterion with its evidence (test name or file:line); verify all eight are checked
- [x] 14.2 Record in the task notes the deferred follow-up of design D15 (a dedicated `automation` skill, pending owner consent under the Architectural Artifact Gate)
- [x] 14.3 Commit with conventional commits and open the PR from `task/T-134` to `main`; verify the PR URL
- [ ] 14.4 After `/opsx:archive`, run `/business-rules:promote` to crystallize the BR-AUTOMATION-RULES-ENGINE rules into `blueprint/automation/business-rules/rules-engine.md`; verify `pnpm br:generate && pnpm br:validate` exit 0
