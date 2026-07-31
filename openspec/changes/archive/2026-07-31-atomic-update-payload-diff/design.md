## Context

`Obj.diff(newObj, origObj)` (`packages/core-back/src/domain/shared/obj.ts:174`) walks both operands recursively. For each key whose value is not deeply equal it emits either the value itself or, when both sides are objects, a recursive diff. For arrays it seeds `Array.isArray(updated) ? [] : {}` and assigns only the changed indices, so unchanged indices are never set — a genuine sparse array.

That contract is deliberate on all three axes that matter:

- **Documented** — the JSDoc states "Array indices are preserved in the output to keep positional context".
- **Tested** — `obj.spec.ts:307` asserts `result.items[0]` and `result.items[2]` are `undefined` while `result.items[1]` is the changed value, with the comment `// sparse array: index 1 has the changed value`.
- **Published** — `@aurorajs.dev/core-back` is an npm package consumed by Aurora backends beyond this repository.

The generated update-by-id handler feeds that structural diff straight into the persistence service as the write payload (`__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta:110`). In Aurora each aggregate property maps to exactly one column, so a partial array or partial object is not a valid new value — it replaces the whole column with the fragment.

Two independent patches already exist for this single cause:

1. `partials/i18n-recompute.eta`'s `i18nRecomputeIncludeMap` flag, added after a **live data-loss bug reproduced against a real consumer on 2026-07-19**: an embedded i18n jsonb map was being replaced by only its changed keys, dropping every unchanged locale.
2. Hand-written overrides in the `tools` custom-field update handlers, after adding an entity type to a group persisted `[<hole>, 'IamAccount']` and dropped the existing entry.

Constraint: `Obj.diff` cannot change. Its consumers include a published package's API and, inside this repo, four business rules that reason about its exact behavior.

Measured scope: **87 call sites under `backend/src` call `Obj.diff`.** Exactly one is hand-written — `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:67`, which uses it for change DETECTION (`BR-IAM-ACCOUNT-001`), not to build a payload, and is intentionally not migrated (see Non-Goals). Every other call site is in a generated handler (`@aurora-catalyst-generated`). The template is therefore the propagation surface for every payload use.

## Goals / Non-Goals

**Goals:**

- Give update handlers a function whose contract IS "compute a persistence delta", so a correct payload is the default rather than something each handler opts into per field.
- Make arrays and nested objects atomic, matching Aurora's one-property-one-column model.
- Remove both existing workarounds (the generator flag and the hand-written overrides) so the cause is fixed in one place instead of patched in two.
- Crystallize the choice as a harness rule, because the failure mode is silent data loss that no reviewer reliably catches by reading a diff.

**Non-Goals:**

- **Changing `Obj.diff`.** Its structural/positional semantics stay exactly as documented, tested and published.
- **Mass regeneration.** This change does not run `catalyst generate` across all modules; the 87 handlers converge at each module's own pace. The template is fixed so regeneration is correct whenever it happens.
- **Migrating the change-detection call site.** `BR-IAM-ACCOUNT-001`'s `dPermissions` recompute uses `Obj.diff` to detect *whether* something changed, not to build a payload. It stays.
- Any API, GraphQL or database schema change.

## Decisions

### D1 — A new function, not a modified `Obj.diff`

Add a sibling static on `Obj`. `Obj.diff` keeps its semantics.

**Rationale.** Changing `diff` would break a documented JSDoc contract, a spec that pins the sparse behavior on purpose, and an npm package with consumers outside this repository. It would also silently alter `BR-IAM-ACCOUNT-001`'s change detection, which reasons about the current asymmetry explicitly ("itera claves del recomputed"). Adding is free; changing is a breaking change with no upside — nothing wants a *structural* diff as a write payload, and nothing wants an *atomic* diff as a positional report.

**Alternative considered — fix `Obj.diff` and update its test.** Rejected: the test is not accidental scaffolding, it encodes intent, and the package is published.

### D2 — Shallow emission, deep comparison

The contract: compare each **top-level** key of the payload against the original with **deep** equality (`Obj.isEqual`, already private in the class); when they differ, emit the payload's **complete value verbatim**, with no recursion into it.

