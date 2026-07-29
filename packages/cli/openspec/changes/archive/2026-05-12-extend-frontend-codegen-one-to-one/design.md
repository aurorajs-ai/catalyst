## Context

The frontend module codegen has dedicated branches for many-to-one (`property.relationship?.type === 'many-to-one'`) and many-to-many (`isManyToManyRelationshipProperty`) but no branch for one-to-one. Properties declared as `relationship.type: one-to-one` fall through into the scalar emit path in three templates:

- `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta` (the `fields` constant): emits the property camelCase name as a leaf instead of a `<rel> { sub1 sub2 }` block. Because `fields` is interpolated into `findByIdQuery`, `updateByIdMutation` and friends, the emitted `.graphql.ts` produces queries that fail GraphQL `ScalarLeafsRule` validation at runtime when the related GraphQL type is not a scalar.
- `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta` (the `getXxxStandaloneColumns` array): emits `accessorKey: '<rel>'` flat, no `relation` hint. Renders `[object Object]` and the resolver does not include the relation in the Sequelize query.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` (the `signalForm` `FormGroup`): emits `<rel>: [null]` as a dead control. Harmless but misleading.

Aurora YAML allows two valid shapes for one-to-one, distinguished by whether the property carries the FK:

| Side | YAML shape | Sequelize decorator | GraphQL surface |
|---|---|---|---|
| **HasOne (navigation)** | `type: relationship` + `one-to-one` + NO `field:` (the property name IS the navigation alias) | `@HasOne` | object field on the aggregate, nullable in practice |
| **BelongsTo (FK-owning)** | `type: id` + `one-to-one` + WITH `field:` (the navigation alias is the value of `field`) | `@BelongsTo` | scalar FK (`<name>`) plus object field (`<field>`) |

The existing predicates already encode this distinction (`property-predicates.ts:55-67`):

```ts
hasColumnDecorator      = !(p.relationship?.type === 'one-to-one' && !p.relationship.field);
hasHasOneDecorator      =  (p.relationship?.type === 'one-to-one' && !p.relationship.field);
hasBelongsToDecorator   =  (p.relationship?.type === 'many-to-one' && Boolean(p.relationship.field))
                       ||  (p.relationship?.type === 'one-to-one' && Boolean(p.relationship.field));
