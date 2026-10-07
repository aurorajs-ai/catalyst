## 1. YAML, regeneration and `.origin` reconciliation

- [x] 1.1 In `cliter/production-planning/production-order-position-event.aurora.yaml` declare `readOnly: true` on `status` and `totalDuration`, and `widget.span: 4` on `totalWeight` (D1, D6); verify the YAML validates against the Aurora schema.
- [x] 1.2 Run `pnpm cli:build`, then `catalyst generate back module --name=production-planning/production-order-position-event --force` and the same for `front`; verify the generator finishes and list the pending files with `catalyst origin list --json`.
- [x] 1.3 Reconcile every `.origin` ONE file at a time with `catalyst origin diff <path>` (relevance first, then authorship, per `.claude/skills/catalyst-cli/references/origin-conciliation.md`), preserving every existing customization of the module (including `finish-production`, create and delete); revert `production-planning.seed.ts`, the navigation and the icons providers unless their diff belongs to this change; verify `catalyst origin list` is empty and `git status` shows no BC-scope drift.
- [x] 1.4 Verify the contract: `status` and `totalDuration` are absent from `ProductionPlanningCreateProductionOrderPositionEventInput`, `ProductionPlanningUpdateProductionOrderPositionEventByIdInput` and both DTOs, and present in the output type; `pnpm --filter aurora-back exec tsc --noEmit` passes (internal writes in `finish-production` and create still type-check).
- [x] 1.5 Check the emitted class of the `totalWeight` field in `production-order-position-event-form.component.ts`; if auto-expand left it at `md:col-span-12`, move `totalWeight` before `observations` in the YAML and regenerate (back + front, reconciling again) until it emits `md:col-span-4`.

## 2. Atomic increment methods (position and header repositories)

- [ ] 2.1 Write the FAILING acceptance test `backend/test/acceptance/production-planning/production-order-accumulator-increment.e2e-spec.ts`: a null accumulator plus a delta yields the delta (`COALESCE`), several columns move in one call, a zero/empty map issues no write, and a write inside a transaction that rolls back leaves the row unchanged — for position and header. Hand the run to the main session (shared DB: `npx vitest run` from `backend/`, never a sub-agent) and verify it fails for the missing method.
- [ ] 2.2 Implement the increment method in `production-planning-drizzle-production-order-position.repository.ts` and `production-planning-drizzle-production-order-header.repository.ts` inside a customization region (D3: `SET col = COALESCE(col, 0) + :delta` by id via `this.getConnection(options)`, bound parameters, columns from the module's own table); verify the acceptance test of 2.1 passes (main session).
- [ ] 2.3 Add the event repository's manually maintained locked read (`SELECT … FOR UPDATE` by id through `getConnection(options)`, mirroring `IamDrizzleUserRepository.withLockedTwoFactorState`); cover it in the same acceptance suite (the read joins the caller's `tx`); verify it passes.

## 3. Event `updateById` cascade (TDD)

- [ ] 3.1 Verify whether the generic repository's internal pre-read inside `updateById` honors `repositoryOptions.transaction` (read `DrizzleCatalystRepository` in `packages/core-back`); record the finding in the handler's comment and, if it reads outside the transaction, confirm with an acceptance test that the update does not block on our own row lock.
- [ ] 3.2 Write the FAILING unit spec `production-planning-update-production-order-position-event-by-id.handler.spec.ts` (TestingModule; fake `DRIZZLE_CONNECTION.transaction` passing a `tx` sentinel; repositories, services and `EventEmitter2` mocked) asserting the exact increment maps and that every write receives `tx`: same-bucket weight delta; process change initial→primary moves the weight between buckets; other process contributes nothing; leaving a bucket subtracts; null weight and null previous duration count as 0; duration recomputed from `startAt`/`endAt` with deltas on position and header; a client-sent `totalDuration` is ignored; zero deltas issue no increment; `IN_PROGRESS` edit touches no accumulator; 400 with no write for `endAt` on `IN_PROGRESS`, `endAt < startAt` (one date submitted, the other stored) and a `DONE` event left without a date; `productionPlanning.productionOrderPosition.updated` emitted once after commit and not emitted on rejection or rollback. Verify with `pnpm --filter aurora-back test src/@app/production-planning/production-order-position-event/` that the new cases fail.
- [ ] 3.3 Implement the cascade inside `// #region customizations` of `production-planning-update-production-order-position-event-by-id.handler.ts` (D2: transaction, locked read, resulting-state validation, `Obj.diffAtomic`, server-side `totalDuration`, bucket/delta functions on the `shared/process.ts` constants, increments through the repositories inside `tx`, emit after commit); verify the spec of 3.2 passes with the scoped command.
- [ ] 3.4 Refactor with the suite green (pure delta/bucket helpers, comments that state the WHY only); verify `pnpm --filter aurora-back test src/@app/production-planning/` passes.
- [ ] 3.5 Write and run (main session) an acceptance test over GraphQL `updateById` that edits a `DONE` event's `endAt` and process and checks the position and header totals in the database, plus a 400 case that leaves them unchanged; verify it passes.

