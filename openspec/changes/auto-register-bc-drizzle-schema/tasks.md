## 1. Failing tests first (TDD red)

- [x] 1.1 Add a pure AST-util unit test for the spread-upsert primitive, mirroring `test/generator/utils/relations-file.test.ts` (in-memory `ts-morph` `Project`, same `manipulationSettings`): assert spread-region insertion (after last spread, before first named property), idempotency (run twice → identical output), preservation of a fixture `crossBcRelations` const + override properties, and the empty-`{}` base case. See it fail.
- [x] 1.2 Add a `CodeWriter` integration test, mirroring `test/generator/engine/code-writer/code-writer-icons.test.ts` and `code-writer-drizzle-anchor.test.ts` (tmp-dir sandbox, real `aurora-drizzle-schema.ts` file): assert first-registration writes the `@app/<bc>/<bc>.relations` import plus `...<bc>Schema` / `...<bc>Relations` spreads; no-op on second registration of the same BC; multi-BC ordering; the relations spread lands before named override properties; skip-with-warning on a non-canonical shape; no-op (no throw) when the file is missing. See it fail.

## 2. Spread-upsert AST primitive (TDD green — D4)

- [x] 2.1 Extract a reusable, position-aware spread-upsert into the object driver (e.g. `ObjectDriver.upsertSpread(objLiteral, expressionText, { position: 'spread-region' })` or an equivalent small dedicated helper): idempotent on an existing spread, inserts after the last `SpreadAssignment` and before the first named property when `position: 'spread-region'`, and appends when the object has no named properties (all-spreads and empty-`{}` base cases). Return whether it mutated.
- [x] 2.2 Make task 1.1's unit test pass; do not refactor `registerBcAggregatorInNavMain` onto the primitive (out of scope — future follow-up).

## 3. CodeWriter registration method (TDD green — D2, D3, D5)

- [x] 3.1 Implement `CodeWriter.registerBcInDrizzleAggregation(boundedContextName)`: resolve `src/@config/drizzle/aurora-drizzle-schema.ts`; no-op if missing; structurally anchor the top-level exported `auroraDrizzleSchema` / `auroraDrizzleRelations` object literals; shape-guard (warn + skip when an initializer is not an anchorable inline object literal); upsert `...<bc>Schema` and `...<bc>Relations` via the primitive with spread-region placement; add the `import { <bc>Schema, <bc>Relations } from '@app/<bc>/<bc>.relations';` only if absent; never touch `crossBcRelations` or override properties; `saveAndTrack(sourceFile)`.
- [x] 3.2 Make task 1.2's integration test pass.

## 4. Wire into the generation path (D1)

- [x] 4.1 Call `registerBcInDrizzleAggregation(this.boundedContextName)` from inside `CodeWriter.declareBackSchemaInBcRelations` (`code-writer.ts:312`) so it fires per module (`back.handler.ts:592`) and per pivot with the pivot's own BC name (`back.handler.ts:638`); confirm idempotency absorbs the repeated per-module/per-pivot firing.

## 5. Verification

- [x] 5.1 Run the test suite (`pnpm test`, scoped to the new/affected specs) green, including lint via `posttest`; confirm each new test would fail if the logic it covers were broken (no tautological assertions).
- [x] 5.2 Run `openspec validate auto-register-bc-drizzle-schema --strict` and confirm it is clean.

## 6. Post-review follow-ups

- [x] 6.1 Add an end-to-end WIRING test that drives `declareBackSchemaInBcRelations` against a real aggregation file and asserts the BC lands in it (guards the `code-writer.ts` line-358 call the isolated-method suite does not), plus a pivot BC-attribution scenario (registration keys off the constructor's `boundedContextName`, not the schema's). RED-proven by temporarily disabling the line-358 call (3 wiring tests fail), then restored to green.
- [x] 6.2 Document the `satisfies X` (`SatisfiesExpression` initializer) known limitation in design.md D3: auto-registration warns + falls back to manual for that non-canonical shape (safe-by-default).
