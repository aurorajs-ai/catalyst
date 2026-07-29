## Context

`grid-multi-manager-pattern-emission` (sub-change C) emitted a hand-rolled bundle that mirrors `useRelationshipPivot`'s return shape via decomposed atoms (`usePivotMembership` + 2× `usePaginatedDataTable`). The bundle's `init()` was copy-pasted from the runtime preset:

```typescript
async function init(): Promise<void> {
  await Promise.all([linked.refetch(), membership.refresh()]);
}
```

The runtime preset's design assumes `linked.paginate` queries the PIVOT directly with a `parentField=parentId` filter — independent of `membership.linkedIds`. Our codegen took a DIFFERENT design (linked queries TARGET filtered by `linkedIds`, decomposed atoms approach), which makes `linked.refetch()` data-dependent on `membership.refresh()` having completed first.

`Promise.all` ran them in parallel. Net effect on edit: linked table's first refetch saw an empty `linkedIds()` Set, emitted `id: '__none__'` query, returned 0 rows. After membership refresh populated linkedIds, the linked table did NOT auto-refetch — there's no effect/watcher wiring those two signals. The user saw "0 linked permissions" for a role with 489 assigned.

Separately: `getStandaloneColumns({ translator })` emits FK columns with `accessorKey: '<rel>.<field>'` (per SPEC-17). For the FK column's value to render, the GraphQL query must include the nested FK object. List components solve this by computing `getRelationIncludes(baseColumns)` and passing the result via `relationIncludes` callback to `usePaginatedDataTable`. The manager-pattern emission did NOT pass that — so cells like `'boundedContext.name'` returned undefined.

Both bugs are localized to the detail-shell template's `usePaginatedDataTable` configs for the manager pattern.

## Goals / Non-Goals

**Goals:**

- Linked table loads correctly on first render in edit mode.
- FK columns in the manager's tables (linked + candidates) populate nested-FK data.
- Aggregates without grid-multi widgets regenerate byte-equivalent.

**Non-Goals:**

- Refactoring the runtime `useRelationshipPivot` preset. The codegen's hand-rolled bundle stays.
- Changing the form template or partial. The bug is shell-side only.
- An effect-based auto-refetch on linkedIds change. Sequential `init()` is sufficient — the user-driven link/unlink already refetches via the bundle's `link`/`unlink` wrappers.

## Decisions

### Decision 1 — Sequential `init()`, not parallel

Change the emitted `init()` to:

```typescript
init: async (): Promise<void> => {
  await this.<rel>Membership.refresh();
  await this.<rel>LinkedTable.refetch();
}
```

The order matters: refresh populates `linkedIds`; refetch reads that populated Set via `constraint()`. Parallel `Promise.all` was a copy-paste mistake from the runtime preset (whose paginate doesn't depend on linkedIds).

**Why over alternative (effect-based watcher):** an effect that watches `membership.linkedIds()` and triggers `linked.refetch()` on every change would also work and would auto-correct on link/unlink — but the bundle's `link`/`unlink` already refetch the linked table. Adding an effect duplicates that work and complicates the lifecycle. Sequential init is the minimal correct fix.

### Decision 2 — Compute `<rel>RelationIncludes` once per widget, share across both tables

Linked and candidates use the same target columns factory (`get<Target>StandaloneColumns({ translator })`). Both produce the same FK include tree. Compute once:

```typescript
private readonly <rel>RelationIncludes = getRelationIncludes(this.<rel>LinkedColumns);
```

Reuse in both configs:

```typescript
relationIncludes: () =>
  this.<rel>RelationIncludes.length > 0 ? this.<rel>RelationIncludes : [],
```

The pattern matches the existing list-component template emission (post-SPEC-17), so future readers find the same idiom.

**Why over alternative (compute per-table):** waste — the result is identical. One field, one computation, two consumers.

**Why over alternative (auto-include via base columns):** would require `usePaginatedDataTable` to compute includes from columns automatically, which is a runtime change. Out of scope. The explicit callback is the established pattern.

## Risks / Trade-offs

- **[Risk] Sequential `init()` makes initial render slightly slower than parallel.**
  Membership.refresh() takes ~50-100ms; linked.refetch() takes another ~50-100ms. Total ~100-200ms instead of ~max(100, 100) = ~100ms. Sub-perceptible UX difference. → Acceptable; correctness over a few ms.

- **[Risk] If a future runtime change adds an effect that auto-refetches linked on linkedIds change, the sequential init becomes redundant.**
  Not a problem — sequential init is still correct, just slightly verbose. → Defer revisiting until that runtime change ships.

- **[Trade-off] Two unrelated bugs in one change.**
  Same template, same lines region, same regen + verification cycle. Splitting would double the apply work. The proposal documents both clearly.

## Migration Plan

1. Edit `__module_name__-detail.component.ts.eta`: import `getRelationIncludes`, declare `<rel>RelationIncludes` per widget, pass `relationIncludes` callback to both tables, change `init()` to sequential.
2. Rebuild CLI; regen `iam/role`; verify in browser at `/iam/role/edit/<id>`:
   - Linked table shows 489 permissions paginated 10 per page.
   - "Bounded Context" column populated with `ProductionPlanning` / `RealEstate` / etc.
   - Zero nested-key warnings in console.
3. Regen non-grid-multi modules (`tag`, `bounded-context`, `permission`, `tenant`, `user`, `account`) to confirm byte-equivalence.

**Rollback**: revert the template file. The runtime hasn't changed; existing modules without grid-multi are untouched.

## Open Questions

None. Both bugs are well-understood and the fixes are direct.
