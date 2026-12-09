## Context

See proposal.md (Why) for the failure chain. The constraints that shape the approach:

- **The pipeline already has both halves.** `@Format` (read handlers) and `@ApplySchema` (create and
  update handlers, which format their return value too) run `formatRecordInPlace`, which calls
  `handler.format` when the handler defines one and skips it otherwise. `sanitizeRecord` runs
  `handler.validate` on write. `decimal` defines only `validate`, so the read half is a no-op for it.
- **What the driver delivers.** A `numeric` column without `mode` reaches the application as a
  string (`"21.00"`). Drizzle's `numeric` codec casts to text inside relational JSON too
  (`castInJson: castToText`, `drizzle-orm/pg-core/codecs.js`), so a row loaded as a relation reaches
  the application as the same string shape — every read path delivers text (D2).
- **Where decimals live today.** 11 generated backend modules own a `numeric` column: the 4
  `common` modules (`latitude [16,14]`, `longitude [17,14]`), 5 `business-partner-portal` modules
  (every field at most `[12,2]`), and the 2 `fixture` custom-field modules (`valueNumber`, declared
  `type: 'decimal'` with no `decimals`, so an unconstrained `numeric`). `partner-address` declares
  coordinates but is not generated.
- **Who reads a decimal below the decorators.** No hand-written backend code does. The generated
  custom-field-value service only WRITES `valueNumber`, as a string it builds with
  `Number(value).toFixed(definition.scale)`. The report engine parses Postgres numeric strings on its
  own path (`server-mode.ts`, `extractGroupCount`) and fails loudly on `NaN` — the in-repo precedent
  for D2.
- **Every `catalyst generate` loads every YAML.** `discoverDeclaredCrossBcRelations` calls
  `loadSchema` on every `blueprint/<bc>/<module>.aurora.yaml`, so a load-time gate rejects the whole run
  while ANY YAML in the repository violates it — not only the module being generated.

## Goals / Non-Goals

**Goals:**

- One shape for `decimal` on the wire in both directions, enforced in one place in `core-back`.
- A precision the framework cannot honor is refused where the YAML is turned into code.
- The coordinates are declared with the precision they need, and the live columns follow.

**Non-Goals:**

- Changing the GraphQL scalar, the TypeScript wire type or the form control: the frontend already
  types `GraphQLFloat` as `number`, and after this change it receives one.
- Changing `float`, `int`, `smallint` or `bigint` handlers.
- Regenerating the scaffold twins of the frontend files touched by task 6c (in
  `packages/cli/src/templates/frontend/application/`): they are refreshed by the packager mirror
  (task 10.3), not hand-edited here.

- Regenerating the 7 non-`common` decimal modules: their YAML and generated files do not change; they
  gain the read conversion through `core-back`.

The frontend's string-tolerant branches for `valueNumber` are in scope (task 6c): D1 no longer
produces a string, so they are a net over a fixed problem and are removed.

## Decisions

### D1 — The read conversion is `DecimalTypeHandler.format`, in `core-back`

The fix is born in the read half of the pipeline, which returns a shape the write half rejects. Adding
`format` to the handler closes it at that point, once, for every module that declares `decimal` —
present and future — with no regeneration.

Alternatives considered and rejected:

- **Drizzle `{ mode: 'number' }` in the column template.** Equivalent observable effect, and it is
  more uniform in one respect: the repository row itself carries a `number` and Drizzle infers
  `number` for it, whereas with D1 a row read BELOW the handler decorators still carries (and types)
  the string. Rejected because nothing reads a decimal below the decorators today (measured, see
  Context), while the template route spreads the contract into every generated `*.schema.ts` and
  requires regenerating all 11 decimal modules, with their `.origin` triage, plus a scaffold release.
  D1 is one point in `core-back`. If a hand-written reader below the decorators appears, that is the
  incident that reopens this choice.
- **Decimal as a string end-to-end.** Honors any precision, but needs a new GraphQL scalar, a TS type
  change and a text form control, across backend, frontend and templates. No declared field needs
  more than 15 digits (the coordinates need 9 and 10 after D5; money needs at most 12). YAGNI.
