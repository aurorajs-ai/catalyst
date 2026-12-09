## Why

`type: encrypted` is a **dead, dangerous property type**. It sits in the `aurora-2.0.json` `type` enum (L43) and is wired across ~13 CLI touch points (the `PropertyType` union in `model.ts` L23; ten type-keyed maps in `config.ts`; two `mocker.ts` switch cases) — so a developer can declare `type: encrypted` and the generator emits a full backend module for it, mapping it to a Drizzle `text` column, a GraphQL `String`, a DTO `string`, and a `*.field-schema.ts` entry `{ type: 'encrypted' }`.

**But `aurora-core-back` has no `encrypted` handler.** Its `typeHandlers` registry (`type-handler.mapper.ts`) holds 17 entries — `id`, `varchar`, `text`, `char`, `password`, `secret`, … — and `encrypted` is not one of them. So at runtime the value flows through `sanitizeRecord` and `formatRecord` **untouched**: stored as **plaintext**, no validation, no encryption, no masking. The type name promises security; the runtime delivers a silent no-op. This is strictly worse than `varchar`, because the name lies.

The deeper defect is the reason this went unnoticed: both pipeline functions **tolerate any unregistered type in silence**.

- `sanitizeRecord` (`sanitize-record.function.ts` L68–69): `const handler = typeHandlers[field.type]; if (!handler) continue;`
- `formatRecordInPlace` (`format-record.functions.ts` L58–59): `const handler = typeHandlers[field.type]; if (!handler?.format) continue;`

Any drift between the json-schema enum / CLI type vocabulary and core-back's handler registry is therefore an **invisible no-op**, not an error. `encrypted` is the first casualty; the next mis-typed or half-wired type would fail exactly as silently.

## What Changes

Two coordinated moves, across three repos. Decisions were closed with the user before this proposal (see `design.md`).

- **A — Retire `encrypted` (this change + json-schema):**
  - **`aurora-json-schema`:** remove `"encrypted"` from the `type` enum of `aurora-2.0.json` (L43), so any YAML declaring `type: encrypted` now fails validation loudly.
  - **`aurora-catalyst-cli` (this change):** remove `encrypted` from the `PropertyType` union (`model.ts`), from every type-keyed map in `config.ts` (`JAVASCRIPT_TYPES`, `JAVASCRIPT_MODEL_TYPES`, `SWAGGER_TYPES`, `GRAPHQL_TYPES`, `DASHBOARD_COLUMN_TYPES`, `UNACCENT_MAP`, `QUOTATION_TYPES`, `DRIZZLE_COLUMNS`, `DTO_TYPES`, and the `PROPERTY_TYPE` enum constant `ENCRYPTED`), and from both `mocker.ts` switch cases. An exhaustive grep confirms no residual `encrypted` reference across `src/generator/**`.
  - **No migration.** Zero `type: encrypted` usages exist in the consumer (`aurora-catalyst/blueprint/**`) or in the CLI's own fixtures — verified. Nothing to rewrite.
  - **Legacy VO out of scope.** `aurora-core-back`'s `src/domain/value-objects/encrypted.value-object.ts` (an old asymmetric-`Crypt` layer, unrelated to the type-handler pipeline) is **not** touched or retired here.

- **B — Fail-fast on types without a handler (`aurora-core-back` mirror change, via briefing):** in its own lightweight openspec change deltaing the `schema-pipeline` capability, `sanitizeRecord` and `formatRecordInPlace` SHALL **throw a clear, actionable error** — naming the offending field and its `type`, and listing the registered types — when `typeHandlers[field.type]` is `undefined`. `formatRecordInPlace` keeps its skip **only** for the legitimate "handler exists but defines no `format`" case (`handler` present, `handler.format` absent). `relation` entries are special-cased **before** the registry lookup in both functions, so they are unaffected. Contract in `briefings/aurora-core-back.md`.

## Capabilities

### Modified Capabilities

- `field-schema-generator`: the generator's recognized property-type vocabulary — the set of `type` values it will emit into a `*.field-schema.ts` entry for core-back's handler registry to resolve — SHALL exclude the handler-less `encrypted`. A `type: encrypted` YAML is rejected at json-schema validation before generation, and no type-keyed generator map retains an `encrypted` entry.

### Out of scope for this change (`aurora-core-back` mirror change)

- The pipeline fail-fast on unregistered types (decision B) lands in `aurora-core-back` via its **own** openspec change deltaing the `schema-pipeline` capability — mirroring how `add-secret-property-type`'s `SecretTypeHandler` was authored in core-back's own change, not the CLI one. This proposal documents the contract (`design.md` D2, `briefings/aurora-core-back.md`) but does not author core-back's spec delta. The two changes are applied together (see `tasks.md` ordering).

## Out of scope (known adjacent, NOT touched here)

- **Implementing a real `encrypted` type (decision C — descartado).** A genuine encrypt-at-rest type would need its own key-management, rotation, and searchability design, and there is no demand. Retiring the dead type is the safe move; a real one can be proposed later on its merits (the `secret` type already covers masked-on-read; `tools` key-value `SECRET` covers encrypted config).
- **`encrypted.value-object.ts`** (core-back legacy layer) — see above.

## Risk & migration note

External projects (outside this monorepo) that declare `type: encrypted` today will **break** after this change: YAML validation fails against the new `aurora-2.0.json`, and any already-generated module that reaches the new core-back pipeline throws instead of silently passing. **This is the intended behavior** — fail loud beats storing plaintext under a name that reads as encryption. Migration for such a project: change the field to `varchar` (it was already plaintext — same storage, honest name) or to `secret` (if masked-on-read was the actual intent), then regenerate.
