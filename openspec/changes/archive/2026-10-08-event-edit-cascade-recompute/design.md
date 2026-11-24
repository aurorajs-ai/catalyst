## Context

See `proposal.md` (Why) for the motivation and the measured `end_at` defect. The state that shapes
the approach:

- **Event edit today.** `ProductionPlanningUpdateProductionOrderPositionEventByIdHandler`
  (`application/update/…by-id.handler.ts`, `@aurora-catalyst-generated`) runs
  `@ApplySchema({ operation: 'update' })` → `findById` → `Obj.diffAtomic` → `updateById`. No cascade,
  no transaction. Clients can write `status`, `totalDuration`, `totalWeight`, `startAt`, `endAt` and
  `processId`.
- **The only accumulator writer** is `finish-production`: `durationSeconds = max(0, round((endAt -
  startAt) / 1000))` is added to `position.totalDuration` and `header.totalDuration`; the weight goes
  to `totalWeight` (initial weighing) or `totalProcessedWeight` (primary conditioning) on both levels,
  by the constants in `backend/src/@app/production-planning/shared/process.ts`. It is a non-atomic
  read-modify-write with no transaction (BR-PROD-HEADER-004, BR-PROD-POSITION-001). Units: grams and
  seconds.
- **The zone-less `endAt`.** `finish-production` sends `dayjs(endAt).tz(timezone).format('YYYY-MM-DD
  HH:mm:ss')` straight to the update service (bypassing `@ApplySchema`), Postgres reads it as UTC,
  and `end_at` lands shifted by the caller's offset; `total_duration` is correct. The framework
  `dateTime` contract (`packages/core-back/src/modules/type-handlers/handlers/datetime.type-handler.ts`)
  says instants travel as ISO with a zone designator and are stored in UTC; `X-Timezone`
  (`handlerMeta.timezone`) is for zone-less calendar references only.
- **Transactions.** Precedent: `@Inject(DRIZZLE_CONNECTION) db: DrizzleDatabaseLike`,
  `db.transaction(async tx => …)`, threaded through `handlerMeta.repositoryOptions.transaction = tx`
  (`backend/src/@app/fixture/stateful-item/application/create/fixture-create-stateful-item.handler.ts`,
  `backend/src/@app/fixture/custom-field-parent/application/update/fixture-update-custom-field-parent-by-id.handler.ts`).
  Repositories resolve `getConnection(options)` → `options.transaction ?? this.db`. **Unverified:**
  whether the generic repository's internal pre-read inside `updateById` honors the transaction.
- **Row lock precedent.** `IamDrizzleUserRepository.withLockedTwoFactorState` (`.for('update')`), a
  manually maintained repository method.
- **Atomic increments.** No domain precedent. The framework `updateAndIncrement`
  (`setDrizzleIncrementFunction`) emits `col + v` without `COALESCE` and is bulk-only; the
  accumulators are nullable, so `NULL + v` would stay `NULL`.
- **Create/delete.** Create can insert a `DONE` event with no accumulation (status writable today;
  `readOnly` closes it). Delete already rejects non-`IN_PROGRESS` events — unchanged.
- **Frontend.** The header and position forms already render their `readOnly` totals through the
  shared `production-planning-production-results` block (`shared/ui/production-results.component.ts`,
  `formatSecondsAsHms`, empty marker `—`, `md:col-span-4`). The header form edits kilograms with
  `auKilogramsInput` inside `<hlm-input-group>` + `<hlm-input-group-text>Kg</hlm-input-group-text>`.
  The campaign detail shows its status with `<au-status-badge>` in the toolbar row
  (`production-order-header-detail.component.ts`), colors from `PRODUCTION_EVENT_STATUS_COLORS`
  (`shared/status-colors.ts`).

## Goals / Non-Goals

**Goals:**

- Keep the invariant *lot and campaign accumulators = sum over their `DONE` events* true across
  event edits, enforced inside the edit's transaction.
