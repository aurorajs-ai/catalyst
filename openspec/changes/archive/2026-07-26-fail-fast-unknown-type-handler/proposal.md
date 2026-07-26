## Why

`sanitizeRecord` and `formatRecordInPlace` both treat "no entry for this `type` in `typeHandlers`"
as "nothing to do": `if (!handler) continue;` (sanitize) and `if (!handler?.format) continue;`
(format). Any field whose declared `type` drifts from the registry — a typo, a half-wired type, or
(the concrete case that surfaced this) `aurora-catalyst-cli`'s dead `type: encrypted` — flows
through the pipeline **untouched**: no validation, no sanitize transform, no format masking. The
type name can promise security (`encrypted`) while the runtime delivers a silent no-op that stores
plaintext. This is the counterpart change to `aurora-catalyst-cli`'s
`retire-encrypted-type-and-fail-fast-unknown-types` (see its `briefings/aurora-core-back.md`), which
retires `encrypted` from the CLI's type vocabulary.

A first pass at this guard (accumulate into `sanitizeRecord`'s existing `errorSink` → 400, throw a
plain `Error` in `formatRecordInPlace`, gate the check on payload presence like the surrounding
loop) went through `/code-review` and came back with 5 findings, all addressed here:

1. **400 vs. 500 divergence + an opaque plain `Error`.** An unregistered type is a SERVER
   configuration bug (the schema itself is wrong), never the caller's fault. Reporting it as a 400
   `BadRequestException` blames the client and lets client-facing error-toast pipelines treat it as
   "fix your input and resend" — it isn't. `formatRecordInPlace`'s plain `Error` was also
   inconsistent with the exception vocabulary the rest of the module uses.
2. **The guard was presence-gated.** Both functions skip a field entirely when it is absent from
   the payload/record (`if (!(field.name in result)) continue;`, ahead of the type-handler lookup).
   A type drift on a field the caller happens not to send would never be caught — the exact
   blind spot that let `encrypted` go unnoticed on reads that simply omitted it.
3. **`format`'s error message lost the nested path.** `sanitizeRecord` already names nested fields
   with a dot-path (`user.rememberToken`); the first pass of `formatRecordInPlace` did not thread an
   equivalent prefix, so a nested drift was reported by its bare, ambiguous local name.
4. **Incomplete vocabulary (CRITICAL).** `float`, `blob`, `blob.tiny`, `blob.medium`, and
   `blob.long` are legal values of aurora-2.0.json's `type` enum with **zero entries** in
   `typeHandlers`. Shipping the fail-fast guard without registering them would have bricked any
   (currently nonexistent, but legal) schema declaring one of these five types.
5. **`manyToMany` is correctly NOT registered** — it never reaches a `FieldSchema` entry as a
   literal `type` (the CLI always resolves it to `{ type: 'relation', ... }`) — but that needed to be
   verified and documented, not left as an unexplained absence.

## What Changes

- **Unified 500 semantics.** `sanitizeRecord` no longer accumulates the unregistered-type message
  into `errorSink`; both `sanitizeRecord` and `formatRecordInPlace` throw the SAME
  `InternalServerErrorException` (message built by the shared `buildUnregisteredTypeErrorMessage`
  helper), naming the field's dot-path, the offending `type`, and the full registered-type list.
  `errorSink` stays reserved for genuine per-record client validation failures
  (`BadRequestException`) — a different failure class.