This single rule covers both incident classes, because both had the same shape — a value that occupies one column being emitted in fragments. Arrays stop becoming sparse; jsonb maps stop losing unchanged keys.

**Alternative considered — treat only arrays atomically, keep recursing into objects.** Rejected. It fixes `entityTypes` and leaves the i18n patch alive, so the codebase would carry two different rules for one cause, and the next reader would have no way to infer why. It also leaves the jsonb trap armed for any non-i18n map.

### D2b — A private `isEqualAtomic`, because `isEqual` is blind to `Date` (found during implementation)

The plan was for `diffAtomic` to reuse the existing private `Obj.isEqual`. Implementation proved that impossible: `isEqual` compares two objects by own-key count plus recursion, and a `Date` instance has **zero own enumerable keys**, so `isEqual(anyDate, anyOtherDate)` returns `true` regardless of instant. Verified against the built library — `Obj.diff({ d: <2030> }, { d: <2026> })` returns `{}`.

That is a latent defect in `Obj.diff` itself: it has never detected a changed `Date`. It is largely masked in practice because JSON payloads carry ISO strings, and `string` vs `Date` compares unequal by the `isObject` short-circuit, so the field is emitted anyway. Only a code path putting a real `Date` object in the payload hits it.

`diffAtomic` therefore uses a new **private** `Obj.isEqualAtomic`, which special-cases `Date` (compares `getTime()`) and delegates to `Obj.isEqual` for everything else. Additive: `Obj.diff`, `Obj.isEqual` and their tests are untouched.

**Alternative considered — fix `Obj.isEqual` instead.** Rejected here, and deliberately: `isEqual` is what `Obj.diff` uses, so fixing it would change `Obj.diff`'s behavior — the one thing D1 exists to prevent, and a behavior change for the published package's consumers. It is a real defect and it deserves its own change, with its own decision about whether emitting a previously-skipped `Date` is safe for every existing consumer. Fixing it as a side effect of this one would smuggle that decision in unexamined.

### D3 — Naming: `Obj.diffAtomic`

Proposed name: `Obj.diffAtomic`, pairing with `Obj.diff` and naming what is distinctive — the emitted values are atomic.

**Alternatives considered.** `shallowDiff` was rejected as actively misleading: the comparison is deep, only the *emission* is shallow, and the name suggests the opposite. `updatePayload` was rejected because `Obj` is a generic utility with no persistence vocabulary elsewhere. `changedValues` was rejected as too vague to steer a choice between two functions.

Because the whole point is that a developer picks the right one, both JSDocs cross-reference each other: `diff` says "for a persistence payload use `diffAtomic`", `diffAtomic` says "for a positional/structural report use `diff`".

### D4 — Retire `i18nRecomputeIncludeMap`, keep the presence guards

`i18nRecomputeIncludeMap` exists solely to re-emit the raw i18n map verbatim, undoing the recursion. With `diffAtomic` the map is already emitted whole, so the flag and its branch come out of `partials/i18n-recompute.eta`.

What stays, because it is business logic and not a workaround: the **per-field presence guard** (only recompute a field's `searchText` when that field's map is in the payload) and the **AND-gated `translatedLocales`** recompute (only when every i18n field is present, so a partial update never recomputes the union from a subset). Those implement non-destructive partial updates and have nothing to do with the diff.

### D5 — `iam/account` is an audit, not a mechanical swap

`iam-update-account-by-id.handler.ts:183` computes `Obj.diff(enrichedPayload, existing)` where `existing` was fetched **with its `user` relation** (`{ relations: { user: true } }`), and the handler then updates the user through a separate service.

Under recursion, a `user` object present in both operands yields a nested partial. Under `diffAtomic` it would be emitted whole into the account row's delta. Whether that is harmless (the repository ignores unknown/relation keys) or harmful (it attempts to write a relation object onto the row) must be **established by reading the repository path and proven by a test**, not assumed because the other 86 handlers are fine.

If it turns out to be harmful, the remedy is local and obvious — strip `user` from the payload before the diff, exactly as `BR-HUB-APP-013` and `BR-BPP-003` already strip their own fields — and that is a handler edit, not a reason to weaken the function.

### D6 — Preserving the masked-secret guard (BR-OAUTH-APPLICATION-001)

