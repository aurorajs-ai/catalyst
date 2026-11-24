## Why

The Aurora YAML grammar knows two writability states for a property: fully writable, or
`readonly: true`. MEASURED, `readonly` means "no client ever writes this, in any operation":
`packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:86` runs
`if (field.readonly === true) { errorSink.push(...); continue; }` BEFORE the type-handler lookup,
for every write the pipeline sees — create included. Marking a field `readonly` therefore breaks
its own creation.

The grammar has no way to express the third state the domain keeps asking for: **a value the
CLIENT chooses at creation and that is frozen from then on**. Because it cannot be declared, it is
hand-written — three times in this repo, with three different and mutually inconsistent answers:

| Site | Behavior on an attempted change | Scope |
| ---- | ------------------------------- | ----- |
| `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.ts:58-59` | `delete`s `code` and `applicationId` from the payload — silent | by-id only |
| `backend/src/@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.handler.ts:66` | `400 BadRequestException` naming the field | by-id only |
| `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:71` | `409 ConflictException` (T-18 / PR #119, `BR-IAM-ACCOUNT-002`) | by-id and bulk |

Three semantics, three error codes, two of them not covering the bulk update at all. Every next
field with the same need — external codes, references, any nature discriminator — pays the same
cost again. The debt multiplies per FIELD, not per project.

A second, smaller defect rides along and must be fixed in the same change, because fixing it later
would mean a second migration of the same files. The existing flag is spelled `readonly`, which is
wrong on three counts, all verifiable:

1. The official grammar `aurora-2.0.json` is a **JSON Schema**, and JSON Schema spells the keyword
   `readOnly` (so do OpenAPI and the DOM). The file currently declares `"readonly"` at line 206.
2. Every other multi-word key in the Aurora grammar is camelCase: `maxLength`, `autoIncrement`,
   `defaultValue`, `primaryKey`, `indexName`, `enumOptions`.
3. `readonly` is a TypeScript modifier. In `packages/cli/src` the modifier outnumbers the real
   property accesses by two orders of magnitude, so every search for the flag drowns — and two of
   the nine `.readonly` hits in `packages/cli/src` (`generator/utils/code-gen.ts:105` and `:119`)
   are the TypeScript modifier, not the flag, which is exactly the confusion the rename removes.

## What Changes

### Part A — new property `createOnly: true`

A third writability state, declared in the YAML and honored end to end with no hand-written code.

| Surface | `readOnly: true` (today) | `createOnly: true` (new) |
| ------- | ------------------------ | ------------------------ |
| Create input (GraphQL) + create DTO | excluded | **present** |
| Create-many input + DTO | excluded | **present** |
| Update-by-id input (GraphQL) + DTO | excluded | **excluded** |
| Update-many input (GraphQL) + DTO | excluded | **excluded** |
| Generated form — render / model / validators | absent everywhere | **rendered and validated in `new` mode; `disabled()` in `edit` mode** |
| Generated form — emitted `save` payload | key omitted | **key present in `new` mode, OMITTED in `edit` mode** |
| `*.field-schema.ts` entry | `readOnly: true` | `createOnly: true` |
| Runtime write pipeline | key present → `400`, every operation | key present **in an update** → `400`; in a create → accepted and written |
| Read surfaces (output type, list column, fragment) | unchanged | unchanged |
| Drizzle column | unchanged | unchanged |

- **Runtime enforcement is operation-aware.** `sanitizeRecord` cannot see the operation today, so
  `@ApplySchema` / `@Sanitize` gain an ADDITIVE `operation?: 'create' | 'update'` option
  (default `'create'`, which is byte-for-byte the current behavior for every schema that declares
  no `createOnly` entry). The generator emits the object form with `operation: 'update'` on the
  update-by-id and update-many handlers only.
- **Upsert is refused at generation time, not silently mis-generated.** MEASURED: the generated
  upsert handler types its payload as `Update<Module>ByIdInput`
  (`packages/cli/src/templates/codegen/backend/@app/__module_name__/application/upsert/__bounded_context_name__-upsert-__module_name__.handler.ts.eta:53`). Removing a `createOnly` key from that
  input would leave upsert unable to set the field on the INSERT half of its own operation. Until
  upsert grows a create-shaped input, `catalyst generate` FAILS with an actionable message when an
  aggregate declares `createOnly` and does not list `upsert` in `excludedOperations`
  (`upsert` is an accepted `excludedOperations` value — `packages/cli/src/generator/utils/path-allowed.ts:109`).
- **`readOnly` and `createOnly` on the same property is a load-time error.** The two states are
  mutually exclusive by definition; guessing which one wins would be a silent contract change.
- Unchanged: `createMany` is a create and accepts the key; `getRaw` is read-only;
  `updateAndIncrement` is an internal service with no handler and therefore no decorator.

### Part B — rename `readonly` → `readOnly`, with a compatibility window in TWO layers

- **YAML / CLI loader.** `readOnly` is the canonical spelling. `readonly` is still accepted for the
  whole current major line: the loader normalizes it to `readOnly` in the in-memory model and emits
  ONE deprecation warning naming the file, the property and the remedy. Declaring BOTH spellings on
  one property is a load-time error (never guess). After normalization no other CLI call site reads
  `readonly`, so the flag exists under exactly one name downstream of the loader.
- **`core-back` runtime — the load-bearing half.** The key travels past the YAML: the CLI writes it
  into every generated `*.field-schema.ts`, and the runtime reads it back at
  `sanitize-record.function.ts:86`. Seven `*.field-schema.ts` files in THIS repo alone carry
  `readonly: true` today. If `core-back` read only `readOnly`, every project that upgrades the
  package without regenerating would keep `readonly: true` in its schema files and the guard would
  **stop firing with no error at all** — the field would silently become writable. That is a silent
  loss of a write guard, so `FieldSchemaScalar` gains `readOnly?: boolean` and KEEPS
  `readonly?: boolean` as a `@deprecated` alias. The effective value is
  `field.readOnly ?? field.readonly`, and the first time the alias is used for a given field path
  the runtime emits one deduplicated `console.warn`. Rejecting the old key instead would break
  every un-regenerated consumer at boot; the "reject, never discard" rule (design D14 of
  `non-editable-field-codegen`) governs CLIENT payloads, not schema authoring.
- **When the window closes.** NOT in this change. Both spellings are accepted for the whole
  `@aurorajs.dev/core-back@2.x` line and the current `@aurorajs.dev/catalyst@1.x` line. `readonly`
  is removed in `core-back@3.0.0` and in the next CLI major, as its own change. The removal target
  is written where the next reader will look:
  `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`,
  `.claude/skills/catalyst-schema/types-reference.md`, and the two key descriptions in
  `aurora-2.0.json`.
- This repo's 33 `readonly:` occurrences across `blueprint/**/*.aurora.yaml` are renamed, and the
  `readonly:` key is edited in place in the 7 generated `*.field-schema.ts` files that carry it.
  **No module is regenerated in this change** — see `## Impact`.

### Part C — the official grammar (separate repository, separate PR)

`aurora-2.0.json` lives in `/Users/carlos/Projects/aurora/aurora-json-schema`
(`git@github.com:avvale/aurora-json-schema.git`) and declares `"additionalProperties": false` at
every object level (line 5 and five more). MEASURED: the CLI does NOT load it —
`packages/cli/src/generator/domain/schema-loader.ts` validates required keys, the `front` block and
the property types, and casts unknown keys through. Only editors consume it, through SchemaStore.
So the grammar change is NOT required for the feature to work, but without it an author's editor
flags both `createOnly` and `readOnly` as errors. It is therefore in scope as a SEPARATE branch and
PR in that repository, declared in `tasks.md`, never as a file edit inside this worktree.

### Not in this change (decided)

- **`iam/account` keeps its hand-written guard — COEXISTENCE, no migration, no follow-up task.**
  `BR-IAM-ACCOUNT-002` and its `409` are unchanged. `createOnly` answers with `400` from the
  pipeline; the account rule deliberately answers `409` with a translated message, and it already
  covers the bulk update that `createOnly` would cover too. Converting it would change a documented
  public error code for no gain.
- `hub/app` and `tools/custom-field-definition` / `custom-field-option` likewise keep their
  hand-written guards. Adopting `createOnly` in `hub/app` would additionally turn its **silent
  strip** into a `400` — a real behavior change for its clients that belongs to its own change.
- **BREAKING** on adoption only: for an aggregate that adopts `createOnly`, the key disappears from
  `Update<Module>ByIdInput` / `Update<Modules>Input` and from both update DTOs, and a REST update
  carrying it starts answering `400` where it is silently ignored today. No aggregate in this repo
  adopts the flag in this change, so no public contract changes here.

## Capabilities

### New Capabilities

- `create-only-property-semantics`: the cross-surface contract of the `createOnly: true` flag — what
  the generator emits and does not emit on each surface (create vs update inputs and DTOs, the form
  in `new` vs `edit` mode, the emitted payload, the field-schema entry), the operation-aware runtime
  rejection, the mutual exclusion with `readOnly`, and the generation-time refusal when `upsert` is
  not excluded. Structural sibling of `readonly-property-semantics`.

### Modified Capabilities

- `readonly-property-semantics`: the canonical spelling of the flag becomes `readOnly` in the YAML,
  in the emitted `*.field-schema.ts` entry and in `FieldSchemaScalar`. A compatibility window
  requirement is added: the old `readonly` spelling stays accepted in BOTH layers (CLI loader and
  `core-back` runtime) with a deprecation warning, so no consumer loses the write guard by
  upgrading without regenerating. A mutual-exclusion requirement with `createOnly` is added.
- `schema-pipeline`: `FieldSchemaScalar` gains `createOnly?: boolean` and `readOnly?: boolean` and
  keeps `readonly?: boolean` as a deprecated alias; the existing rejection requirement is restated
  against the effective value; a new requirement makes the rejection operation-aware, and the
  "Decorators surface remains unchanged" requirement is amended for the additive `operation` option
  on `@Sanitize` / `@ApplySchema`.
- `field-schema-generator`: the "Scalar entry emission preserved" requirement lists the canonical
  keys a scalar entry carries. `readonly` becomes `readOnly` and `createOnly` joins the list, both
  emitted only when the property declares them, and never on a `relation` entry.
- `backend-module-generator`: the "Array-form `@ApplySchema` is preserved without `payloadIndex`"
  requirement is narrowed — array form stays the default and `payloadIndex` is still never emitted,
  but an aggregate declaring at least one `createOnly` property emits the object form
  `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })` on its two update
  handlers. A new requirement fixes the create/update asymmetry of the generated write contracts.
- `frontend-module-generator`: the `*-form.component.ts` contract gains the `createOnly` behavior —
  the control is rendered and validated in `new` mode, `disabled()` in `edit` mode, and the key is
  removed from the emitted `save` payload in `edit` mode. MEASURED: the template emits the whole
  model today (`packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:499`),
  and the component already receives the mode (`:321`, `readonly mode = input.required<'new' | 'edit'>()`).

## Business rules affected

- `BR-IAM-ACCOUNT-002` (El tipo de una cuenta no cambia después de crearla) — **mantiene**. The
  decision recorded on T-27 AC #5 is coexistence: the hand-written `409` in
  `iam-update-account-by-id.handler.ts:71` is not replaced, the rule's statement and its error code
  do not change, and no migration task is created. `createOnly` is the declarative mechanism for
  future fields; this rule stays hand-written because it answers `409`, not `400`.
- `BR-IAM-ACCOUNT-003` (Las columnas derivadas de cuenta son de solo lectura para el cliente) —
  **mantiene**. It rests on the `readonly` flag, which this change renames to `readOnly` while
  keeping the old spelling accepted in both layers; the rule's observable behavior is unchanged.
- `BR-HUB-APP-013` (`code` y `applicationId` son inmutables en el update de HubApp: strip
  silencioso) — **mantiene**. `hub/app` does not adopt `createOnly` here. Declared tension, not a
  contradiction: the rule mandates a SILENT strip, while `createOnly` rejects with `400`. A future
  adoption would therefore need this rule derogated and replaced, and that belongs to its own
  change; nothing in this change makes the rule untrue.
- `BR-TOOLS-CUSTOM-FIELD-001` (Una definición de campo personalizado pertenece a un grupo y su key
  es inmutable) — **mantiene**. Keeps its hand-written `400`.
- `BR-TOOLS-CUSTOM-FIELD-005` (El `code` de una opción es inmutable tras la creación) —
  **mantiene**. Keeps its hand-written `400`.

No contradiction detected. No rule asserts that a `createOnly` field exists or that it must be
editable; the three hand-written guards keep their exact current behavior because no aggregate
adopts the flag in this change.

### Nuevas

None. This is a codegen and runtime-contract change: it defines what the generator emits for a YAML
flag, not a domain invariant.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. The seven `*.field-schema.ts` files are edited in place
  (generated files are editable; `.origin` reconciles), and the structural fix goes to the generator
  and to `core-back`, never as a defensive patch in an emitted file.
- `HR-BRIDGES-002` (blocking) — **COMPLY**. It governs
  `backend/src/@app/**/domain/**/*.field-schema.ts`. The edit renames one key inside existing
  scalar entries; no cross-BC port or adapter is created, moved or renamed, and no persistence
  relation changes.
- `HR-BARRELS-002` (blocking) — **COMPLY**. `@bridges/` is not touched.
- `HR-BARRELS-004` (informational) — **COMPLY**. No new import is added anywhere in `backend/src`;
  no deep-path import is introduced.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**. No update handler's delta computation is touched;
  every `Obj.diffAtomic` call stays as it is.
- `HR-FLOWS-001` (blocking) — **COMPLY**. No hand-written protocol flow is created or restructured.
- `HR-ACL-001` (blocking) — **COMPLY**. No `as unknown as` double cast is introduced; the change
  adds no new type surface in `backend/src/@app/**`.
- `HR-MODES-001` (informational) — **COMPLY**, and it is the reason this change is Framework mode:
  the gap would reappear on every aggregate with a create-frozen field, so the fix goes to
  `packages/cli/` and `packages/core-back/`, not into an emitted file.
- `HR-MODULES-001`, `HR-MODGRAPH-001`, `HR-PORTS-001` — do not govern: no `*.module.ts` is created
  or modified and nothing under `@aurora/` is touched.
- `frontend/src/**` — not touched. The frontend work is entirely in the CLI's `.eta` templates; no
  frontend module is regenerated, so `HR-MODES-001` / `HR-CODEGEN-001` do not fire on that path.
- `packages/cli/**`, `packages/core-back/**`, `blueprint/**`, `openspec/**`, `.claude/**` — **no active
  rule governs them**: the catalog's `byPath` globs cover `backend/src/@(api|app|aurora|bridges)/**`
  and `frontend/src/**` only. The bar for `packages/core-back` is its own shared-library bar
  (additive public surface, backward compatible, tested), per design D17 of
  `non-editable-field-codegen`.
- `HR-BARRELS-001`, `HR-BARRELS-003` and `HR-BRIDGES-001` appear in `byPath` for the touched paths
  but are `derogated`; only active rules govern.

No `blocking` rule is VIOLATED — no halt.

## Impact

- **`packages/cli` — the core of the change.**
  - `src/generator/domain/model.ts`: `Property.readonly` → `Property.readOnly`, plus
    `Property.createOnly`. `FieldSchemaEntry`'s scalar variant (`property-mappers.ts:504`) gains the
    same two keys.
  - `src/generator/domain/schema-loader.ts`: normalization of the deprecated `readonly` spelling,
    the both-spellings error, the `readOnly` + `createOnly` mutual-exclusion error, and the
    `createOnly` + non-excluded `upsert` refusal.
  - `src/generator/domain/property-predicates.ts`: `isReadonly` renamed to `isReadOnly`; new
    `isCreateOnly`.
  - `src/generator/domain/property-mappers.ts`: `isAllowProperty` gains `allowCreateOnly`
    (`:471` sibling); `makeScalarEntry` (`:700`) emits `createOnly`.
  - `src/generator/domain/property-validators.ts` (`:33`, `:84`) and
    `src/generator/domain/property-filters.ts` (`:433`, `:488`): the `readOnly` rename only —
    a `createOnly` property IS rendered and IS validated.
  - `src/sheets/domain/types.ts` (`:63`) and `src/sheets/transformers/property-transformer.ts`
    (`:101`, `:133`): the round trip to and from sheets carries both flags under the new names.
  - Templates: the three GraphQL input blocks
    (`backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`
    lines 140 / 165 / 190) and the three write DTOs pass `allowCreateOnly: false` on the two UPDATE
    blocks only; `.../domain/…field-schema.ts.eta:43` emits the two keys; the two update handler
    templates emit the object-form `@ApplySchema`;
    `frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` gains the
    `disabled()` statement and the `edit`-mode payload exclusion (`:445-460`, `:499`).
  - `partials/form/field-label.eta:5,29` and `partials/fields/enum-field.eta:18`: the required
    predicate is renamed to `!property.readOnly` and is NOT extended with `createOnly` (a
    `createOnly` field is genuinely required at create time).
  - Tests: `packages/cli/test/codegen/{backend,frontend}/` and `test/generator/domain/`. Runner
    `pnpm cli:test`. TDD mandatory.
- **`packages/core-back` (published as `@aurorajs.dev/core-back`, currently `2.4.0` → `2.5.0`).**
  Public surface, additive: `shared/type-handler.types.ts` (`FieldSchemaScalar.readOnly?`,
  `.createOnly?`, `readonly?` kept as `@deprecated`, plus the rejection-message helper for the
  update case), `functions/sanitize-record.function.ts:86` (effective-value read + operation gate),
  `decorators/sanitize.decorator.ts` and `decorators/apply-schema.decorator.ts` (the `operation`
  option), and `modules/type-handlers/TYPE-HANDLERS.md`. Runner `pnpm core:test`.
  `packages/cli/src/templates/backend/application/package.json:32` raises its declared floor from
  `^2.4.0` to `^2.5.0`.
  **RELEASE ACTION FOR THE USER, NOT FOR THIS CHANGE**: raising that floor is only a valid contract
  once `@aurorajs.dev/core-back@2.5.0` is actually published. Until then a freshly scaffolded
  project cannot resolve the dependency.
- **This repo's schemas**: 33 `readonly:` occurrences across `blueprint/**/*.aurora.yaml` renamed to
  `readOnly:`.
- **This repo's generated code**: the `readonly:` key is renamed in place in the 7
  `*.field-schema.ts` files that carry it (`production-planning/production-order-{header,position}`,
  `biller/{charge,billing-run,billing-run-stage,invoice}`, `iam/account`). **No module is
  regenerated**: a regen of seven modules is a blast radius this change does not need, it overlaps
  T-21's in-flight regeneration, and the point of the compatibility window is precisely that an
  un-regenerated consumer keeps working. Nothing else under `backend/src` or `frontend/src` changes.
- **Documentation**: `.claude/skills/catalyst-schema/types-reference.md` (both flags documented side
  by side, with what belongs in `createOnly` and what does NOT), a pointer replacing the long
  `readonly` block in `.claude/skills/catalyst-schema/SKILL.md`, and
  `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`. Editing any `SKILL.md` requires
  `catalyst-update-skill-registry` afterwards.
- **Separate repository**: a branch and a PR in `aurora-json-schema` adding `createOnly`, renaming
  `readonly` to `readOnly` while keeping the old key accepted and marked deprecated, plus positive
  and negative fixtures. Publishing to SchemaStore is a further, separate step.
- **Template-drift mirror**: touching `backend/**` and `.claude/**` trips `cli-template-drift-check`;
  the mirror is regenerated with `node scripts/packager/publish.mjs` before pushing.
- **Not impacted**: the 16 type handlers, `formatRecordInPlace` and every read surface; the backend
  cascade writes (they call the SERVICE, which carries no decorator); the internal service payload
  types emitted for `readOnly` aggregates (a `createOnly` field stays in the create input, so it
  needs no widening on the create shape, and the update shapes are governed by the existing
  `readOnly` mechanism); the Drizzle columns and every migration.
