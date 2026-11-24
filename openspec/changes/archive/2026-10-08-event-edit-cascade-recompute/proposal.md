## Why

Editing a finished production event (`production-order-position-event`) does not propagate its
duration or weight to the lot (`production-order-position`) or the campaign
(`production-order-header`), whose accumulators feed the production reports — so every correction
silently desynchronizes them. On top of that, the edit screen lets the user type `status` and
`totalDuration`, and `finish-production` persists `endAt` without a zone designator: on the dev
database 6/6 `DONE` events have `end_at - start_at - total_duration` equal to 7200 s (4 rows) or
7199 s (2 rows), the user's UTC offset. Backlog task **T-245** (follow-up of **T-244**, which added
the finish action to the campaign edit screen).

## What Changes

- **YAML** `blueprint/production-planning/production-order-position-event.aurora.yaml`: `status` and
  `totalDuration` become `readOnly: true` — removed from the create/update inputs, DTOs and the
  generated form; internal writes through the services keep working. The module is regenerated with
  the catalyst CLI and the `.origin` files are reconciled.
- **Event `updateById`** (customization region of the generated handler): one database transaction
  that locks the stored event row, validates the edit, recomputes `totalDuration` server-side for a
  `DONE` event from `startAt`/`endAt`, and applies the duration delta and the weight delta (by
  process bucket, moving weight between buckets when the process changes) to the lot and the
  campaign through atomic `COALESCE(col, 0) + delta` increments. `IN_PROGRESS` events never touch
  accumulators. After commit it emits `productionPlanning.productionOrderPosition.updated` so the
  operator dashboard refreshes.
- **New validations (400)** on event edit: a non-null `endAt` on an `IN_PROGRESS` event; `endAt`
  earlier than `startAt`; a `DONE` event left without `startAt` or `endAt`.
- **New repository methods** on the position and header Drizzle repositories: atomic, null-safe
  increment by id that joins the caller's transaction.
- **`finish-production`**: persists `endAt` as an ISO instant with `Z` (UTC), per the Catalyst
  `dateTime` contract, instead of a zone-less string in the caller's timezone. The duration formula
  is unchanged. **BREAKING** for the archived spec that locked the zone-less format.
- **Data repair**: one-shot Drizzle custom migration, applied at boot, that shifts `end_at` of
  the `DONE` events carrying exactly the measured defect (offset of 3600 s or 7200 s, ±1 s).
- **Frontend event edit screen**: status shown as a read-only badge in the header row (like the
  campaign), `totalDuration` read-only as `HH:MM:SS` with a live client-side preview from the dates,
  `endAt` read-only and empty for `IN_PROGRESS` events, `totalWeight` in kilograms with a `Kg`
  suffix and its width declared in the YAML. Spartan Helm primitives only.
- **Out of scope**: deleting `DONE` events; retiring `X-Timezone`; guards against negative totals;
  campaign/lot date edits (they never affect durations). Moving an event to another lot is
  rejected instead: `productionOrderPositionId` becomes `createOnly`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `production-planning-production-flows`: the `finish-production` requirement changes the
  persisted `endAt` format (UTC ISO instead of zone-less); new requirements for the event edit
  cascade (duration recompute + duration/weight deltas), its validations, and the `end_at` data
  repair.
- `production-planning-modules`: new requirements for the read-only `status`/`totalDuration`
  declaration and for the event edit screen (status badge, `HH:MM:SS` preview, `endAt` rule, `Kg`
  input).
- `production-planning-realtime-dashboard`: new requirement — an event edit that changes
  accumulators emits the position refresh after its transaction commits.

## Business rules affected

### Existentes

- extiende BR-PROD-HEADER-004 — sigue rigiendo la acumulación de duración al finalizar; la nueva regla de edición la complementa con el recálculo y el delta al editar.
- extiende BR-PROD-POSITION-001 — sigue rigiendo la acumulación de peso por proceso al finalizar; la nueva regla de edición la complementa con el delta por cubo al editar.
- mantiene BR-PROD-HEADER-003 — la edición no cambia estados de lote ni campaña.
- mantiene BR-PROD-EVENT-001 — la validación de incidencia de `finish-production` no cambia.

### Nuevas

- en `production-planning/production-order-header` — Recálculo de la duración y cascada por delta a lote y campaña al editar un evento DONE, atómica y en una transacción
- en `production-planning/production-order-position` — Cascada por delta del peso por cubo de proceso al editar un evento DONE, incluido el traslado entre cubos al cambiar de proceso
- en `production-planning/production-order-position-event` — Validaciones de la edición de evento (endAt solo en DONE, endAt no anterior a startAt) y status/totalDuration de solo lectura
- en `production-planning/production-order-position-event` — Los instantes se persisten como ISO UTC (endAt de finish-production)

## Harness rules applicable

- HR-CODEGEN-001 COMPLY — the generated handler and repositories are edited in place inside `// #region customizations`, and the regen's `.origin` files are reconciled hunk by hunk.
- HR-PERSISTENCE-001 COMPLY — the event update delta keeps `Obj.diffAtomic`; the accumulators are written by dedicated atomic increments, not by a diff.
- HR-BARRELS-004 COMPLY — imports follow the existing module convention; the deep leaf imports already used by `finish-production` to break the header↔position↔event require cycle are reused with the same justification comment (informational rule).
- HR-ACL-001 COMPLY — no `as unknown as` cast; the repository methods are typed against the module's own Drizzle tables.
- HR-BRIDGES-002 COMPLY — the cascade stays inside the `production-planning` bounded context; no cross-BC dependency is added.

## Impact

- **Backend**: `backend/src/@app/production-planning/production-order-position-event/` (update
  handler, event repository row-lock read, finish-production handler and spec, regenerated inputs,
  DTOs and field-schema), `production-order-position/infrastructure/` and
  `production-order-header/infrastructure/` (increment methods),
  `backend/src/@api/production-planning/production-order-position-event/` (regenerated DTOs),
  `backend/src/database/migrations/` (data repair).
- **API**: `status` and `totalDuration` disappear from the event create/update inputs (GraphQL and
  REST); event edit may now answer 400 for the new validations.
- **Frontend**: `frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/`
  (detail + form), `frontend/public/i18n/production-planning/{en,es}.json`.
- **Data**: applying the repair migration rewrites `end_at` of the affected rows in production;
  reports that read `end_at` change after it runs. The production row count cannot be measured from
  here.
- **Business rules catalog**: four new rules promoted after archive via `/business-rules:promote`.
