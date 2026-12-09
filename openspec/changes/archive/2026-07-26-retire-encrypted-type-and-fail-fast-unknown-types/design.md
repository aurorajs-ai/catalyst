# Design — retire-encrypted-type-and-fail-fast-unknown-types

Decisions below were **closed with the user** before this proposal. They are recorded, not reopened. There is no open design space: the approach is predetermined (a removal plus a guard clause), so no alternatives are manufactured here.

## Context

Three repos participate. The dependency arrow points from consumer to producer:

```
aurora-json-schema  ──enum──▶  (YAML validation only, no runtime)
aurora-core-back    ──link:──▶  aurora-catalyst/backend   (pipeline fail-fast, runtime)
aurora-catalyst-cli ──dist──▶  aurora-catalyst (regen)     (type vocabulary retirement)
```

This is the same three-repo shape as `add-secret-property-type`: a lightweight change in `aurora-core-back` (the pipeline guard) plus the principal change here in the CLI (the type retirement), coordinated with the json-schema enum edit.

## D1 — Retire `encrypted` from the CLI type vocabulary (this change)

`encrypted` is removed everywhere it is keyed by type. The exhaustive touch points (verified by `rg -n "encrypted" src/generator/`):

| File | Site | Action |
| --- | --- | --- |
| `src/generator/domain/model.ts` | `PropertyType` union member `'encrypted'` (L23) | delete the union member |
| `src/generator/domain/config.ts` | `JAVASCRIPT_TYPES.encrypted` (L70) | delete |
| `src/generator/domain/config.ts` | `JAVASCRIPT_MODEL_TYPES.encrypted` (L99) | delete |
| `src/generator/domain/config.ts` | `SWAGGER_TYPES.encrypted` (L128) | delete |
| `src/generator/domain/config.ts` | `GRAPHQL_TYPES.encrypted` (L156) | delete |
| `src/generator/domain/config.ts` | `DASHBOARD_COLUMN_TYPES.encrypted` (L185) | delete |
| `src/generator/domain/config.ts` | `UNACCENT_MAP.encrypted` (L214) | delete |
| `src/generator/domain/config.ts` | `QUOTATION_TYPES.encrypted` (L244) | delete |
| `src/generator/domain/config.ts` | `DRIZZLE_COLUMNS.encrypted` (L336, `text(...)`) | delete |
| `src/generator/domain/config.ts` | `DTO_TYPES.encrypted` (L381) | delete |
| `src/generator/domain/config.ts` | `PROPERTY_TYPE.ENCRYPTED` (L444) | delete the const |
| `src/generator/utils/mocker.ts` | `case 'encrypted':` (L162) | delete the case |
| `src/generator/utils/mocker.ts` | `case 'encrypted':` (L299) | delete the case |

The grep-sweep (task) confirms `encrypted` does NOT appear in the other type-keyed helpers (`property-validators.ts`, `property-width.ts`, `property-pick-model.ts`, `column-width.ts`, `property-mappers.ts`) — those already fall to their `varchar`/default group, so there is nothing to remove there. The final audit re-runs the grep with `--hidden` to catch any residual (excluding the unrelated `deploy/**` SOPS "Encrypted .env" strings and the `tools` skill doc, which are English prose about `.env` encryption, not the property type).

**Why removal is safe with no migration.** A `Record<string, string>` map returns `undefined` for a deleted key, but no `type: encrypted` field exists to trigger that path: zero usages in `aurora-catalyst/blueprint/**` (consumer schemas) and zero in the CLI's own test fixtures — both greps come back empty. After decision B (core-back fail-fast) ships, even a hypothetical stray `encrypted` field would now throw instead of silently degrading — the safety net, not a reason to keep the mapping.

## D2 — Fail-fast on unregistered types (authored in `aurora-core-back`)

The root cause of the `encrypted` footgun is that the pipeline treats "no handler for this type" as "nothing to do". Two functions share the flaw:

```ts
// sanitize-record.function.ts (L68–69)  and  format-record.functions.ts (L58–59)
const handler = typeHandlers[field.type];
if (!handler) continue;                 // sanitize
if (!handler?.format) continue;         // format
```

**Chosen fix (decision B):** throw a clear, actionable error when the type is not registered at all.