- Make the server the only author of `status` and `totalDuration`.
- Persist instants as UTC from `finish-production` and repair the rows already shifted.

**Non-Goals:**

- Making `finish-production` transactional or atomic (its TODO stays; it already has a spec saying
  so). Only its `endAt` serialization changes.
- Moving an event to another lot: no cascade is designed for it, so the YAML declares
  `productionOrderPositionId` as `createOnly: true` and `@ApplySchema` rejects the move with a 400
  (precedent: `ruleId` in `blueprint/automation/rules-engine-action.aurora.yaml`).
- Negative-total guards, deleting `DONE` events, retiring `X-Timezone`, campaign/lot date edits.

## Decisions

### D1 — `status` and `totalDuration` become `readOnly: true` in the YAML

The YAML declares; the generator removes both fields from the create/update inputs, DTOs and the
form while keeping them in read surfaces (precedent: `blueprint/fixture/stateful-item.aurora.yaml`
`stateId`). Internal service writes keep working because the services are typed for persistence,
not for the client contract — verified by the type-check after the regen (task group 1).
Regeneration: `pnpm cli:build`, then `catalyst generate back module` and `catalyst generate front
module --name=production-planning/production-order-position-event --force`, reconciling every
`.origin` one file at a time (HR-CODEGEN-001) and reverting the three BC-scope files
(`<bc>.seed.ts`, navigation, icons) unless the diff belongs to this change.

*Alternative rejected:* stripping the fields in the handler — a safety net over a visible contract
problem; the declaration is the source of truth.

### D2 — The cascade lives in the generated `updateById` handler, inline and transactional

Inside `// #region customizations … // #endregion` of the generated handler (convention of
`fixture-create-stateful-item.handler.ts`; a reader marker, the regen still produces an `.origin`
to reconcile):

1. Open `db.transaction(tx)` and build `txHandlerMeta` with `repositoryOptions.transaction = tx`.
2. Read the stored event with `SELECT … FOR UPDATE` (new manually maintained event-repository
   method, mirroring `withLockedTwoFactorState`). Not found → 404 as today.
3. Merge the payload over the stored row and validate (400, before any write): non-null `endAt`
   with stored `IN_PROGRESS`; `endAt < startAt`; stored `DONE` left without `startAt`/`endAt`.
4. `Obj.diffAtomic(payload, stored)` (HR-PERSISTENCE-001). If stored status is `DONE`, add
   `totalDuration = round((endAt - startAt) / 1000)` computed from parsed instants.
5. `updateById` the event with `txHandlerMeta`.
6. If stored status is `DONE`: `deltaDuration = new - (old ?? 0)`; weight movement by bucket
   (`bucket(processId)`: initial weighing → `totalWeight`, primary conditioning →
   `totalProcessedWeight`, other → none; same bucket → `new - old`; different → `-old` on the old
   bucket, `+new` on the new one; null weight = 0). Apply each non-zero delta to the position and to
   the header through the atomic increments of D3, inside `tx`. The header id comes from the
   position read inside the transaction.
7. After the transaction resolves, emit `productionPlanning.productionOrderPosition.updated` with
   the position id (same topic and payload shape as `finish-production`); then return the event as
   today. `@EmitEvent('productionPlanning.productionOrderPositionEvent.updated')` stays.

The bucket mapping and the delta arithmetic are pure functions inside the handler file (one consumer;
no new shared module). They reuse the `shared/process.ts` constants.

*Why inline and not domain events:* `@EmitEvent` fires after `main()` returns, outside the
transaction; its payload is the new state only (the previous `processId`, weight and duration are
lost); and `EventEmitter2.emit` does not propagate listener errors to the caller. A listener-based
cascade could therefore commit the event and silently drop the accumulator update — exactly the
invariant this change protects.

*Alternative rejected:* a separate `additionalApis` "edit event" endpoint. It would leave the generic
`updateById` open, and any client using it would bypass the cascade.

