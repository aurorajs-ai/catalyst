# Tasks — retire-encrypted-type-and-fail-fast-unknown-types

**Tier MEDIUM, Framework mode. TDD IS ACTIVE for hand-written logic** (red → green → refactor: write the failing test first, see it fail, then implement). Test runners: core-back `pnpm test` (jest, scoped `-t`/path during dev); CLI `pnpm exec mocha` scoped during dev, **`pnpm test`** FULL at the end (its `posttest` runs lint); `aurora-json-schema` has **no runner** — validate the JSON manually. Verification gate is **`/code-review` (one pass, fresh context)** — NOT judgment-day (Medium tier). Security gate applies: the diff removes a (fake) security-typed path and adds a fail-fast guard — run `/security-review` on the core-back guard before the verification gate.

Order is load-bearing (D5): core-back fail-fast → json-schema enum → CLI retirement. Ship the guard first so any stray unregistered type is already caught once `encrypted` is gone.

## 1. `aurora-core-back` — fail-fast guard (its OWN openspec change)

> Authored in `/Users/carlos/Projects/aurora/aurora-core-back` under a new lightweight openspec change deltaing the `schema-pipeline` capability. Full contract in `briefings/aurora-core-back.md`.

- [ ] 1.1 (RED) Extend `src/modules/type-handlers/functions/sanitize-record.function.spec.ts` and `format-record.functions.spec.ts` with an invented-type field-schema (e.g. `type: 'encrypted'`) asserting the call THROWS with a message naming the field AND the type. Run — see it fail (today it silently `continue`s).
- [ ] 1.2 (RED) Add the two regression tests: a handler-without-`format` is still SKIPPED (not thrown) in `formatRecordInPlace`; a `type: 'relation'` entry does NOT throw. See them pass already (green baseline for the preserved behaviors).
- [ ] 1.3 (GREEN) `sanitize-record.function.ts` (≈L68–69): replace `if (!handler) continue;` with a throw naming `fieldPath`, `field.type`, and `Object.keys(typeHandlers)`. Keep it consistent with the file's existing error-raising path (errorSink accumulate vs. immediate throw — decide during apply).
- [ ] 1.4 (GREEN) `format-record.functions.ts` (≈L58–59): split the guard — `if (!handler) throw …;` then `if (!handler.format) continue;`. Confirm the throw sits AFTER the `isFieldSchemaRelation` branch.
- [ ] 1.5 `src/modules/type-handlers/TYPE-HANDLERS.md` — document the fail-fast contract (unregistered type → error; handler-without-format → skip).
- [ ] 1.6 Author the core-back openspec change artifacts (proposal/spec) with the ADDED `schema-pipeline` requirement; `pnpm test` green; `openspec validate <change> --strict`.
- [ ] 1.7 NOTE (do not block): `npm publish` of `aurora-core-back` remains pending — same open item as prior core-back changes. `link:` makes the guard visible to the backend for local verification without publishing.

## 2. `aurora-json-schema` — enum

- [x] 2.1 In `aurora-2.0.json`, remove `"encrypted"` from the property `type` enum (currently L43, between `dateTime`/`decimal` region and `enum` — keep alphabetical ordering consistent).
- [x] 2.2 Validate the JSON is well-formed (`python3 -m json.tool` or `jq . aurora-2.0.json`) and, if the repo has fixtures/tests, run them.

## 3. `aurora-catalyst-cli` — type vocabulary retirement (D1)

> TDD: extend the existing type-mapping unit tests FIRST (find the config-mapping spec used by `datetime`/`secret`, add an assertion that `encrypted` is ABSENT from each map and from `PROPERTY_TYPE`). Then delete the entries.

- [x] 3.1 `src/generator/domain/model.ts`: delete `| 'encrypted'` from the `PropertyType` union (L23).
- [x] 3.2 `src/generator/domain/config.ts`: delete the `encrypted` entry from each of `JAVASCRIPT_TYPES` (L70), `JAVASCRIPT_MODEL_TYPES` (L99), `SWAGGER_TYPES` (L128), `GRAPHQL_TYPES` (L156), `DASHBOARD_COLUMN_TYPES` (L185), `UNACCENT_MAP` (L214), `QUOTATION_TYPES` (L244), `DRIZZLE_COLUMNS` (L336), `DTO_TYPES` (L381).
- [x] 3.3 `src/generator/domain/config.ts`: delete `ENCRYPTED: 'encrypted' as const,` from the `PROPERTY_TYPE` enum (L444).
- [x] 3.4 `src/generator/utils/mocker.ts`: delete both `case 'encrypted':` blocks (L162 and L299).
- [x] 3.5 Grep-sweep confirmation: `rg -n --hidden "encrypted" src/generator/` returns NOTHING. `rg -n --hidden -i "encrypted" src/` returns only the unrelated `src/deploy/**` SOPS `.env` prose and the `tools` skill doc string — NO property-type reference remains. Confirm the `PropertyType` union change compiles (no dangling map key referencing the removed union member).

