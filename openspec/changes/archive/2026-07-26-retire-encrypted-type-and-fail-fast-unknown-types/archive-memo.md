# Archive memo — retire-encrypted-type-and-fail-fast-unknown-types

## Summary

This was a two-repo, three-part change to the Aurora property-type pipeline:

- **(A) Vocabulary retirement (this CLI, `aurora-catalyst-cli`).** The `encrypted` property type is removed everywhere it was keyed by type: the `PropertyType` union (`src/generator/domain/model.ts`), every type-keyed map in `config.ts` (`JAVASCRIPT_TYPES`, `JAVASCRIPT_MODEL_TYPES`, `SWAGGER_TYPES`, `GRAPHQL_TYPES`, `DASHBOARD_COLUMN_TYPES`, `UNACCENT_MAP`, `QUOTATION_TYPES`, `DRIZZLE_COLUMNS`, `DTO_TYPES`), the `PROPERTY_TYPE` enum, and both `mocker.ts` switch cases. `aurora-json-schema`'s `aurora-2.0.json` enum was updated in lockstep to remove `"encrypted"` from the `type` enum, so a YAML declaring `type: encrypted` now fails validation before generation is even reached. `encrypted` was a fake-security type: it stored plaintext with no actual encryption, and had no backing `typeHandlers` entry in `aurora-core-back` — a footgun that this change closes with no migration needed (zero real usages existed in `blueprint/**` or CLI fixtures, verified by grep both at implementation time and re-verified at archive time).

- **(B) Fail-fast on unregistered types at runtime (`aurora-core-back`, sibling change `fail-fast-unknown-type-handler`, D2/D7 in `design.md`).** `sanitizeRecord` and `formatRecordInPlace` used to silently `continue` when `typeHandlers[field.type]` was `undefined` — the exact mechanism that let `encrypted` masquerade as "handled" for years while doing nothing. They now throw. `relation`-typed entries remain special-cased and unaffected.

- **(D7) Fail-fast at CLI generate-time, before any file is written.** `validatePropertyTypes`, added to `src/generator/domain/schema-loader.ts::validateSchema` (funneled through `loadSchema`, the single entry point used by `generate`, `cross-schema-resolver`, and `front.handler`), rejects any `aggregateProperties[].type` not in `VALID_PROPERTY_TYPES` — including a `arrayOptions.type` and a type nested inside a many-to-many's `pivot.aggregateProperties` — BEFORE `addDefaults` completes or any generator handler writes a file. The error names the offending `<bc>/<module>.<property>`, the received type, the full valid-type list, and a remedy (with a pointer to `varchar`/`secret` specifically when the offending type is `encrypted`).

## Hardening from the code-review pass (D7)

A fresh-context `/code-review` (effort high) on the initial D1–D6 pass surfaced 4 findings on the CLI + `aurora-json-schema` side, all applied:

1. **Generate-time guard (CRITICAL)** — see D7 above; this was the headline gap (an unknown type previously resolved to `undefined` and either crashed with an inactionable `TypeError` or silently wrote the literal string `undefined` into a generated file).
2. **`mockFixed` float/blob vocabulary completion** — `mockFixed` (fixedData mode) was missing the `float` and `blob`/`blob.long`/`blob.medium`/`blob.tiny` cases that `mockRandom` (seed mode) already had. A legal `type: float` property crashed fixedData mode. Fixed by adding the four missing cases, TDD'd in `test/generator/utils/mocker.test.ts`.
3. **Compile-time pin on the census** — the original retirement test only inspected runtime string keys; a union-only re-addition of `'encrypted'` to `PropertyType` would have compiled clean and passed every assertion. A `// @ts-expect-error` compile-time pin was added and verified genuine (reproduced `TS2578` by live-readding the union member).
4. **`aurora-json-schema` docs + negative fixture** — `CLAUDE.md` still listed `encrypted` as valid (and was missing `secret`). Removed the mention, added `secret`, and added a genuine negative fixture (`negative_test/aurora-2.0/retired-encrypted-type.aurora.yaml`) verified to pass against the pre-change schema and fail against the current one.