## 4. `finish-production` persists `endAt` as a UTC instant

- [ ] 4.1 Change the existing `production-planning-finish-production-production-order-position-event.handler.spec.ts` to expect `endAt` as an ISO string ending in `Z` whatever `handlerMeta.timezone` says, and that `totalDuration` equals `round((endAt - startAt) / 1000)`; verify it FAILS against the current handler.
- [ ] 4.2 Replace the `dayjs.tz` formatting with `endAt.toISOString()`, drop the unused dayjs plugins and the obsolete timezone-gotcha JSDoc; verify the spec of 4.1 and the module suite pass.

## 5. Data repair migration

- [ ] 5.1 Create `backend/src/database/migrations/0006_repair_production_event_end_at_offset.sql` with the parenthesized `@up` predicate and the no-op `@down` of design D5; verify the backend boots and `ToolsLoadMigrationsService` registers `repair_production_event_end_at_offset` (inactive).
- [ ] 5.2 On the dev database, run `pnpm db:query` with the `SELECT count(*)` of the same predicate (expect the 6 measured rows), apply the migration (activate + `POST /tools/migration/run-scripts`), and verify that `extract(epoch from end_at - start_at) - total_duration` is within one second of 0 for every `DONE` row and that a second run matches no row.

## 6. Frontend event edit screen

- [ ] 6.1 Write FAILING specs for the detail and form components: the status badge in the header row with the `PRODUCTION_EVENT_STATUS_COLORS` color and no status input; the duration shown as `HH:MM:SS` (`—` when null) and its live preview when `endAt` changes on a `DONE` event, absent from the save payload; `endAt` read-only and empty for `IN_PROGRESS`, `startAt`/`endAt` required for `DONE`; `totalWeight` typed `1,5` saves 1500 with the `Kg` suffix. Verify with `pnpm --filter aurora-front test --include='src/app/domains/admin/apps/production-planning/production-order-position-event/**/*.spec.ts' --watch=false` that they fail.
- [ ] 6.2 Implement the badge in `production-order-position-event-detail.component.ts` (toolbar row, same classes as the campaign detail) inside a customization region; verify its spec passes.
- [ ] 6.3 Implement the duration block (`formatSecondsAsHms`, preview `computed` from the date signals), the `endAt` rule and the `Kg` input group (`auKilogramsInput`, `hlm-input-group-addon` + `hlm-input-group-text`) in `production-order-position-event-form.component.ts` inside customization regions, Spartan Helm primitives only; verify the specs of 6.1 pass.
- [ ] 6.4 Add the new i18n keys (duration label, any hint) to `frontend/public/i18n/production-planning/en.json` and `es.json`; verify both files carry the same key set and the screen renders without missing-key warnings.
- [ ] 6.5 Open the edit screen of a `DONE` and of an `IN_PROGRESS` event in the running app (`pnpm dev`) and verify the badge, the preview, the `endAt` rule and the weight width against the campaign screen.

## 7. Verification gates

- [ ] 7.1 Run `pnpm --filter aurora-back test src/@app/production-planning/`, the frontend scoped suite, Prettier on the diff and `pnpm hr:lint-barrels`; verify all pass.
- [ ] 7.2 SPEC CONFORMITY — in FRESH context, not by the implementer, a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped tests) walks every requirement and scenario of the three delta specs in `specs/` and classifies each as implemented, partial or missing with evidence (file:line and the covering test); checked boxes here do not count as evidence. Any partial or missing item goes back to implementation before 7.3.
- [ ] 7.3 Security review — in FRESH context, not by the implementer, run `/security-review` over the diff, scoped to the raw SQL it introduces (the `sql` increment fragments, the `FOR UPDATE` read, the data migration); fix confirmed findings before 7.4.
- [ ] 7.4 FINAL verification — in FRESH context, not by the implementer, run `judgment-day` with two blind judges (Complex change touching a data boundary): orchestrator verifies every severe finding against the code → fix → one scoped re-judge; judges must also check that each new test would FAIL if the logic it covers broke. Add `/code-review high` only if the diff ends up touching `packages/`. Verify the verdict is clean.
- [ ] 7.5 Tick every acceptance criterion of Backlog task T-245 with its evidence before opening the PR.

## 8. Archive, business rules and push

- [ ] 8.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the four new rules of the proposal (fill their bodies, set them `active`), then optionally add `@rule` citations with the assigned identifiers to the update handler and `finish-production`; verify `pnpm br:generate && pnpm br:validate` pass.
- [ ] 8.2 Before EVERY push (and after 8.1), regenerate the packager mirror with `node scripts/packager/publish.mjs`, commit any drift under `packages/cli/src/templates/{backend,frontend,monorepo}`, and verify `pnpm test:packager` passes.