- **Schema-level coverage, independent of any payload.** New
  `shared/assert-schema-coverage.function.ts::assertSchemaCoverage(schema, pathPrefix)` walks the
  ENTIRE schema declaration (recursing into every relation's `target()`) regardless of which keys a
  given record/payload actually carries, and throws immediately for any scalar entry whose `type`
  has no handler. Called at the top of both `sanitizeRecord` and `formatRecordInPlace`. Memoized by
  schema array reference (`WeakSet`) so the full walk runs once per distinct `FieldSchema`, not once
  per request; a separate per-call `WeakSet` breaks cycles from bidirectional relation thunks
  (A → B → A). The per-field `if (!handler) …` checks inside both loops are now unreachable
  defensive guards (TS narrowing only) — the schema is guaranteed valid by the time the loop runs.
- **Dot-path threading in `formatRecordInPlace`.** Gained a `pathPrefix` parameter, mirroring
  `sanitizeRecord`'s existing one: `''` at the root, the parent's dot-path for a `cardinality: 'one'`
  relation, `${fieldPath}[${index}]` for `cardinality: 'many'`. Used both in the fail-fast message
  and as `options.fieldName` passed to a registered handler's `format()`.
- **Vocabulary completed.** New `FloatTypeHandler` (mirrors `DecimalTypeHandler.validate` minus the
  `decimals` precision/scale check — `float` has no such option) and `BlobTypeHandler` (one shared
  instance registered under all four size-variant keys — `blob`, `blob.tiny`, `blob.medium`,
  `blob.long` — validating a minimal string-or-Buffer shape, deliberately no `sanitize`/`format`: a
  binary payload persists and reads back byte-for-byte untouched). `typeHandlers` grows from 18 to
  23 entries. `manyToMany` and `relationship` remain unregistered, now documented in
  `type-handler.mapper.ts` and `TYPE-HANDLERS.md` as intentional (never emitted as a literal
  field-schema `type` — the CLI resolves both to `{ type: 'relation', ... }`).
- Both functions keep their existing `relation` special-case (`isFieldSchemaRelation`) **before**
  the `typeHandlers[...]` lookup, untouched — a `type: 'relation'` entry never reaches the new
  fail-fast path, in `assertSchemaCoverage` either.
- `TYPE-HANDLERS.md` documents the corrected fail-fast contract, the vocabulary table addition, and
  the `manyToMany`/`relationship` rationale.

No breaking changes for any schema in current use: a census of the field-schemas the CLI emits for
the consumer shows every scalar `type` is one of the (now 23) registered handlers (plus `relation`,
special-cased) — this guard changes no current behavior, it only converts future drift into an
error and closes the vocabulary gap that would otherwise have made the guard itself a footgun.

## Capabilities

### Modified Capabilities

- `schema-pipeline`: `sanitizeRecord` and `formatRecordInPlace` SHALL fail fast with an
  `InternalServerErrorException` — independent of any request payload, via a schema-level coverage
  walk — when a field's `type` has no entry in `typeHandlers`, instead of silently skipping it. The
  existing "handler present but no `format` method" skip and the `relation` recursion are
  unaffected. `typeHandlers` SHALL register `float` and all four `blob` size variants.

## Impact

- **New source**: `src/modules/type-handlers/shared/assert-schema-coverage.function.ts`,
  `src/modules/type-handlers/handlers/float.type-handler.ts`,
  `src/modules/type-handlers/handlers/blob.type-handler.ts` (+ colocated spec files).
- **Edited source**: `src/modules/type-handlers/functions/sanitize-record.function.ts`,
  `src/modules/type-handlers/functions/format-record.functions.ts`,
  `src/modules/type-handlers/shared/type-handler.mapper.ts`, `src/modules/type-handlers/index.ts`
  (barrel exports for the two new handlers).
- **Tests**: `sanitize-record.function.spec.ts` and `format-record.functions.spec.ts` gain
  "unregistered type — fail-fast", "newly registered pass-through types", and (format only)
  "fieldName dot-path propagation" blocks.
- **Docs**: `TYPE-HANDLERS.md`.
- **Counterpart change**: `aurora-catalyst-cli`'s `retire-encrypted-type-and-fail-fast-unknown-types`
  retires `type: encrypted` from the generator's vocabulary and json-schema enum. Both changes are
  applied together; this one ships first (D5 in the CLI's `design.md`) so that once `encrypted` is
  gone, any stray unregistered type is already caught.
- **Release note**: `npm publish` of `@aurorajs.dev/core-back` remains pending (same open item
  tracked for prior core-back changes). The backend consumes this repo via `link:`, so the guard is
  live for local verification without publishing.