### D3 — Atomic, null-safe increments as repository methods on position and header

Each of `ProductionPlanningDrizzleProductionOrderPositionRepository` and
`ProductionPlanningDrizzleProductionOrderHeaderRepository` gains one manually maintained method
(customization region) that runs
`UPDATE … SET col = COALESCE(col, 0) + :delta [, …] WHERE id = :id` for a partial map of
`{ totalDuration?, totalWeight?, totalProcessedWeight? }` deltas, through
`this.getConnection(options)` so it joins the caller's `tx`. Column names come from the module's
own Drizzle table object; values are bound parameters (Drizzle `sql` template). Zero or absent
deltas are dropped; an empty map issues no statement.

The handler injects both repositories directly (deep leaf imports with the cycle comment already used
by `finish-production`). *Alternative considered:* a thin hand-written service per aggregate around
the method — one more hop that carries no logic; the CLI generates no increment service to extend.

*Alternative rejected:* the framework `updateAndIncrement` — bulk-only and without `COALESCE`, so a
null accumulator would stay null. Changing it is a `core-back` change (supervised-only), out of scope.

### D4 — `finish-production` persists `endAt` as `new Date().toISOString()`

Keep capturing one `endAt` instant for both the persisted value and `durationSeconds`; drop the
`dayjs.tz` formatting and the obsolete "timezone gotcha" JSDoc. The handler spec that locks the
zone-less format changes to assert the `Z` form, and the archived requirement is MODIFIED in this
change's delta. Instant semantics now match the framework `dateTime` contract.

### D5 — Data repair as a Drizzle custom migration applied at boot

`backend/src/database/migrations/drizzle/20261008065726_repair-production-event-end-at-offset/`
(`pnpm db:generate --name repair-production-event-end-at-offset --custom`):

```sql
UPDATE "production_planning_production_order_position_event"
SET "end_at" = "start_at" + make_interval(secs => "total_duration")
WHERE "status" = 'DONE'
  AND "start_at" IS NOT NULL
  AND "end_at" IS NOT NULL
  AND "total_duration" IS NOT NULL
  AND (
    abs(extract(epoch FROM ("end_at" - "start_at")) - "total_duration" - 3600) <= 1
    OR abs(extract(epoch FROM ("end_at" - "start_at")) - "total_duration" - 7200) <= 1
  );
```

Independent of DST (it relies on the stored duration only). Rows without exactly that defect are
untouched, and a repaired row no longer matches, so the statement is idempotent.

It runs at boot (migrate-on-boot) because the code depends on it from the first start: the event
edit (D2) recomputes `totalDuration` from the dates, so an unrepaired row would add its offset to
the lot and campaign accumulators on its first edit, silently.

*Alternative rejected:* a `tools` migration (`backend/src/database/migrations/<NNN>_*.sql`). It
registers inactive and runs only when an operator activates it and calls `run-scripts`; a missed
step leaves the corruption path above open. Same precedent as `backfill-business-partner-tin-keys`.

### D6 — Frontend event edit screen

- **Status:** `<au-status-badge>` in the detail component's toolbar row, same classes and colors as
  the campaign (`flex flex-wrap items-center gap-2`, `PRODUCTION_EVENT_STATUS_COLORS`).
- **Duration:** a read-only block in the form's customization region, rendered like
  `production-results` (`formatSecondsAsHms`, `—` when null). For a `DONE` event a `computed` derives
  the preview from the form's `startAt`/`endAt` signals; it is display only and never enters the save
  payload (the field no longer exists in the form model after D1).
- **`endAt`:** disabled/read-only and empty when the loaded event is `IN_PROGRESS`; `startAt` and
  `endAt` required when it is `DONE`.
