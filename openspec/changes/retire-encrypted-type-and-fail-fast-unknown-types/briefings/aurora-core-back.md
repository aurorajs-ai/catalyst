# Briefing — `aurora-core-back`: fail-fast on types without a handler

Repo: `/Users/carlos/Projects/aurora/aurora-core-back`. This pipeline guard is authored in core-back via its **own** lightweight openspec change (mirror the shape of `openspec/changes/2026-07-26-add-secret-type-handler`), deltaing the existing `schema-pipeline` capability — NOT in the CLI change. The CLI retirement of `encrypted` and this guard are applied together (see the CLI change's `tasks.md`).

## What to build

Make the schema pipeline **fail loud** when a field declares a `type` that has no entry in `typeHandlers`, instead of silently skipping it. Today an unregistered type is a no-op: the value is stored unvalidated and returned unformatted. That is exactly how `type: encrypted` stored plaintext under a security-sounding name. Any future enum↔registry drift would fail the same way — invisibly. This guard converts that class of drift into an actionable error.

### File: `src/modules/type-handlers/functions/sanitize-record.function.ts`

Current guard (≈L68–69):

```ts
const handler = typeHandlers[field.type];
if (!handler) continue;
```

Change `if (!handler) continue;` to **throw** a clear, actionable error naming the field, its type, and the registered types. Suggested message shape:

```
No type handler registered for type "<field.type>" on field "<fieldPath>".
Registered types: <Object.keys(typeHandlers).join(', ')>.
```

Use `fieldPath` (already computed above the guard, dot-path aware) as the field name so nested errors point precisely. Throwing here surfaces through the same root `BadRequestException` accumulation path the function already uses for validation errors — decide during apply whether to push into `errorSink` (accumulate) or throw immediately; a thrown `Error`/`BadRequestException` naming the field is acceptable since unregistered-type is a developer/config error, not a per-record validation failure. Keep it consistent with how the file already raises.

### File: `src/modules/type-handlers/functions/format-record.functions.ts`

Current guard (≈L58–59):

```ts
const handler = typeHandlers[field.type];
if (!handler?.format) continue;
```

Split this guard into two cases:

```ts
const handler = typeHandlers[field.type];
if (!handler) throw /* same actionable error as sanitize */;
if (!handler.format) continue;   // legitimate: handler exists but is validate/sanitize-only
```

**Preserve the skip for the second case.** A handler with no `format` method is a valid shape (a write-only or validate-only handler), NOT drift — those must still be skipped on read, exactly as today. Only the fully-absent handler is an error.

### Relation entries — DO NOT touch

Both functions special-case `isFieldSchemaRelation(field)` and `continue` **before** the `typeHandlers[...]` lookup (`sanitize-record.function.ts` ≈L39; `format-record.functions.ts` ≈L37). A `type: 'relation'` entry never reaches the new throw. No change needed there; confirm the throw sits AFTER the relation branch.

## Tests (jest — core-back runs `pnpm test`)

TDD: write the RED tests FIRST, see them fail, then implement. Add to (or alongside) `sanitize-record.function.spec.ts` and `format-record.functions.spec.ts`:

- **`sanitizeRecord`:** a field-schema whose scalar entry has an **invented** `type` (e.g. `type: 'encrypted'` or `'nonsense'`) NOT in `typeHandlers`, with a matching key in the payload → asserts the call **throws**, and the error message contains the field name AND the offending type. (RED against today's silent `continue`.)
- **`formatRecordInPlace` / `formatRecord`:** same invented-type schema → asserts throw with the actionable message.
- **`formatRecordInPlace` regression:** a handler that exists but has no `format` (or simulate one) → asserts the field is **skipped**, not thrown (guards the preserved second case).
- **Relation regression:** a schema with a `type: 'relation'` entry → asserts NO throw (relation special-case still short-circuits before the lookup).

## Spec delta

Delta the existing `schema-pipeline` capability (`openspec/specs/schema-pipeline/spec.md`) with an ADDED requirement, e.g. "Unregistered type is a fail-fast error, not a silent skip", plus a MODIFIED note on the format-pipeline requirement clarifying the two-case guard (absent handler → throw; handler-without-`format` → skip). Keep the relation-recursion requirements unchanged. Validate with `openspec validate <change> --strict`.

## Zero-risk evidence & consumption

- A census of the field-schemas the CLI emits for the consumer shows every scalar `type` is one of the 17 registered handlers (plus `relation`, special-cased). No orphan type exists today, so this guard changes NO current behavior — it only closes the door on drift and on the now-retired `encrypted`.
- The backend consumes core-back via `link:` — the guard is live for local verification the moment it is built, no publish required.
- **`npm publish` of `aurora-core-back` remains pending** (same open item already tracked for prior core-back changes). Note it; do not block on it.
- **Legacy `src/domain/value-objects/encrypted.value-object.ts` is OUT of scope** — it is unrelated to the type-handler pipeline. Do not touch or retire it.