## 4. `aurora-catalyst-cli` — verification

- [x] 4.1 Run the scoped mocha spec(s) for the touched type-mapping area green.
- [x] 4.2 Run the FULL `pnpm test` (includes `posttest` lint) green — do NOT skip; lint runs only in the full pass. TypeScript must compile with `encrypted` gone from the union.
- [ ] 4.3 `pnpm build` to refresh `dist/` (only needed if a consumer regen or `bin/dev.js` smoke follows — no consumer regen is required by this change, D6). SKIPPED: not needed per D6 (no consumer regen follows this change); also out of this session's scope ("NO build").
- [x] 4.4 `pnpm exec openspec validate retire-encrypted-type-and-fail-fast-unknown-types --strict` green.

## 5. Cross-repo audit & gates

- [ ] 5.1 Residual audit: `rg -n --hidden -i "type:\s*encrypted" /Users/carlos/Projects/aurora/aurora-catalyst/cliter/` and the CLI fixtures return NOTHING (confirms the no-migration premise still holds). `rg -n --hidden "encrypted" /Users/carlos/Projects/aurora/aurora-core-back/src/modules/type-handlers/` returns nothing (guard added, no handler resurrected). The legacy `encrypted.value-object.ts` remains untouched (out of scope, D4).
- [ ] 5.2 **Security gate** (`/security-review`, fresh context): the diff removes a plaintext-masquerading-as-secure type and adds a fail-fast guard. Run it, fix confirmed findings BEFORE the verification gate.
- [x] 5.3 **Verification gate** (`/code-review`, effort high, fresh context): judge the diff AND test quality. Ran — confirmed 4 findings on the CLI + json-schema side (see §6). All 4 applied with TDD where behavioral. Core-back-side findings from the same pass are tracked and applied in that repo's own change.
- [ ] 5.4 Archive this change (`/opsx:archive`) once core-back's mirror change is also applied; archive-memo notes that any project declaring `type: encrypted` now fails validation (json-schema) and, if it reaches the new pipeline, throws (core-back) — intended fail-loud behavior, migration = `varchar` or `secret`.

## 6. Code-review hardening (`/code-review`, effort high — CLI + json-schema findings, see design.md D7)

- [x] 6.1 **Generate-time guard (CRITICAL).** `validatePropertyTypes` added to `src/generator/domain/schema-loader.ts::validateSchema` — rejects any `aggregateProperties[].type` (incl. `arrayOptions.type` and pivot-nested types) not in `VALID_PROPERTY_TYPES` (derived from `DRIZZLE_COLUMNS` keys + `'relationship'`), before any file is written. Actionable error: `<bc>/<module>.<property>` + received type + valid-type list + remedy (specific `varchar`/`secret` pointer for `encrypted`). TDD in `test/generator/domain/schema-loader.test.ts` (new describe block, 6 cases — RED confirmed against the pre-guard code, GREEN after).
- [x] 6.2 **`mockFixed` float/blob\* parity.** Added `case 'float':` (merged into the existing `random.float` body) and the `blob`/`blob.long`/`blob.medium`/`blob.tiny` case to `mockFixed` in `src/generator/utils/mocker.ts`, mirroring `mockRandom`. TDD in `test/generator/utils/mocker.test.ts` (3 new cases — RED confirmed: `Mock fixed type "float"/"blob" not recognized`; GREEN after).
- [x] 6.3 **Census reinforced with a compile-time pin.** `test/generator/domain/encrypted-type-retirement.test.ts` gained a `describe('PropertyType union — compile-time pin', …)` block: `// @ts-expect-error` over `const retiredType: PropertyType = 'encrypted';`. Verified genuine (not transpile-only) via a positive+negative scratch probe, and verified it actually catches a union-only regression by live-readding `'encrypted'` to the union and observing the whole `mocha` run abort with `TS2578: Unused '@ts-expect-error' directive` (then reverted).
- [x] 6.4 **`aurora-json-schema` docs + negative fixture.** Removed the `encrypted` mention from `CLAUDE.md` L35 (added `secret`, which was missing, and a pointer to the new fixture). Added `negative_test/aurora-2.0/retired-encrypted-type.aurora.yaml` (new `aurora-2.0/` subdir under `negative_test/`, mirroring the `aurora-1.0/invalid-property-type.aurora.yaml` convention). Manually verified with `python3`/`jsonschema` (no runner in this repo): the fixture PASSES against the pre-change schema (`git show HEAD:aurora-2.0.json`) and FAILS against the current one — a genuine regression pin.
- [x] 6.5 Updated `design.md` (new `D7 — Code-review hardening` section) and `specs/field-schema-generator/spec.md` (new ADDED requirement "Unrecognized property types fail fast at schema load time…", 4 scenarios) to reflect 6.1–6.4. Re-ran `openspec validate … --strict` — green.
- [x] 6.6 Full `pnpm test` (CLI) re-run after all hardening changes — green (mocha + posttest lint).