- **Accept a numeric string in `validate`.** Would silence the symptom on write while the read keeps
  producing the wrong shape, and would give the write contract two shapes. That is a net over a
  visible problem, not a fix where it is born.

### D2 — `format` is strict and fails loudly

- A string matching the plain decimal text Postgres emits for `numeric` (optional sign, digits,
  optional fraction — no exponent, no whitespace, no empty string) is converted with `Number`.
- A value that is already a finite `number` is returned unchanged. This is not a fallback: it is a
  legitimate input shape (a handler returning a computed record it built itself, not one read from
  the database), and it makes the result independent of the shape of a record that never went
  through the driver.
- `null` and `undefined` are returned unchanged.
- Anything else — `"NaN"`, `"Infinity"` (both valid Postgres `numeric` values), `""`, a non-numeric
  string, an object — throws `Error('<fieldName>: expected a numeric value, got <JSON of the value>')`,
  the same `<fieldName>: ...` shape every handler uses. It surfaces as a 500: a stored value the
  framework cannot represent is a server-side data problem, not the caller's fault.

A bare `Number(value)` is rejected as the parser because it turns `""` and `" "` into `0` — exactly
the silent default the rule forbids — and accepts `"0x1A"` and `"1e3"`, which Postgres never emits
for `numeric`.

`validate` does not change: it rejects a non-`number` and `NaN`, then checks precision and scale from `decimals`.

### D3 — The contract is bounded at 15 significant digits, and the CLI enforces the bound

An IEEE 754 double round-trips every decimal of at most 15 significant digits exactly (text → number
→ text); at 16 and above, some values come back with different digits. So a `decimals: [p, s]` with
`p <= 15` is honored exactly by D1, and `p > 15` cannot be. `p` bounds the significant digits of any
value the column can hold, so the precision alone decides it.

The gate lives in `packages/cli/src/generator/domain/schema-loader.ts`, in the load-time validation
pass that already rejects an unrecognized type (`validateSchema` → `validatePropertyTypes`), walking
many-to-many pivot properties the same way. It is a sibling check in that pass, not part of
`validateAndNormalizePropertyFlags`, whose scope is the `readOnly`/`createOnly` flag rules shared
with the sheets pull. That pass is the one place every generation goes through, and it rejects before
any file is written. The sheets pull writes YAML that the next `generate` then loads, so a second
check in the sheets validator would duplicate the rule without closing a gap. The editor's JSON Schema
(`aurora-json-schema`) is not run by `catalyst generate`, so it cannot be the enforcement point.

A `decimal` without `decimals` (only `valueNumber`, emitted by the generator itself, not declared in
any YAML) is outside the gate. Its bound holds through the write path instead: every stored value is
`Number(x).toFixed(scale)` of a JS number, so it reads back as that number.

Consequence of "every generate loads every YAML" (Context): the 5 YAMLs must be re-declared (D5)
before the gated CLI runs any `generate`, or every run fails. The tasks sequence them in that order,
which also proves the gate end to end: a `generate` over the un-migrated YAMLs must fail with the new
error.

### D4 — Regression test reproduces the fiscal shape in `core-back`

The owner's incident is `fiscalUpdateTaxById` with `percentage`. That module lives on another branch,
so the test reproduces its shape in `decimal.type-handler.spec.ts`: a schema entry
`{ name: 'percentage', type: 'decimal', nullable: false, decimals: [5, 2] }`, a stored row carrying
`"21.00"`, `formatRecord` over it, and its output fed to `sanitizeRecord` with `operation: 'update'`,
which must not throw. It must fail against today's handler (no `format`: `sanitizeRecord` rejects the
string). The same spec adds the direct `format` cases of the `schema-pipeline` delta and the
precision/scale cases of `validate`, which have no test today.

Test strategy: TDD, test first, runner `pnpm --filter @aurorajs.dev/core-back test decimal` (scoped to
the spec). The CLI gate is tested first in `packages/cli/test/generator/domain/schema-loader.test.ts`
with `pnpm cli:test` from the root, after `pnpm --dir packages/cli install` once per worktree.

