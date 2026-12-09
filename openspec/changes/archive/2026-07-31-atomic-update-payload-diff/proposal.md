## Why

`Obj.diff` builds a **structural** diff: it recurses into nested values and, for arrays, emits only the changed indices — leaving the unchanged ones unset, i.e. a genuine JS sparse array. That is deliberate: the JSDoc says "Array indices are preserved in the output to keep positional context", and `obj.spec.ts:307` pins it with `expect(result.items[0]).toBeUndefined()`.

The problem is not the function. It is that **every generated update handler uses that structural diff as its database write payload**, and in Aurora one aggregate property maps to one column. A partial array or a partial object is not a valid new value for a column that stores the whole thing — it silently replaces it.

This has already caused data loss twice, and each time it was patched locally instead of upstream:

- **Embedded i18n maps (jsonb)** — the generator carries `i18nRecomputeIncludeMap`, whose own comment reads: *"`Obj.diff(payload, entity)` recurses into nested objects, so for an embedded i18n map it returns ONLY the changed keys — and that partial object then REPLACES the whole jsonb column on persist, silently dropping every unchanged locale"* — flagged as a **live data-loss bug, reproduced against a real consumer, 2026-07-19**.
- **`entityTypes` (varchar[] GIN)** — adding an entity type to a custom-field group persisted `[<hole>, 'IamAccount']`, dropping the entry that was already there. Patched by hand in the `tools` update handlers.

Two patches, two places, one cause. The next array or jsonb field added to any aggregate walks into the same trap, and the failure mode is silent data loss rather than an error.

The fix belongs upstream: a function whose contract IS "compute an update payload", so handlers stop needing per-field escape hatches.

## What Changes

- **NEW function in `@aurorajs.dev/core-back`** (`Obj`, alongside `diff`): a **shallow diff with deep comparison**. It compares each TOP-LEVEL key with deep equality and, when a key differs, emits its **complete new value verbatim**. No recursion into the value. Arrays and plain objects are therefore atomic — exactly matching "one property, one column".
- **`Obj.diff` is NOT modified.** Its structural/positional semantics stay as documented, tested and published. This change only stops using it for the wrong job. **No breaking change** for any consumer of the published package.
- **Codegen template switched**: the generated update-by-id handler calls the new function instead of `Obj.diff`. Of the 87 `Obj.diff` call sites in `backend/src`, exactly one is hand-written — `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:67`, a change-detection use (`BR-IAM-ACCOUNT-001`) intentionally not migrated by this change (see below). Every other call site is in a generated handler, so the fix reaches every one of them on regeneration, without a hand migration.
- **`i18nRecomputeIncludeMap` retired**: the generator's jsonb-map override exists only to undo `Obj.diff`'s recursion. With the new function the map is already emitted whole, so the flag and its branch come out of `partials/i18n-recompute.eta`. The per-field presence guard and the `translatedLocales` AND-gate are SEPARATE business logic and stay.
- **Hand-written escape hatches removed**: the `entityTypes` override in `tools-update-custom-field-group-by-id.handler.ts` and the equivalent guards that only existed to bypass the diff.
- **NEW harness rule**: an update payload is computed with the new function, never with `Obj.diff`. This is the constraint that stops the trap being re-dug — the failure is silent, so a reviewer cannot be expected to catch it by reading a diff.

## Capabilities

### New Capabilities

- `update-payload-diff`: the contract of the payload-diff function — shallow emission with deep comparison, atomicity of arrays and objects, treatment of absent vs `undefined` keys, and the invariants that existing masked-field guards depend on.

### Modified Capabilities

- `backend-module-generator`: the generated update-by-id handler computes its persistence delta with the payload-diff function instead of `Obj.diff`, and the embedded-i18n recompute no longer needs to override the raw map to undo a corrupted partial.

## Business rules affected

Four rules in three other bounded contexts depend on `Obj.diff` semantics. None contradicts this change, but three impose invariants the new function MUST preserve — they were found by the mandatory catalog conflict-detection pass and are the reason this section is long.

- **BR-OAUTH-APPLICATION-001** (`o-auth/application`) — `mantiene`, and it is the **hardest constraint**. Its glossary defines `Obj.diff` and case 3 depends on it as a security guard: an update that omits `secret` carries the `@Format`-masked value, and the diff must NOT emit that key, or the bcrypt hash would be overwritten with the mask. The new function MUST reproduce this exactly (a key absent from the payload is never emitted). This must be covered by an explicit test, not assumed.
- **BR-HUB-APP-013** (`hub/app`) — `mantiene`. `code` and `applicationId` are `delete`d from the payload BEFORE the diff, so they are already absent when it runs; shallow-vs-recursive does not affect that. Its `### Implementa` and test names cite `Obj.diff` by name and by line, so a post-archive pointer/wording refresh is scheduled. Rule body unchanged.
- **BR-BPP-003** (`business-partner-portal/partner-contact`) — `mantiene`. Same shape: the transient `password` is stripped before the diff. Its `### Implementa` cites the strip "antes del `Obj.diff`" — wording refresh only.
- **BR-IAM-ACCOUNT-001** (`iam/account`) — `mantiene`. Uses `Obj.diff` for **change detection**, not as a payload, and its glossary already documents the asymmetry it compensates for. That call site is NOT migrated by this change.
- **BR-TOOLS-CUSTOM-FIELD-004** (`tools/custom-field`) — `mantiene`. Removing the hand-written `entityTypes` escape hatch must leave behavior identical: the array is still persisted whole, now by the function instead of by a local override. The existing regression test is the guard.

