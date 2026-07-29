## Why

The detail-shell emission introduced by `grid-multi-manager-pattern-emission` (sub-change C, archived 2026-05-07) has two real-world bugs surfaced when editing `iam/role`:

1. **Initial-load race condition.** The hand-rolled `init()` runs `linkedTable.refetch()` and `membership.refresh()` in parallel via `Promise.all`. The linked table's `constraint` reads `membership.linkedIds()` immediately — at that moment the Set is empty (membership is still loading). The query emits `{ id: '__none__' }` and returns 0 rows. After membership populates linkedIds, the linked table doesn't auto-refetch, so the user sees an empty manager UI even when permissions ARE assigned. Editing the role at `/iam/role/edit/<id>` showed 0 of 489 linked permissions.

2. **FK columns missing nested data.** The linked + candidates tables consume the target aggregate's `getStandaloneColumns({ translator })` factory, which (per SPEC-17) declares FK columns with dot-path accessor like `'boundedContext.name'`. The emitted `usePaginatedDataTable` configs do NOT pass `relationIncludes`, so the GraphQL query returns the target aggregate WITHOUT its nested FK objects. The cell renderer logs `"boundedContext" in deeply nested key "boundedContext.name" returned undefined` per visible row.

Both bugs are localized to the detail-shell template's manager-pattern emission. Fix scope is small and atomic.

## What Changes

- **BREAKING (codegen output)**: the per-widget `init()` callback emitted by the detail shell now runs `<rel>Membership.refresh()` BEFORE `<rel>LinkedTable.refetch()` (sequential, not `Promise.all` parallel). This ensures the linked table's `constraint()` callback sees the populated `linkedIds()` on first render.
- **BREAKING (codegen output)**: the detail shell imports `getRelationIncludes` from `@aurora` whenever any grid-multi widget is present (gated on `hasGridMulti`). Per widget, a new `<rel>RelationIncludes` field is computed once via `getRelationIncludes(<rel>LinkedColumns)` (linked + candidates share the same target columns factory, so the include tree is identical). Both `<rel>LinkedTable` and `<rel>CandidatesTable` configs receive a `relationIncludes` callback returning the array.
- Aggregates without grid-multi widgets regenerate byte-equivalent (the additions are gated on `hasGridMulti`).

## Capabilities

### New Capabilities

<!-- None — fixes existing emission. -->

### Modified Capabilities

- `frontend-module-generator`: tightens the manager-pattern emission introduced by `grid-multi-manager-pattern-emission` so the linked table loads correctly on edit and the FK columns receive their nested data.

## Impact

- **Files modified**:
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta` — sequential `init()`, `getRelationIncludes` import, `<rel>RelationIncludes` field, `relationIncludes` callback in both linked + candidates configs.
- **No template changes elsewhere**. The form template + form-body partial + `grid-select-multiple-elements.eta` partial are untouched.
- **No runtime changes**. `usePaginatedDataTable` already accepts `relationIncludes` (used by list-component since SPEC-17).
- **Verification on `iam/role`**: 489 linked permissions render correctly across 49 pages; "Bounded Context" column shows `ProductionPlanning` / `RealEstate` etc. instead of empty cells; zero nested-key warnings in console.