### D5 — Coordinates `[9, 7]` / `[10, 7]`, one migration

7 decimals is about 1.1 cm, the precision OpenStreetMap stores. A latitude needs 2 integer digits
(|lat| <= 90) and a longitude 3 (|lon| <= 180): `[9, 7]` and `[10, 7]`. Both are far below the D3
bound.

Rejected alternatives:

- **`varchar`.** Breaks geospatial arithmetic and range indexes, and gains no precision: any
  trigonometry on coordinates runs in double anyway.
- **YAML `float`.** Maps to Postgres `real` (about 7 significant digits in total), which loses
  meter-level precision on a longitude such as `-123.4567890`.

The 4 `common` modules are regenerated with `--force` (backend and frontend), which carries the
precision into the Drizzle column, the field-schema `decimals`, the regenerated descriptions (DTOs,
GraphQL types). The form's column span comes from `property-width.ts` (`getDefaultSpan`, a fixed
span of 4 for every `decimal`) and does not depend on the precision. Its `step` does: measured in the
running app, editing Andorra's `latitude` (`42.550331`, `decimals: [9, 7]`) left Save disabled — the
browser reported "the two nearest valid values are 42.55 and 42.56", because `number-field.eta`
hardcoded `step="0.01"` for every `decimal`/`float`, and `<input type="number">` only accepts values
that are exact multiples of `step`. Fixed: for `type: 'decimal'` with a declared `decimals: [p, s]`,
`step` is `10^-s` written as a plain decimal string (never exponent notation, which the input rejects)
— `s=7` gives `0.0000001`; a `decimal` with no `decimals` and every `float` keep `0.01`; every other
numeric type keeps `1`. One migration, generated with `pnpm db:generate`, narrows the 8
columns (`ALTER COLUMN ... SET DATA TYPE numeric(9,7)` / `numeric(10,7)`); Postgres rounds each stored
value to the new scale. The seed carries 440 coordinate values with at most 6 decimals and absolute
values below 90 (measured), so no seeded value changes and none overflows the integer part.

D1's `format` also fixes the custom-field `valueNumber` column (unconstrained `numeric`, Context),
so task 6c removes the frontend's now-false `valueNumber` string-tolerance (see the Non-Goals note
above) as part of this same change rather than a separate one.

### Harness rules

- HR-CODEGEN-001: the 4 modules are regenerated and their `.origin` pairs reconciled hunk by hunk in
  place; only the hunks that exist because of the precision and description change are adopted.
- HR-PERSISTENCE-001: `format` runs on read output only; no update handler's `Obj.diffAtomic` delta is
  touched.
- HR-BRIDGES-002 / HR-ACL-001: the regenerated field schemas keep the relation targets the generator
  emits; no double cast is introduced.

## Risks / Trade-offs

- [A row stored before this change holds `NaN` or `Infinity` in a `numeric` column] → the read now
  fails with a 500 naming the field instead of passing an unusable string through. That is the
  intended loud failure; the fix is the data, not the handler.
- [A value read below the handler decorators is still a string] → accepted trade-off of D1; no reader
  exists today (measured). A future one is the incident that reopens the `mode: 'number'` alternative.
- [Existing live coordinates with more than 7 decimals, if any were entered by hand] → rounded to 7
  decimals (about 1.1 cm) by the migration. That precision is the declared contract.
- [A `generate` on another branch that still carries a YAML with precision above 15] → it fails with
  the actionable error once that branch picks up the new CLI. The error names the property and the
  remedy.

## Migration Plan

1. Release order inside the branch: `core-back` handler and CLI gate (with tests and builds), then the
   5 YAMLs, then the regeneration, then the migration.
2. Deploy: the migration runs at boot (`DATABASE_MIGRATE_ON_BOOT`) or with `pnpm db:migrate`, in the
   same deploy as the backend that carries the new `core-back`.
3. Rollback: revert the commit. The column narrowing is not reversible in data (the dropped
   decimals, if any existed beyond the seed, are gone); widening the columns back is a new migration.
