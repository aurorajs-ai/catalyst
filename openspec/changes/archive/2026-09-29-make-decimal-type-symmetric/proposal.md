## Why

Editing a record that has a `decimal` field and saving it without touching that field fails with
`400 "<field>: expected number, got string"`. The `decimal` contract is asymmetric: the read side
hands the client a string, and the write side accepts only a number, so a value read and re-sent
unchanged is rejected by the framework's own validation.

The chain, measured:

- The CLI emits `numeric('<col>', { precision, scale })` with no `mode`
  (`packages/cli/src/generator/domain/property-mappers.ts`), so `pg` returns a JS string (`"21.00"`).
- `scalar GraphQLFloat` (`backend/src/@aurora/modules/graphql/core.graphql`) has no resolver, so the
  string passes through GraphQL untouched.
- The generated form (`linkedSignal` model, `<input type="number">`) keeps the loaded string and
  re-sends it on update. Reproduced on `common/administrative-area-level-1`.
- `DecimalTypeHandler.validate` (`packages/core-back`) requires `typeof value === 'number'` and
  throws from `sanitizeRecord`. Its read-side twin `formatRecordInPlace` calls `handler.format` when
  it exists, and `decimal` has none.

This closes Backlog task T-212.

## What Changes

- `DecimalTypeHandler` gains `format`: a Postgres numeric string becomes a JS `number` on read; a
  value that is already a number passes unchanged; `null` stays `null`; any other value fails loudly
  with no silent default. `validate` stays number-only. The `decimal` contract becomes one shape on
  read and on write: a JS `number`.
- That contract is bounded: a JS `number` (IEEE 754 double) round-trips any decimal of at most 15
  significant digits exactly. The CLI rejects at schema load time, with an actionable error, any
  `decimals: [p, s]` whose precision `p` is greater than 15, because the framework cannot honor it.
- The coordinates are re-declared within that bound: `latitude` `[16, 14]` → `[9, 7]` and
  `longitude` `[17, 14]` → `[10, 7]` (7 decimals is what OpenStreetMap stores, about 1.1 cm; latitude
  needs 2 integer digits, longitude 3) in `blueprint/common/{country,administrative-area-level-1,
  administrative-area-level-2,administrative-area-level-3}.aurora.yaml` and
  `blueprint/business-partner-portal/partner-address.aurora.yaml`. Their descriptions, which promise
  "14 decimal places", are rewritten to match.
- The 4 generated `common` modules are regenerated, and one Drizzle migration narrows the 8 live
  columns to `numeric(9,7)` / `numeric(10,7)`. **BREAKING** at the storage level: stored coordinates
  are rounded to 7 decimals. The seed's 440 coordinate values carry at most 6 decimals, so no seeded
  value changes.
- The `decimal` contract (number on read and write, at most 15 significant digits, and why) is
  documented in `backend/.claude/skills/catalyst-field-schema/SKILL.md` and in
  `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`. The `FloatTypeHandler` JSDoc,
  which states that `decimal` has no `format`, is corrected.
- Owner-approved extension (2026-09-29): the frontend's `valueNumber` string-tolerant branches and
  their now-false "numeric STRING on the wire" comments (`custom-field-column.ts`,
  `build-custom-field-capture-model.ts`, `merge-custom-field-columns.ts`) are removed — D1 already
  makes `valueNumber` a JS number on every read, so the tolerance was a safety net over a problem
  fixed at its source.

Owner consent: `packages/core-back` (supervised-only) and the `packages/cli` generation contract are
both architectural surfaces. Both are in scope of this change with the owner's explicit consent,
given in the interactive session of 2026-09-28 that chose this approach.

### Acceptance criteria (T-212)

1. A `decimal` field read and re-sent unchanged saves without error, covered by a regression test
   that reproduces the `fiscalUpdateTaxById` case (field `percentage`). That module lives in another
   branch, so the handler test reproduces the same shape.
2. The `decimal` contract is the same on read and on write, and it is documented in
   `catalyst-field-schema`.
3. The CLI rejects a precision greater than 15 with a clear error, and `latitude`/`longitude` are
   re-declared `[9, 7]`/`[10, 7]` with their migration.
4. Every existing module with a `decimal` field is checked or regenerated, and the list goes into
   the PR.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `schema-pipeline`: adds the `decimal` type-handler contract (format on read, number-only validate
  on write, precision/scale checks), and corrects the `float` requirement, which states that
  `decimal` defines no `format`.