`BR-OAUTH-APPLICATION-001` case 3 depends on the diff **not** emitting a key that the payload does not carry: an update that omits `secret` arrives with the `@Format`-masked value, and emitting it would overwrite the bcrypt hash with the mask.

`diffAtomic` iterates the payload's own keys, so a key absent from the payload is never emitted — same as `diff`. This is preserved by construction, but "by construction" is exactly the kind of claim that rots: it gets an explicit regression test naming the rule, so a future refactor of the iteration strategy fails loudly instead of silently opening a credential-overwrite path.

The related question — a key **present but explicitly `undefined`** — must be pinned too, in whichever direction matches `Obj.diff` today, so the template swap cannot change behavior for any existing handler.

### D7 — Harness rule over documentation

The invariant becomes an active harness rule: an update payload is computed with `diffAtomic`, never with `Obj.diff`.

**Rationale.** The project's stated criterion is enforcement proportional to damage. Here the damage is silent data loss in production (twice already), and the defect is invisible in review — a handler using `Obj.diff` looks exactly like a handler using `diffAtomic`. JSDoc alone did not prevent either incident; the i18n patch author knew about the behavior and still had to work around it downstream rather than fixing it upstream.

### D8 — Test strategy

TDD applies to the new function: it is new behavior with a precise contract, so the spec is written first and drives it.

Coverage the spec must carry, each mapping to something that has actually gone wrong or that a rule depends on:

- array grows / shrinks / reorders / unchanged — never sparse, never partial;
- nested object (jsonb map) with one changed key — emitted whole;
- key absent from payload — never emitted (**BR-OAUTH-APPLICATION-001**);
- key present but `undefined` — pinned to match `Obj.diff`'s current behavior;
- scalar changed / unchanged — unchanged from `diff`;
- `Date` and `null` — no accidental deep-walk.

For the generator, the existing CLI test suite is the regression contract; the i18n partial's remaining guards must keep their current emitted output.

## Risks / Trade-offs

- **Two similar functions invite the wrong pick** → Mitigation: cross-referencing JSDoc on both, plus the harness rule (D7), which is the enforceable half.
- **`iam/account` nested `user` behaves differently under atomic emission** → Mitigation: D5 makes it an explicit audit task with a test, ahead of any assumption that the swap is mechanical.
- **A consumer somewhere relies on the recursion for a genuinely nested column** → Mitigation: measured — all 87 call sites are generated handlers over aggregates whose properties are one-per-column. Any future genuinely-nested case is served by `Obj.diff`, which remains available.
- **Retiring `i18nRecomputeIncludeMap` disturbs a partial shared by five handler archetypes** (create, create-many, update-by-id, update-many, upsert) → Mitigation: only the flag's branch is removed; the presence guard and AND-gate are untouched. The CLI suite covers the emitted output of every archetype.
- **The fix does not reach existing handlers until they regenerate** → Accepted, and stated in the proposal. The hand-written escape hatches removed here are the ones that already hurt; the rest are latent, not active. Forcing a mass regeneration would put a large `.origin` reconciliation in the same PR as a library change, which is worse for review than the delay.

## Migration Plan

1. Add `Obj.diffAtomic` + its spec in `packages/core-back`, spec first (D8).
2. Audit `iam-update-account-by-id.handler.ts` (D5) and record the finding before touching the template.
3. Swap the call in the update-by-id codegen template; update generator tests.
4. Remove `i18nRecomputeIncludeMap` from `partials/i18n-recompute.eta` and its callers, keeping the presence guards (D4).
5. Remove the hand-written escape hatches in the `tools` custom-field update handlers; their existing regression tests must stay green unchanged.
6. Author the harness rule; `pnpm hr:generate && pnpm hr:validate`; sync the CLI scaffold mirror.

**Rollback:** additive in the library (the new function can be left unused), and the template swap is a one-line revert. No data migration, no forward-only step.

## Open Questions

- **`iam/account`'s nested `user`** (D5) — the one behavioral unknown. Resolved by reading the repository write path during implementation; the answer only decides whether that handler needs a local strip, not whether the design holds.
- Whether a key present with an explicit `undefined` value should be emitted (D6) is a *pinning* decision, not an open design choice: match `Obj.diff`'s current behavior, whatever the code proves it to be.
