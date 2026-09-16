## Why

The Aurora YAML type `date` is emitted as a Postgres `timestamptz` column — the same column
`dateTime` produces. Two declared types collapse into one physical type, so the distinction the
schema declares is not preserved by the database.

Production failure: the biller calendar arithmetic receives `'2026-06-10 15:20:41+00'` in
`biller/device.deregisteredAt` and rejects it
(`backend/src/@app/biller/billing-run/shared/functions/biller-calendar-arithmetic.function.ts:41`
requires `^\d{4}-\d{2}-\d{2}$`), leaving a billing run stopped at the Customer stage after 5
attempts.

The rest of the project already treats `date` as a calendar day, and the column is the only
dissenter: `DateTypeHandler` accepts only a bare `YYYY-MM-DD` on write; the CLI mocker emits bare
`YYYY-MM-DD`; `relation-search-eligibility.ts` already names the SQL noun `date`;
`property-filters.ts` already routes `date` to a date-only picker; and the deployed frontend
normaliser `toWireDate` names the real `DATE` column as the pending deeper fix.

This closes Backlog task T-103.

## What Changes

- The Drizzle column mapper for `date` emits `date('<col>', { mode: 'string' })` instead of
  `timestamp('<col>', { mode: 'string', withTimezone: true })`. **BREAKING** at the storage level:
  every existing `date` column loses its time-of-day component.
- `dateTime` is untouched. It keeps emitting `timestamp(..., { withTimezone: true })`, so the two
  YAML types stop collapsing into one physical type.
- The custom-field-value satellite template swaps its hard-coded `timestamp` pg-core import for
  `date`, because `valueDate` is declared `type: 'date'` and that template's import list is not
  derived from the rendered column expressions (unlike the per-module schema template, which derives
  it automatically).
- The two CLI tests that assert the old mapping assert the new one.
- `DateTypeHandler` (`packages/core-back`) validates that a write is a real calendar day — month
  01–12, day within the month, Gregorian leap years, year from 0001 — without going through `Date`,
  and declares no `sanitize()`, so a valid day is persisted exactly as written and a non-existent
  day such as `2026-02-30` is rejected instead of rolled over to another day.
- The 11 affected backend modules are regenerated so their 26 columns declare the `date` type.
- One migration converts the 26 live columns, with its cast hand-rewritten from drizzle-kit's
  session-timezone `USING "<col>"::date` to the UTC-pinned
  `USING ("<col>" AT TIME ZONE 'UTC')::date`.
- The documentation points that assert the old storage state are rewritten to describe the new one:
  the mapper comment in `config.ts`, the frontend normalisers `to-wire-date.ts` and
  `format-iso-date.ts` (both the live copies and their scaffold-template twins), the `.eta` form
  templates that describe the defect as live, and the `catalyst-schema` skill, which must state how
  `date` and `dateTime` now differ.

Out of scope, deliberately: no `*.aurora.yaml` file changes (all 26 properties are calendar dates
and stay `type: date`); the frontend normalisers `toWireDate` / `formatIsoDate` stay in place as
defence against third-party data, and their removal is a separate task in milestone m-10.

### Acceptance criteria (T-103)

1. The `date` mapping in `config.ts` emits `date(col, { mode: 'string' })` and no longer a
   timezone-bearing timestamp.
2. The two CLI tests that asserted the old mapping assert the new one and pass.
3. The 11 affected modules are regenerated and their 26 columns declare the `date` type.
4. The migration exists and its cast is `(col AT TIME ZONE 'UTC')::date` on all 26 columns, not
   drizzle-kit's implicit cast.
5. The biller calendar arithmetic receives `YYYY-MM-DD` in `deregisteredAt` and the billing run
   reaches the end without throwing.
6. The documentation points that described the old state describe the new one: `config.ts`,
   `to-wire-date.ts`, `format-iso-date.ts` and the `catalyst-schema` skill.
7. The frontend normalisers remain in place and unchanged.

## Capabilities

### New Capabilities

- `date-property-type`: the canonical end-to-end contract of the `date` property type — its Postgres
  column, its wire format, its TypeScript and Swagger types, the runtime handler that governs it,
  the mock output, the form widget it dispatches to, the SQL type noun the generator reports, and
  the conversion of the legacy timestamp-backed storage. Mirrors the existing
  `datetime-property-type` capability, which owns the same contract for `dateTime`.

### Modified Capabilities

- `drizzle-codegen-schema`: the column-mapping requirement currently states that "date-typed
  timestamp columns MUST use `mode: 'string'`" without distinguishing `date` from `dateTime`. It
  must separate the two: a `date` property emits a Postgres `date` column, and only the
  instant-bearing types emit a `timestamp` column.

## Business rules affected

Every rule below is `mantiene`: none of their statements or case matrices change. They are listed
because each one reads or writes one of the 26 migrated properties, so the storage change is
observable from their code paths and a reviewer must be able to confirm none of them regressed.

- BR-BILLER-001 — `mantiene`. The annual-fee anniversary is `device.deliveredAt`, a calendar date;
  the change makes storage match what the rule already assumes.
- BR-BILLER-007 — `mantiene`. A tariff change aligns with the device anniversary date; reads
  `tariff.validFrom` / `validTo`.
- BR-BILLER-019 — `mantiene`. The annual fee is charged in the anniversary month, computed from
  `deliveredAt`.