```

So the codegen has the discriminators it needs. What is missing is the template branches that consume them.

The `aurora-catalyst` consumer repo already hit this bug in `o-auth/access-token` (refreshToken HasOne nav) and patched the generated files by hand. Until the templates are fixed, regen will overwrite those patches. This change closes the loop.

## Goals / Non-Goals

**Goals:**

- `<module>.graphql.ts` `fields` constant projects one-to-one relations as object subfield blocks, identical in shape to the existing many-to-one block.
- `<module>.columns.ts` emits a working column for one-to-one navigation aliases, null-safe and discoverable by `getRelationIncludes` for Sequelize join inclusion.
- `<module>-form.component.ts` excludes HasOne navigation properties from the FormGroup; BelongsTo FK properties continue to be emitted as FK controls (no behavior change for them — they already flow through the same FK path many-to-one uses).
- All three changes are covered by template fixture tests so regressions are caught on PR.

**Non-Goals:**

- Backend codegen (sequelize, GraphQL resolvers, DTOs). The same `one-to-one` filter gap may exist server-side but is out of scope here. Tracked separately if surfaced.
- Widget-typed one-to-one (`SELECT`, `SEARCH_SELECT`, etc.). Those already flow through the relational-widget path in `form.component.ts.eta` and `relationsFields` in `graphql.ts.eta`. This change only addresses the bare `relationship` property without `widget`.
- One-to-many and many-to-many (already handled).
- Editing the YAML schema spec or `catalyst-schema` skill — the YAML shapes are already valid; only the codegen needs to consume them correctly.
- Auto-migrating consumer repos (e.g., aurora-catalyst). Consumers run regen on their own cadence; this change makes regen safe to run.

## Decisions

### D1: Reuse the many-to-one block in `graphql.ts.eta`, branch on relationship type only

**Decision:** Refactor the conditional in `graphql.ts.eta` so the subfield block emission triggers for `many-to-one` OR (`one-to-one` AND has navigation alias). Keep the FK scalar emission gated on `hasColumnDecorator` (so HasOne navigation does NOT emit a scalar `refreshToken` line).

**Rationale:** Both relationship types resolve to the same GraphQL shape: `<navAlias> { ...subfields }`. Emitting the same block keeps the template DRY and the generated output consistent. The HasOne (no-FK) variant must skip the scalar emit at line 22 — currently the property falls through and is printed as a scalar, which is the root cause.

**Alternative considered:** Add a separate `isOneToOneRelationshipProperty` branch parallel to the many-to-one one. Rejected because it duplicates the inner subfield loop; merging the condition is cheaper and easier to maintain.

### D2: `accessorFn` over `accessorKey` for the column branch (null safety)

**Decision:** The new column branch emits `accessorFn: (row) => row.<navAlias>?.<displayField> ?? ''` and sets `id: '<navAlias>.<displayField>'`. It does NOT use `accessorKey` with dot-path.

**Rationale:** TanStack accessors with dot-paths crash on null intermediates — see `aurora-catalyst` memory note `project_tanstack_nested_accessor`. Many-to-one currently uses `accessorKey: '<nav>.<displayField>'` because many-to-one with `nullable: false` (the typical case) cannot be null. One-to-one navigation is functionally nullable: at row level the related entity may not exist (e.g., an access-token issued without a refresh-token). `accessorFn` with optional chaining is the safe form.

**Alternative considered:** Always use `accessorKey` and document the nullability constraint. Rejected — produces runtime crashes on real data.

### D3: Reuse `crossSchema.getTargetDisplayField` to pick the displayed sub-property

**Decision:** The new column branch resolves the displayed sub-property the same way many-to-one does: `it.crossSchema.getTargetDisplayField(property.relationship.modulePath)`.

**Rationale:** Single source of truth for "what represents this aggregate visually". Already battle-tested for many-to-one. Consumer YAMLs that declare `front.displayField` get honored automatically.

**Alternative considered:** Always default to the related aggregate's first scalar after `id`/`rowId`. Rejected — inconsistent with many-to-one and ignores `front.displayField`.

### D4: Exclude HasOne navigation from `formGroupFields`, keep BelongsTo

**Decision:** Update `getFormGroupFieldsProperties` (or add a guard at the template loop) so properties matching `hasHasOneDecorator` (one-to-one without `field:`) are not emitted into the FormGroup. Properties matching `hasBelongsToDecorator` for one-to-one (with `field:`) continue to be emitted, identical to many-to-one's behavior today.

**Rationale:** A HasOne navigation has no FK column to bind a control to. Emitting `refreshToken: [null]` is dead code at best and at worst sends `null` payloads that the GraphQL `UpdateXxxByIdInput` does not accept. BelongsTo, on the other hand, has a real FK that needs to be editable (e.g., `accessTokenId` on `refresh-token`).

**Alternative considered:** Emit a non-editable field with `disabled: true`. Rejected — adds noise without UX value; the form has no input rendered for it anyway.

### D5: Test via fixture aggregate, snapshot the three generated files

**Decision:** Add a fixture aggregate to `tests/codegen/frontend/` with both one-to-one shapes (HasOne navigation on aggregate A, BelongsTo with `field:` on aggregate B). Snapshot `*.graphql.ts`, `*.columns.ts`, `*-form.component.ts` for both. Validate the generated GraphQL against the matching backend schema fixture.

**Rationale:** Catches regressions across all three templates at once. Snapshot diffing is the lowest-friction guard. Validating against a real GraphQL schema is the only way to detect the original bug (`ScalarLeafsRule` only fires at GraphQL parse/validate time, not at template compile time).

## Risks / Trade-offs

- **Risk:** Existing consumer repos with manually-patched generated files will see a noisy diff on next regen. → Mitigation: changelog entry highlighting the fix; consumers should regen and accept the diff (which converges to the same correct output they hand-patched).
- **Risk:** Some consumer YAMLs may declare one-to-one with non-default `front.displayField` that the new column does not honor. → Mitigation: D3 reuses the same resolver many-to-one already trusts, so behavior is symmetric.
- **Risk:** A widget-typed one-to-one (e.g., `widget.type: SELECT`) might double-emit if the new branch is not gated against `property.widget`. → Mitigation: gate the new branch behind `!property.widget` (the widget path already handles relational selection).
- **Trade-off:** Touching `getFormGroupFieldsProperties` is a filter change that could affect other templates that consume the same filter. → Mitigation: audit callers before changing; if any caller depends on HasOne being included, gate the exclusion at the template (line-level guard) instead of in the filter.

## Migration Plan

1. Land template changes + filter audit + fixture tests in one PR.
2. Bump CLI minor version (this is a fix, no breaking surface). Changelog: "Frontend codegen: emit one-to-one relations as GraphQL subfield blocks; null-safe column accessor; HasOne nav excluded from FormGroup."
3. Consumer repos run their normal regen flow; the manual patch on `o-auth/access-token` (and any others) becomes a no-op.

Rollback: revert the template + filter PR. Generated output reverts to the broken-but-pre-existing shape; consumers keep their manual patches in place.

## Open Questions

- Are there other consumer aggregates (beyond `o-auth/access-token`) currently shipping manual fixes that would need to re-run regen after this lands? → Surveyed via grep on `aurora-catalyst` working tree; only `access-token` was patched. Treat as informative, not blocking.
- Should `searchable: true` be added to the new column branch by default? → Defer to D5 fixture review. If the target display field is `text`/`varchar` and the existing many-to-one branch emits `searchable`, mirror that. Otherwise omit.
