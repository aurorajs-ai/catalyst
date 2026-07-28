# Archive Memo — fail-fast-unknown-type-handler

**Archived:** 2026-07-26
**Capability:** schema-pipeline

## What this change did

Made the schema-pipeline (`sanitizeRecord` / `formatRecordInPlace`) fail fast on any
`field.type` that has no entry in the `typeHandlers` registry, instead of silently
skipping the field. Three requirement changes landed in
`openspec/specs/schema-pipeline/spec.md`:

1. **ADDED — "Unregistered type is a fail-fast server error, independent of payload".**
   An unregistered `type` is now treated as a SERVER configuration error, not a client
   error: both `sanitizeRecord` and `formatRecordInPlace` throw the same
   `InternalServerErrorException` (500), built by a shared
   `buildUnregisteredTypeErrorMessage` helper that names the field (dot-path, with array
   index for `cardinality: 'many'`), the offending `type`, and the full list of
   registered types. This error does NOT flow through `errorSink` (that channel stays
   reserved for client-side `handler.validate()` failures aggregated into a single 400).
   The guard is payload-independent: a new `assertSchemaCoverage` helper walks the
   COMPLETE schema declaration (recursing into every relation's `target()`) before the
   payload/record-dependent loop runs, so a drifted field is caught even when the
   specific payload/record doesn't include it. It's memoized per schema-array reference
   (via `WeakSet`) so the full walk happens once per distinct schema, not once per
   request. `type: 'relation'` entries are exempt — both the sanitize/format functions
   and `assertSchemaCoverage` resolve `isFieldSchemaRelation` and recurse before ever
   reaching the `typeHandlers` lookup.

2. **ADDED — "`float` and `blob` type handlers — complete public vocabulary coverage".**
   Registered `float` (`FloatTypeHandler`, mirrors `DecimalTypeHandler.validate` minus
   precision/scale) and four blob variants — `blob`, `blob.tiny`, `blob.medium`,
   `blob.long` — all pointing at one shared `BlobTypeHandler` instance (accepts
   `string`/`Buffer`, no `sanitize`/`format`, pure pass-through). This closes the gap in
   public `type` vocabulary (aurora-2.0.json) that the new fail-fast guard would
   otherwise have turned into a hard error for any schema legally using one of these
   five types. `manyToMany` and `relationship` deliberately remain unregistered — the
   CLI never emits them as a literal `FieldSchema.type`; both resolve at generation time
   to a `{ type: 'relation', ... }` entry, intercepted by `isFieldSchemaRelation` before
   the registry is ever consulted.

3. **MODIFIED — "Recursive format pipeline".** `formatRecordInPlace` now accepts a
   `pathPrefix: string` parameter (default `''`), mirroring `sanitizeRecord`'s existing
   path-tracking parameter — `''` at the root call, the parent's dot-path for a
   `cardinality: 'one'` relation, `${fieldPath}[${index}]` per element for
   `cardinality: 'many'`. This prefix is passed as `options.fieldName` to
   `handler.format()` for scalar entries, so a handler (or any caller inspecting
   `options.fieldName`) receives the full path, not just the local field name. The
   requirement also documents the per-field guard split: a completely absent handler is
   now unreachable in practice (caught upstream by `assertSchemaCoverage`) and is kept
   only as a defensive TS-narrowing check; a handler that exists but doesn't define
   `format` (e.g. `varchar`) is still skipped without throwing — that's a legitimate
   handler shape, not type drift.

## Merge into canonical spec

Both ADDED requirements and the MODIFIED requirement were merged into
`openspec/specs/schema-pipeline/spec.md` by rewriting content in place (not
appended blindly):

- The fail-fast requirement was inserted after "Recursive sanitize pipeline with
  path-aware errors" and before "Timezone propagation through nested recursion" — it
  governs both sanitize and format, so it sits right after both pipelines are
  established.
- The `float`/`blob` requirement was inserted immediately before the existing `secret`
  type handler requirement, grouping it with the other type-handler-registry additions
  at the end of the spec.
- The "Recursive format pipeline" requirement's body and scenario list were replaced
  in place with the delta's updated text (added the `pathPrefix` paragraph and the two
  new scenarios: "Handler without a format method is skipped, not treated as
  unregistered" and "options.fieldName carries the full dot-path...").

## Open item — NOT a blocker for this archive

Task 5.1 (publish a `@aurorajs.dev/core-back` release exposing this guard) remains
**open by design** and was left unchecked in `tasks.md`. The backend currently consumes
this package via `link:`, so the guard is already live for local verification without
publishing — there is no functional blocker.

**There are currently THREE OpenSpec changes waiting on that same npm publish
milestone:**

1. `fail-fast-unknown-type-handler` (this change)
2. an i18n-related change
3. a secret-related change

Whoever eventually performs the `@aurorajs.dev/core-back` publish should batch and
verify all three before/alongside cutting the release, rather than publishing for just
one of them.