- BR-BILLER-020 — `mantiene`. Pay-per-use accrual reads `device.payPerUseFrom` / `payPerUseTo`.
- BR-BILLER-021 — `mantiene`. The early-deregistration refund prorates from `deregisteredAt` — the
  exact field whose stored shape caused the production failure.
- BR-BILLER-014 — `mantiene`. Invoice idempotency by `(runId, customerId, period)` reads
  `invoice.periodStart` / `periodEnd`.
- BR-PROD-HEADER-001 — `mantiene`. Stamps `header.startDate` on the first event.
- BR-PROD-HEADER-002 — `mantiene`. Resets `header.startDate` when the last event is deleted.
- BR-PROD-POSITION-003 — `mantiene`. Stamps `position.startDate = NOW()` on the first event. The
  stored value narrows to the calendar day; the rule's case matrix turns only on null vs not-null,
  never on the time of day. The stamp (`new Date().toISOString()`) is written through the update
  service, which applies no field schema, and Postgres `date` input keeps the literal day of that
  string — the UTC day — whatever the session timezone.
- BR-PROD-POSITION-004 — `mantiene`. Resets `position.startDate` to null; unaffected by the column
  type.

No rule is derogated, no rule is extended, and no new rule is declared.

## Harness rules applicable

- HR-CODEGEN-001 (`blocking`) — COMPLY. The regenerated module files are edited in place and every
  `.origin` pair is reconciled hunk by hunk; no file is bypassed and no parallel copy is created.
- HR-MODES-001 (`informational`) — COMPLY. The defect is upstream in the generator, so the fix lands
  in `packages/cli` (Framework mode), not as a defensive workaround replicated per handler.
- HR-PERSISTENCE-001 (`blocking`) — COMPLY. No write-delta computation is touched; the change is a
  column type and its migration.
- HR-FLOWS-001 (`blocking`) — COMPLY. No hand-written protocol flow is added or restructured.
- HR-ACL-001 (`blocking`) — COMPLY. No `as unknown as` double cast is introduced; no local aggregate
  interface is declared.
- HR-BRIDGES-002 (`blocking`) — COMPLY. The regenerated `*.field-schema.ts` files keep their
  declarative cross-BC relation targets exactly as the generator emits them (named exception E1); no
  behavioural cross-BC dependency is added outside `@bridges/`.
- HR-BARRELS-002 (`blocking`) — COMPLY. No `@bridges` module barrel is touched.
- HR-BARRELS-004 (`informational`) — COMPLY. No import specifier is added or changed by hand; the
  edits in `frontend/src/@aurora/lib/` touch only JSDoc prose.
- HR-PORTS-001 (`blocking`) — COMPLY. The `frontend/src/@aurora/lib/` edits add no app-coupled or
  BC-coupled code to `@aurora`; the two files remain pure string helpers.

## Impact

**Generator (`packages/cli`, Framework mode)**

- `src/generator/domain/config.ts` — the `date` entry of the Drizzle column map, and its comment.
- `src/templates/codegen/backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__-custom-field-value.schema.ts.eta`
  — hard-coded pg-core import list.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  and its `-form-embed` twin — the comment that describes the defect as live.
- `src/templates/frontend/application/src/@aurora/lib/to-wire-date.ts` and `format-iso-date.ts` —
  scaffold twins of the frontend normalisers, same JSDoc text.
- `test/generator/domain/property-mappers.test.ts` and
  `test/codegen/backend/custom-field-value-schema-template.test.ts` — the two assertions of the old
  mapping.

**Framework (`packages/core-back`)**

- `src/modules/type-handlers/handlers/date.type-handler.ts` — calendar-day validation, no
  `sanitize()`; covered by the new `date.type-handler.spec.ts`. `TYPE-HANDLERS.md` names the
  validation.

**Backend (11 modules, 11 tables, 26 columns, 3 bounded contexts)**

- `production-planning`: `production-order-header` (estimatedStartDate, estimatedEndDate, startDate,
  endDate), `production-order-position` (startDate, endDate).
- `biller`: `device` (deliveredAt, deregisteredAt, payPerUseFrom, payPerUseTo), `charge` (chargedAt),
  `tariff` (validFrom, validTo), `customer` (registeredAt, deregisteredAt), `invoice` (periodStart,
  periodEnd, issuedAt, dueDate).
- `business-partner-portal`: `purchase-invoice-header` (invoiceDate, receivedDate, dueDate),
  `payment-collection-mode` (expirationDate), `sales-invoice-header` (invoiceDate, dueDate),
  `supplier-document` (supplierInvoiceDate).
- `backend/src/database/migrations/drizzle/<timestamp>_<name>/` — one migration folder.

**Frontend**

- `src/@aurora/lib/to-wire-date.ts` and `src/@aurora/lib/format-iso-date.ts` — JSDoc only. The
  functions and their behaviour are unchanged (T-103 acceptance criterion 7).

**Documentation**

- `.claude/skills/catalyst-schema/SKILL.md` — must state how `date` and `dateTime` now differ.

**Not affected (measured)**

- Wire format and generated TypeScript: `config.ts` maps both `date` and `dateTime` to
  `GraphQLISODateTime`, and their `TS_TYPES` / `SWAGGER_TYPES` entries are identical. GraphQL
  consumers observe no schema change.
- No `*.aurora.yaml` file. No frontend module regeneration: the picker dispatch and the width
  classification for `date` are already correct.
- No live `*_custom_field_value` table exists in this repository today (the only one,
  `iam_tag_custom_field_value`, was dropped by migration
  `20260728173835_drop-iam-tag-custom-field-value`), so the template fix has no data to migrate.