- **Weight:** `auKilogramsInput` + `<hlm-input-group-addon align="inline-end">` with
  `<hlm-input-group-text>Kg</hlm-input-group-text>`, as `totalEstimatedWeight` in the header form.
  Width declared in the YAML (`widget.span: 4`). **Measured gotcha:**
  the generator's `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts`) stretches
  the last field of an incomplete final row even when `widget.span` is declared, and `totalWeight` is
  the last form field today. If the regenerated form still shows `md:col-span-12`, move `totalWeight`
  before `observations` in the YAML (property order does not change the persisted column set) and
  regenerate — never hand-patch the class.
- Spartan Helm primitives only; i18n keys in `frontend/public/i18n/production-planning/{en,es}.json`.

### D7 — Business rules

Four new rules declared in the proposal and promoted after archive. BR-PROD-HEADER-004 and
BR-PROD-POSITION-001 keep governing finish-time accumulation unchanged (`extiende`, not `deroga`):
the edit rules are siblings that share their bucket mapping. Code cites the new identifiers with
`@rule` only after promotion assigns them.

### D8 — Test strategy

Runner: `pnpm --filter aurora-back test src/@app/production-planning/` (Vitest) and
`pnpm --filter aurora-front test --include='src/app/domains/admin/apps/production-planning/**/*.spec.ts' --watch=false`.

- **Handler unit tests first (red → green):** `TestingModule` with the repositories, services, the
  `DRIZZLE_CONNECTION` (a fake whose `transaction` invokes the callback with a `tx` sentinel) and
  `EventEmitter2` mocked. They assert the exact increment maps passed to the position and header
  repositories and that every write receives the `tx` — so each test FAILS if the delta, the bucket
  mapping or the transaction threading breaks. Cases: same-bucket delta, bucket change, other process,
  leaving a bucket, null weights/accumulators, duration recompute, client `totalDuration` rejected by the read-only contract (400 before `main()`),
  zero delta skipped, `IN_PROGRESS` no-op, the three 400s with no write, emit after commit and no
  emit on failure.
- **Repository increments:** an acceptance test under `backend/test/acceptance/production-planning/`
  against the real database proves `COALESCE` on a null accumulator, joining the `tx` (rollback leaves
  nothing) and the lock read. A unit test with a mocked `db` would only assert the mock. Shared-DB
  e2e runs are launched by the main session (`npx vitest run` from `backend/`), never by a
  sub-agent.
- **finish-production:** its existing spec changes first to expect the `Z` form, then the handler.
- **Frontend:** component specs for the badge, the `HH:MM:SS` preview, the `endAt` rule and the `Kg`
  input, written before the customizations.
- **Generated files** (regen output) are not TDD'd.

## Risks / Trade-offs

- [Repository pre-read inside `updateById` may ignore the transaction] → Verified first (task 3.1);
  if it reads outside `tx`, it only re-reads the row we already locked, so correctness holds, but the
  finding is recorded and, if it deadlocks against our own lock, the event update goes through the
  locked connection explicitly.
- [Production row count of the repair is unknown from here] → Run the `SELECT count(*)` of the same
  predicate before activating the migration; reports using `end_at` change after it runs.
- [`finish-production` stays non-atomic] → Concurrent finish + edit on the same lot can still lose a
  finish-side read-modify-write; already documented by its TODO and BR-PROD-HEADER-004. Edit-side
  increments are atomic, so an edit never overwrites a finish.
- [Editing an event whose position lacks its header] → The header increment is skipped only when the
  position has no header id; the YAML makes that relation non-null, so no extra guard is added.
- [`widget.span` stretched by auto-expand] → Covered in D6 by YAML reordering.

## Migration Plan

1. Optionally, measure the affected rows with the repair predicate in production.
2. Merge the code (YAML + regen, handler, repositories, finish fix, frontend, repair migration).
3. Deploy. The repair runs at boot (migrate-on-boot) before the new code serves requests, and new
   finishes persist UTC `end_at` from then on.
4. Rollback: the code reverts normally; the data repair is irreversible by design (Drizzle migrations have
   no down step), and re-running it is harmless because repaired rows no longer match the predicate.