No derogations. No new business rules (`Nuevas`: none) — the invariant being crystallized is architectural, so it becomes a harness rule instead.

## Harness rules applicable

- **HR-CODEGEN-001** (`blocking`, `backend/src/@app/**`, `backend/src/@api/**`) — **COMPLY**. The touched backend handlers carry `@aurora-catalyst-generated`; they are edited in place (the sanctioned path) and the durable fix lands in the template that regenerates them, so the edit does not drift back.
- **HR-MODES-001** (`informational`, `backend/src/@app/**`) — **COMPLY**. This is Framework-mode work by definition: it changes `packages/core-back` and the codegen templates so consumers stop hand-writing the workaround.
- **HR-BARRELS-001 / HR-BARRELS-002** (`informational` / `blocking`, `backend/src/@app/**`) — **COMPLY**. The new function is exported through `core-back`'s existing public barrel (`src/index.ts`); handlers keep importing from `@aurorajs.dev/core-back`, no deep paths.
- **HR-ACL-001** (`blocking`, `backend/src/@app/**`) — **COMPLY**. No new cross-BC types, no double casts; the function is generic over the payload type.
- **HR-FLOWS-001** (`blocking`, `backend/src/@app/**`, `backend/src/@api/**`) — **COMPLY**. No transport or dispatch surface is touched.
- **HR-BRIDGES-001, HR-PORTS-001, HR-MODGRAPH-001, HR-MODULES-001** — **N/A**. No file under `@bridges/`, `@aurora/`, the authentication module graph, or an `@api/**/*.module.ts` is touched.

This change ADDS a new harness rule (payload diffs never use `Obj.diff`). Harness rules are stable constraints authored directly in `blueprint/harness-rules/`, not crystallized post-archive like business rules, so it is declared here as part of the work rather than in a `Nuevas` subsection.

## Impact

- **`packages/core-back`**: new static method on `Obj` + its spec. `Obj.diff` untouched. Published package — additive only, no version-breaking change.
- **`packages/cli`**: `codegen/backend/@app/__module_name__/application/update/*-update-*-by-id.handler.ts.eta` swaps the call; `partials/i18n-recompute.eta` loses the `i18nRecomputeIncludeMap` flag and its branch. Generator tests must follow. Framework mode only.
- **`backend/src`**: the escape hatches in `tools/custom-field-*` update handlers come out. All other generated handlers pick the fix up on their next `catalyst generate` — this change does NOT mass-regenerate, so the 87 handlers converge at each module's own pace.
- **`blueprint/harness-rules/`**: one new rule + `pnpm hr:generate`.
- **Audit item, not a mechanical swap**: `iam-update-account-by-id.handler.ts` diffs an enriched payload against an entity fetched **with its `user` relation**, then updates the user separately. Under shallow semantics a nested `user` in the payload would be emitted whole into the account row's delta. This call site must be inspected before the template swap is assumed safe for it — it is the one place where dropping the recursion is not obviously equivalent.
- **CLI scaffold mirror**: any change under `blueprint/**` or `docs/**` requires `node scripts/packager/publish.mjs`; the pre-commit hook regenerates catalog indexes but does NOT sync the mirror, and CI's drift check fails otherwise.
- **No API, GraphQL, or DB schema impact.**
- **Behavior changes beyond arrays and jsonb — one, found during implementation.** `Obj.isEqual` compares objects by own-key count and recursion, and a `Date` has zero own keys, so it reports **any two `Date` instances as equal** regardless of instant. `Obj.diff` therefore never emits a changed `Date` — verified empirically: `Obj.diff({ d: <2030> }, { d: <2026> })` returns `{}`. In practice the HTTP path is unaffected (JSON payloads carry ISO strings, and `string` vs `Date` compares unequal, so the field is emitted), but any code path putting a real `Date` object in the payload has been silently dropping it. `diffAtomic` compares a TOP-LEVEL `Date` key by value and emits it, so switching a handler fixes that too for a `Date` held directly by a payload property — a `Date` nested inside an object or array is still compared by the recursive, Date-blind `Obj.isEqual` and is not covered by this fix. This is a latent pre-existing defect in `Obj.diff` that this change does NOT fix — `Obj.diff` stays untouched by design, and its own consumers keep the current behavior.