**Total findings applied across both repos' review passes: 9** — 4 on the CLI + json-schema side (above) and 5 on `aurora-core-back`'s own review pass for its sibling change `fail-fast-unknown-type-handler` (400-vs-500 divergence, presence-gating, dot-path propagation, incomplete float/blob vocabulary, plus the resulting `assertSchemaCoverage` refactor). Session context flagged this as "10 findings applied" in aggregate; re-verified at archive time against both repos' `design.md`/`tasks.md`, the confirmed, evidenced count is 9 (4 + 5). This does not change the substance of the change — both repos are green and the findings were fixed — it is a correction to the round number for the record.

**500 unification.** On the `aurora-core-back` side, the sibling change's own code-review pass (finding 1) unified the fail-fast error shape: both `sanitizeRecord` and `formatRecordInPlace` now throw `InternalServerErrorException` (a 500-class, server-config error) instead of the initial split (`BadRequestException`/plain `Error`). An unregistered type is a schema/registry drift bug, not a client input error, so a 500 is the correct class. This is implemented via the shared `assertSchemaCoverage` helper (schema-structural, presence-independent, memoized by schema reference), called at the top of both pipeline functions.

**Coverage improvements per-schema.** The sibling change's second pass added `assertSchemaCoverage`, which walks the FULL schema (recursing into every relation `target()` thunk) independent of any actual payload/record — so a drifted field is caught even if absent from the specific record being processed, closing a presence-gating gap the first pass had.

**Float/blob vocabulary completion.** Both repos closed the same latent gap independently: the CLI's `mockFixed` (finding 2 above) and `aurora-core-back`'s runtime registry, which gained a real `FloatTypeHandler` and `BlobTypeHandler` (covering `blob`/`blob.tiny`/`blob.medium`/`blob.long`) in `type-handler.mapper.ts` — types that were previously valid in the vocabulary but had no registered runtime handler, which is exactly the shape of footgun `encrypted` was.

## Generate-time guard

See "(D7) Fail-fast at CLI generate-time" above. This is the CLI-side artifact of this change most likely to affect other developers: any `*.aurora.yaml` with a typo'd or invented `type` now fails immediately at `catalyst generate` time with an actionable message, rather than generating a broken or `undefined`-laden file.

## Migration note for external projects

**Any project still declaring `type: encrypted` in an `*.aurora.yaml` schema must change it** — `encrypted` no longer exists in the vocabulary. Migrate to:

- **`varchar`** — if the field was really just plaintext storage (which `encrypted` provided despite its name).
- **`secret`** — if the intent was masked-on-read behavior (the type introduced by the earlier `add-secret-property-type` change).

No real migration was required for this repo's own consumer (`aurora-catalyst`): a grep of `blueprint/**` for `type:\s*encrypted` returned nothing, both when this change was implemented and re-verified at archive time.

## Follow-ups (explicitly NOT done here — flagged for future work)

1. **Legacy `Encrypted` Value Object in `aurora-core-back`.** `aurora-core-back/src/domain/value-objects/encrypted.value-object.ts` is an old asymmetric-`Crypt` value object from a pre-pipeline layer. It is confirmed NOT wired into `typeHandlers` and is unrelated to the footgun this change closes (D4 in `design.md`). It remains on disk, untouched. **This should be evaluated for retirement in its OWN separate OpenSpec change** — do not fold it into a future change casually; check its blast radius (its own spec, if any, and any importers) first. Cross-reference the sibling change `fail-fast-unknown-type-handler` in `aurora-core-back` (archived separately, or pending archive — check that repo's `openspec/changes/` at the time) for the runtime-registry context this follow-up would sit next to.

2. **Residual "encrypted" string hits are intentional, not cleanup debt.** A repo-wide audit at archive time found `encrypted` still appears in `aurora-core-back/src/modules/type-handlers/` — inside code comments and test-spec describe blocks (`sanitize-record.function.spec.ts`, `format-record.functions.spec.ts`), a doc comment in `assert-schema-coverage.function.ts`, and a table row in `TYPE-HANDLERS.md`. **These are all deliberate**: the remedy/help string of the fail-fast guard (and its accompanying tests/docs) legitimately needs to name the retired type so a developer hitting the error knows what to migrate away from ("type `encrypted` was retired, use `varchar` or `secret`"). **Nobody should "clean up" these residual mentions later** — removing them would remove the actionable part of the error message and the regression coverage proving it fires correctly for the exact type that motivated this whole change.