- **`sanitizeRecord`:** when `typeHandlers[field.type]` is `undefined`, throw an error naming the field (`fieldPath`), the offending `type`, and the list of registered type keys (`Object.keys(typeHandlers)`). Actionable: the reader immediately sees "type `encrypted` on field `x.y` is not one of: id, varchar, …".
- **`formatRecordInPlace`:** same throw when the handler is entirely absent. **Preserve the skip** for the legitimate case where the handler exists but defines no `format` method (`handler` truthy, `handler.format` falsy) — that is a real, valid handler shape (e.g. a write-only/validate-only handler), not drift. So the guard splits: `if (!handler) throw …; if (!handler.format) continue;`.
- **`relation` entries are untouched.** Both functions special-case `isFieldSchemaRelation(field)` and `continue` **before** the `typeHandlers[...]` lookup (`sanitize-record.function.ts` L39; `format-record.functions.ts` L37), so a `type: 'relation'` entry never reaches the new throw. No impact.

**Zero-risk evidence.** A census of the field-schemas emitted by the CLI for the consumer shows every scalar `type` is one of the 17 registered handlers (plus `relation`, special-cased). No orphan type exists today, so the fail-fast changes no current behavior — it only closes the door on future drift and on the retired `encrypted`.

**Where the spec delta lives.** In `aurora-core-back`'s own openspec change, deltaing the existing `schema-pipeline` capability (which already owns the recursive sanitize/format pipeline requirements). Authored per `briefings/aurora-core-back.md`, applied together with this CLI change. This mirrors `add-secret-property-type`, whose `SecretTypeHandler` spec delta also lived in core-back's own change (the CLI change carried only the briefing).

## D3 — Capability split (why one CLI delta + one briefing)

- **CLI side → `field-schema-generator` (MODIFIED).** The `*.field-schema.ts` is the exact seam where the footgun manifests: the generator passes the YAML `type` string through verbatim into a field-schema entry, which core-back's handler registry then resolves at runtime. `field-schema-generator` already owns an "Upstream dependency … to core-back with schema-pipeline" requirement coupling the two — so the retirement of a handler-less type from the recognized vocabulary belongs on this capability. No other CLI capability owns the type vocabulary (the per-type capabilities `datetime-property-type` / `secret-property-type` were each created NEW for an *addition*; there is no `encrypted-property-type` capability to remove, since `encrypted` predates that convention).
- **Backend pipeline side → `schema-pipeline` (in core-back's own change).** The fail-fast is a runtime behavior of core-back's pipeline, not a codegen behavior — it lives with the recursive sanitize/format requirements it amends.

`backend-module-generator` and `module-generation-cli` need no delta: retiring a type does not change how a recognized module is generated or how the `generate` command behaves — it shrinks the set of accepted `type` values, which is `field-schema-generator`'s concern (and json-schema's enum, which has no spec).

## D4 — Legacy `encrypted.value-object.ts` stays

`aurora-core-back/src/domain/value-objects/encrypted.value-object.ts` is an old asymmetric-`Crypt` value object from a pre-pipeline layer. It is **not** wired into `typeHandlers` and is unrelated to the property-type footgun. Removing it is a separate cleanup with its own blast radius (its spec, any importer); it is explicitly **out of scope** to keep this change surgical.

## D5 — Multi-repo orchestration (order is load-bearing)

1. **`aurora-core-back`** — author the fail-fast (`sanitizeRecord` + `formatRecordInPlace`) + its `schema-pipeline` delta + tests, in its own openspec change; `pnpm test` (jest). Live to the backend via `link:` (no publish needed for local verification; a publish remains a pending open item, same as prior core-back changes). Do this FIRST so that once `encrypted` is gone, any stray unregistered type is already caught.
2. **`aurora-json-schema`** — remove `encrypted` from the enum (no runner; validate JSON well-formedness + alphabetical order manually).
3. **`aurora-catalyst-cli`** (this change) — remove `encrypted` from the union + all maps + mocker; `pnpm test` (Mocha scoped during dev, FULL `pnpm test` at the end because `posttest` runs lint). Rebuild `dist/` if any consumer regen is to follow.
4. **Consumer** — nothing to migrate (no `encrypted` usages). No regen required by this change.

## D6 — No database migration, no consumer regen

There is no `type: encrypted` field anywhere in the consumer, so no Drizzle schema, DTO, or field-schema changes for any real module. Nothing to regenerate, no column DDL, no `tools`/migrations script.

## D7 — Code-review hardening (`/code-review`, effort high, 4 findings — all applied)

The initial D1–D6 pass retired `encrypted` from the CLI's type vocabulary but left three gaps, surfaced by a fresh-context `/code-review`:

1. **No generate-time guard (CRITICAL).** Retiring `encrypted` from every type-keyed map means an UNKNOWN type (the retired `encrypted`, or any future typo) is no longer silently mapped to something plausible — it is looked up in a `Record<string, X>` and returns `undefined`. Before this hardening pass, nothing caught that: `DRIZZLE_COLUMNS[property.type](property)` throws an inactionable `TypeError: … is not a function`, while `JAVASCRIPT_TYPES[property.type]` (etc.) silently resolves to `undefined` and writes the literal string `undefined` into a generated file. **Fix:** a fail-fast guard, `validatePropertyTypes`, added to `schema-loader.ts::validateSchema` — the single funnel every production path (`generate` command, `cross-schema-resolver`, `front.handler`) and every test fixture goes through via `loadSchema`. It walks `aggregateProperties` (including array element types via `arrayOptions.type`, and recursing into a many-to-many relationship's own `pivot.aggregateProperties`) and rejects, BEFORE any file is written, any `type` not in `VALID_PROPERTY_TYPES` — derived from `Object.keys(DRIZZLE_COLUMNS)` (the one type-keyed map with no vestigial `manyToMany` entry) plus `'relationship'` (the only `PropertyType` member that never gets a Drizzle column). The error names `<bc>/<module>.<property>`, the received type, the full valid-type list, and a remedy — with a specific pointer to `varchar`/`secret` when the offending type is `encrypted`. TDD in `test/generator/domain/schema-loader.test.ts` (RED: the invented-type fixture didn't throw at load time; GREEN: it now does, with the actionable message, not a raw `TypeError`).
2. **`mockFixed` missing `float` and `blob*` (finding).** `mockRandom` (seed mode) has always handled `float`, `blob`, `blob.long`, `blob.medium`, `blob.tiny` — `mockFixed` (fixedData mode) never did (a pre-existing gap, unrelated to `encrypted`, but newly load-bearing now that the `default` branch genuinely throws instead of silently degrading). A legal `type: float` property crashed `fixedData` mode with `Mock fixed type "float" not recognized`. **Fix:** added the four missing cases to `mockFixed`, merging `float` into the existing (oddly-named) `random.float` case body, and copying `mockRandom`'s literal base64 placeholder for the `blob*` group. TDD in `test/generator/utils/mocker.test.ts`.
3. **Census gap: a union-only re-addition would pass (finding).** The original census (`test/generator/domain/encrypted-type-retirement.test.ts`) only inspected runtime string keys (maps, `PROPERTY_TYPE`, the mocker switch) — it could not see the `PropertyType` TypeScript union itself. Re-adding `| 'encrypted'` SOLELY to `model.ts` (leaving every map/mocker branch absent) would compile clean and pass every existing assertion. **Fix:** a compile-time pin — `const retiredType: PropertyType = 'encrypted';` preceded by `// @ts-expect-error`. Verified genuine (not a no-op) two ways: (a) a scratch positive/negative probe confirmed this repo's `pnpm exec mocha` (ts-node, no `transpileOnly`) DOES type-check test files and DOES honor `@ts-expect-error`/report it as unused when there is no real error; (b) re-adding `'encrypted'` to the union live and re-running the suite reproduces `error TS2578: Unused '@ts-expect-error' directive`, aborting the ENTIRE run — stronger than a single failing assertion.
4. **`aurora-json-schema` docs + missing negative fixture (finding).** `CLAUDE.md` L35 still listed `encrypted` as a valid property type (and was missing `secret`, added opportunistically). **Fix:** removed `encrypted` from the list, added a one-line pointer to the new negative fixture. Added `negative_test/aurora-2.0/retired-encrypted-type.aurora.yaml` (no `negative_test/aurora-2.0/` directory existed yet) — manually verified with `python3 -c "…jsonschema.validate(…)"` (no runner in this repo) that it PASSES against the pre-change schema (`git show HEAD:aurora-2.0.json`) and FAILS against the current one, i.e. a genuine regression pin, not a fixture that would have failed regardless.

**Out of scope for this pass (unchanged from D4):** the legacy `aurora-core-back/src/domain/value-objects/encrypted.value-object.ts` remains untouched — it is a pre-pipeline asymmetric-`Crypt` layer, never wired into `typeHandlers`, unrelated to this footgun. It stays on the archive-memo follow-up list, not folded into this pass.

**Coordinated separately in `aurora-core-back`'s own change (not authored here):** that review pass unifies the fail-fast on a single HTTP-adjacent error shape (500), adds per-schema-type test coverage, and completes its own `float`/`blob*` handler coverage gaps — parallel findings on that track, tracked and applied in that repo's own change.