- `field-schema-generator`: adds the load-time rejection of a `decimal` precision above 15, next to
  the existing load-time rejection of unrecognized types.
- `common-bc-modules`: adds the coordinate precision of the `common` modules (`[9, 7]` / `[10, 7]`)
  and the migration that narrows the live columns.
- `catalyst-field-schema`: adds the requirement that the skill documents the `decimal` contract.
- `frontend-module-generator`: adds the requirement that `number-field.eta` emits a `step` matching
  the property's declared scale, instead of the hardcoded `0.01` that blocked Save on any `decimal`
  scale other than 2 (measured on `common/country`'s `latitude`, `decimals: [9, 7]`).

## Business rules affected

None. The catalog was consulted for `common` (only `BR-COMMON-LANG-001/002`, about the language
catalog), `business-partner-portal` (no rule on `partner-address` or on any amount field) and
`tools` (the custom-field rules do not state how `value_number` is typed on the wire). No rule reads
or constrains a coordinate or the wire type of a `decimal`, and no new rule is declared: the
`decimal` contract is a framework constraint, not a domain invariant.

## Harness rules applicable

- HR-CODEGEN-001 (`blocking`) — COMPLY. The 4 `common` modules are regenerated with
  `catalyst generate --force`, and every `.origin` pair is reconciled hunk by hunk in place; no
  generated file is bypassed and no parallel copy is created.
- HR-PERSISTENCE-001 (`blocking`) — COMPLY. No write-delta computation is touched. `format` runs on
  the read output only, and the update handlers keep their `Obj.diffAtomic` delta untouched.
- HR-FLOWS-001 (`blocking`) — COMPLY. No hand-written protocol flow is added or restructured.
- HR-ACL-001 (`blocking`) — COMPLY. No `as unknown as` double cast is introduced.
- HR-BRIDGES-002 (`blocking`) — COMPLY. The regenerated `*.field-schema.ts` files keep their
  declarative relation targets exactly as the generator emits them; no cross-BC dependency is added.
- HR-BARRELS-002 (`blocking`) — COMPLY. No `@bridges` module barrel is touched.
- HR-BARRELS-004 (`informational`) — COMPLY. No import specifier is added or changed by hand in the
  regenerated modules.

## Impact

**Framework (`packages/core-back`, supervised)**

- `src/modules/type-handlers/handlers/decimal.type-handler.ts` — new `format`; covered by a new
  `decimal.type-handler.spec.ts` (no spec exists today).
- `src/modules/type-handlers/handlers/float.type-handler.ts` — JSDoc only.
- `src/modules/type-handlers/TYPE-HANDLERS.md` — the `decimal` row and the contract.

**Generator (`packages/cli`)**

- `src/generator/domain/schema-loader.ts` — the precision gate, in the load-time validation pass.
- `test/generator/domain/schema-loader.test.ts` — its tests.

**Schemas and backend**

- 5 YAMLs re-declared (4 in `blueprint/common/`, plus `partner-address`, which is not generated).
- `common/{country,administrative-area-level-1,administrative-area-level-2,administrative-area-level-3}`
  regenerated: Drizzle column, field-schema `decimals`, and the description-bearing DTOs and GraphQL
  types.
- One migration under `backend/src/database/migrations/drizzle/`.

**Frontend**

- The 4 `common` modules' regenerated form components (column width follows the precision) and the
  GraphQL descriptions. The wire type (`GraphQLFloat`, TS `number`) does not change; the client now
  receives the number its types already claim.

**Documentation**

- `backend/.claude/skills/catalyst-field-schema/SKILL.md`, then the skill registry.

**Checked, not changed (measured)**

- The other 7 backend modules with a `decimal` column — `business-partner-portal`'s
  `supplier-document`, `purchase-invoice-header`, `purchase-invoice-position`,
  `sales-invoice-header`, `sales-invoice-position` (all at most `[12, 2]`) and `fixture`'s
  `custom-field-parent` / `custom-field-child` (`valueNumber`, unconstrained `numeric`) — gain the
  read conversion through `core-back` with no regeneration.
- No hand-written backend code reads a `decimal` field below the handler decorators; the report
  engine already parses Postgres numeric-as-string on its own path and is untouched.
