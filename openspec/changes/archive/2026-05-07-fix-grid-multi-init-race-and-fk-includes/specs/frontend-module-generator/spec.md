## ADDED Requirements

### Requirement: Manager-pattern `init()` refreshes membership before refetching the linked table

The detail shell's emitted manager-pattern bundle SHALL run `<rel>Membership.refresh()` and AWAIT its completion BEFORE invoking `<rel>LinkedTable.refetch()`. The two operations MUST run sequentially, not in parallel via `Promise.all`. Reason: the linked table's `constraint()` callback reads `membership.linkedIds()`; if refetch runs before refresh has populated that Set, the query emits `{ id: '__none__' }` and returns 0 rows.

The emitted `init()` body:

```typescript
init: async (): Promise<void> => {
  await this.<rel>Membership.refresh();
  await this.<rel>LinkedTable.refetch();
}
```

#### Scenario: First render in edit mode loads the linked rows

- **WHEN** a detail shell is rendered with `mode='edit'` AND the aggregate has at least one grid-multi widget AND the parent has assigned membership
- **THEN** the emitted `init()` invokes `<rel>Membership.refresh()` first, then `<rel>LinkedTable.refetch()` after that completes
- **AND** the linked table's first paginate query receives a populated `id IN [...]` constraint (not `id: '__none__'`)
- **AND** the user sees the assigned membership rendered in the linked table

#### Scenario: First render in new mode is a no-op

- **WHEN** a detail shell is rendered with `mode='new'` AND `parentId()` returns null
- **THEN** `<rel>Membership.refresh()` resets `linkedIds` to an empty Set (per the runtime contract)
- **AND** `<rel>LinkedTable.refetch()` queries with `id: '__none__'` and returns 0 rows (correct — no membership when parent does not exist)

### Requirement: Manager-pattern tables receive `relationIncludes` from the target columns

The detail shell SHALL declare a per-widget `<rel>RelationIncludes` field computed via `getRelationIncludes(<rel>LinkedColumns)` (linked and candidates use the same target columns factory; the include tree is identical). Both `<rel>LinkedTable` and `<rel>CandidatesTable` `usePaginatedDataTable` configs SHALL receive a `relationIncludes` callback that returns the field's value (or an empty array if the include tree is empty).

The emitted code per widget:

```typescript
private readonly <rel>RelationIncludes = getRelationIncludes(this.<rel>LinkedColumns);

private readonly <rel>LinkedTable = usePaginatedDataTable<<Target>>({
  // ...
  relationIncludes: () =>
    this.<rel>RelationIncludes.length > 0 ? this.<rel>RelationIncludes : [],
});

private readonly <rel>CandidatesTable = usePaginatedDataTable<<Target>>({
  // ...
  relationIncludes: () =>
    this.<rel>RelationIncludes.length > 0 ? this.<rel>RelationIncludes : [],
});
```

The shell imports `getRelationIncludes` from `@aurora` whenever the aggregate has any grid-multi widget.

#### Scenario: FK column data renders in the linked table

- **WHEN** the target aggregate's `getStandaloneColumns` factory declares a FK column (e.g. `boundedContext.name` for `iam/permission`)
- **THEN** the emitted detail shell passes a `relationIncludes` array containing that FK to both the linked and candidates table configs
- **AND** the GraphQL query returned to the manager widget includes the nested FK object
- **AND** the cell renderer for the FK column displays the resolved value (e.g. `ProductionPlanning`) instead of `undefined`

#### Scenario: Aggregate without FK columns emits an empty include array

- **WHEN** the target aggregate has NO FK columns in its standalone columns factory
- **THEN** `<rel>RelationIncludes` is an empty array
- **AND** the `relationIncludes` callback returns `[]`
- **AND** the GraphQL query is identical to the pre-relationIncludes baseline (no `include` field)

#### Scenario: Aggregate without grid-multi widgets is unaffected

- **WHEN** the codegen processes an aggregate with no grid-multi widget
- **THEN** the emitted detail shell does NOT import `getRelationIncludes`
- **AND** does NOT declare any `<rel>RelationIncludes` field
- **AND** the regen produces byte-equivalent output to pre-change
