## 1. First pass — Test-first (RED → GREEN)

- [x] 1.1 (RED) Added an "unregistered type — fail-fast" block to
      `sanitize-record.function.spec.ts` and `format-record.functions.spec.ts` (invented
      `type: 'encrypted'`/`'nonsense'`), plus a relation-entry and no-`format` regression. Confirmed
      6 new tests FAIL against today's silent `continue`, 35 pre-existing tests pass.
- [x] 1.2 (GREEN) `sanitize-record.function.ts` (≈L68–69): accumulated the message into `errorSink`
      → root `BadRequestException`. `format-record.functions.ts` (≈L58–59): threw a plain `Error`.
      41/41 scoped tests passed.
- [x] 1.3 `/code-review` (effort high) on this first pass returned 5 findings — see section 2.

## 2. Second pass — apply all 5 code-review findings (RED → GREEN per behavioral finding)

- [x] 2.1 **(RED) Finding 1 — 400 vs. 500 divergence + opaque plain `Error`.** Rewrote the
      "unregistered type" test blocks in both spec files to expect `InternalServerErrorException`
      (not `BadRequestException`) from BOTH `sanitizeRecord` and `formatRecordInPlace`. Confirmed
      RED against the first-pass implementation.
- [x] 2.2 **(RED) Finding 2 — guard not presence-gated.** Added a test per function: a schema with a
      drifted field ABSENT from the payload/record still throws. Confirmed RED (the presence check
      `if (!(field.name in result)) continue;` skipped the field entirely, no throw).
- [x] 2.3 **(RED) Finding 3 — format loses the nested dot-path.** Added a probe-handler test proving
      `options.fieldName` passed to a REGISTERED handler's `format()` carries the full dot-path,
      including the array index for a `cardinality: 'many'` relation (`roles[0].ts`, `roles[1].ts`).
      Confirmed RED (format's loop only ever used the bare `field.name`).
- [x] 2.4 **(RED) Finding 4 — incomplete vocabulary (CRITICAL).** Added colocated
      `float.type-handler.spec.ts` / `blob.type-handler.spec.ts` plus "newly registered pass-through
      types" blocks in both pipeline spec files (float and all 4 blob variants sanitize/format
      verbatim, no throw). Confirmed RED (module doesn't exist / types unregistered → would have
      thrown once the fail-fast guard existed).
- [x] 2.5 (GREEN) Added `assertSchemaCoverage` (`shared/assert-schema-coverage.function.ts`):
      walks the full schema (recursing into every relation `target()`) independent of any
      payload/record, throws `InternalServerErrorException` via the shared
      `buildUnregisteredTypeErrorMessage` helper. Memoized by schema array reference (`WeakSet`
      `confirmed`, persists across calls) with a separate per-call `WeakSet` (`visiting`) to break
      bidirectional-thunk cycles. Called at the top of `sanitizeRecord` and (new) at the top of
      `formatRecordInPlace`.
- [x] 2.6 (GREEN) `sanitizeRecord`: removed the `errorSink` push for unregistered types (that channel
      is reserved for client validation failures now that config errors are handled upstream by
      `assertSchemaCoverage`); the per-field `if (!handler) continue;` is now an unreachable,
      defensive TS-narrowing guard.
- [x] 2.7 (GREEN) `formatRecordInPlace`: added a `pathPrefix` parameter (mirrors `sanitizeRecord`'s),
      threaded through both cardinality branches (`fieldPath` for `'one'`, `${fieldPath}[${index}]`
      for `'many'`); used as `options.fieldName` for the registered-handler `format()` call. Removed
      the direct `throw new Error(...)` for the absent-handler case (now unreachable, same defensive
      guard as sanitize) — `assertSchemaCoverage` at the top of the function handles it.
- [x] 2.8 (GREEN) Fixed a test bug caught while implementing: an "array index in the unregistered-type
      message" test initially expected `roles[0].weird`, but `assertSchemaCoverage`'s own traversal is
      schema-structural (no runtime array index) — it reports `roles.weird`. Replaced with the
      probe-based `options.fieldName` test (2.3) which correctly exercises the record-driven,
      index-aware path; added a code comment explaining the distinction.
- [x] 2.9 (GREEN) New `FloatTypeHandler` (`handlers/float.type-handler.ts`) mirroring
      `DecimalTypeHandler.validate` minus the `decimals` precision/scale check. New `BlobTypeHandler`
      (`handlers/blob.type-handler.ts`): validates string-or-Buffer, no `sanitize`/`format`.
      Registered in `type-handler.mapper.ts`: `float`, and `blob`/`blob.tiny`/`blob.medium`/`blob.long`
      all pointing at the SAME `BlobTypeHandler` instance (18 → 23 entries). Re-exported both from
      `index.ts`. Documented why `manyToMany`/`relationship` stay unregistered (resolved to
      `type: 'relation'` at CLI generation time, never a literal field-schema `type`) as a comment in
      `type-handler.mapper.ts`.
- [x] 2.10 Ran the 2 scoped spec files + the 2 new colocated handler specs — all green.

## 3. Docs

- [x] 3.1 Rewrote the "Unregistered type" section of `TYPE-HANDLERS.md`: `InternalServerErrorException`
      in both directions, presence-independent `assertSchemaCoverage`, dot-path/array-index threading
      in format. Added `float` and `blob*` rows to the "Available handlers" table. Added a note
      explaining `manyToMany`/`relationship` are intentionally absent (never a literal field-schema
      `type`).

## 4. Verification

- [x] 4.1 `pnpm exec jest --testPathPatterns="modules/type-handlers" --no-coverage` green (8 suites /
      104 tests, up from 6/73 after the first pass).
- [x] 4.2 Full `pnpm test` green (52 suites / 732 tests).
- [x] 4.3 `pnpm run build` (`rimraf dist && tsc`) green; verified `dist/modules/type-handlers/handlers/`
      contains `float.type-handler.js` and `blob.type-handler.js`, and
      `dist/modules/type-handlers/shared/assert-schema-coverage.function.js` exists. The backend
      consumes this repo via `link:`, so the guard is live for local verification without publishing.
- [x] 4.4 `openspec validate fail-fast-unknown-type-handler --strict` green.

## 5. Release ordering (counterpart gate)

- [ ] 5.1 Publish a `@aurorajs.dev/core-back` release exposing this guard BEFORE (or alongside) the
      `aurora-catalyst-cli` change `retire-encrypted-type-and-fail-fast-unknown-types` is released —
      same open item already tracked for prior core-back changes. `link:` makes the guard visible
      to the backend for local verification without publishing. Do not block on it.
- [x] 5.2 Archive this change once the CLI's counterpart change is also applied (per the CLI's
      `tasks.md` ordering) — NOT part of this change's scope. Done 2026-07-26: archived alongside
      the sibling CLI change `retire-encrypted-type-and-fail-fast-unknown-types`, applied in
      parallel in `aurora-catalyst-cli`.
