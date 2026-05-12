## Why

The frontend codegen currently treats one-to-one relations as scalars in three generated artefacts (`<module>.graphql.ts`, `<module>.columns.ts`, `<module>-form.component.ts`). This produces invalid GraphQL queries on edit (`Field "<rel>" of type "<RelatedAggregate>" must have a selection of subfields`) and broken column rendering (`accessorKey: '<rel>'` projects an object cell). The bug surfaced on `o-auth/access-token` (where `refreshToken` is a HasOne navigation to `OAuthRefreshToken`) but applies to every aggregate that declares a `one-to-one` relationship in either of its two valid YAML shapes:

- **HasOne (navigation-only)**: `type: relationship` + `relationship.type: one-to-one` and NO `field:` (the FK lives on the other aggregate).
- **BelongsTo (FK-owning)**: `type: id` + `relationship.type: one-to-one` WITH `field:` (the navigation alias renders the related entity).

Many-to-one is already handled (see `client { ... }` block in `graphql.ts.eta:24-30` and the dedicated `property.relationship?.type === 'many-to-one'` branch in `columns.ts.eta:40-64`). One-to-one was never given equivalent branches.

## What Changes

- Extend `frontend/.../data-access/<module>.graphql.ts.eta` so the `fields` constant emits a subfield block (`<rel> { id rowId ... }`) for both one-to-one variants, mirroring the existing many-to-one block. The HasOne variant emits ONLY the navigation block (no FK scalar); the BelongsTo variant emits both the FK scalar AND the navigation block, exactly as many-to-one does today.
- Extend `frontend/.../<module>.columns.ts.eta` with a one-to-one branch that emits a relation column using `accessorFn` (null-safe — HasOne navigation can be null at the row level), `relation: { association: '<navAlias>' }` hint, `id: '<navAlias>.<targetDisplayField>'`, and the same label/sort/filter/export defaults as the many-to-one branch. `accessorKey` with dot-path is not used because one-to-one navigation is nullable by definition (TanStack throws on dot-path accessors against null intermediates).
- Extend `frontend/.../features/<module>-form.component.ts.eta` so HasOne navigation properties are excluded from `formGroupFields` (they are not user-editable inputs — the FK lives on the other aggregate). BelongsTo one-to-one stays in the FormGroup as a regular FK control, identical to many-to-one today.
- Add coverage to the existing fixture-based tests under `tests/codegen/frontend/` so a fixture aggregate with both one-to-one variants asserts: (a) the projected GraphQL `fields` parses against the generated schema, (b) the column emits `accessorFn` + `relation` hint, (c) the FormGroup excludes the HasOne navigation.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `frontend-module-generator`: adds one-to-one handling requirements for the `<module>.graphql.ts`, `<module>.columns.ts` and `<module>-form.component.ts` artefacts, distinguishing HasOne (navigation-only) from BelongsTo (FK-owning) variants.

## Impact

- **Templates**: `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`, `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`, `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`.
- **Filters/predicates**: may extend `src/generator/domain/property-filters.ts` (`getGridFieldsProperties`, `getFormGroupFieldsProperties`) and use existing `isOneToOne` predicate (`property-predicates.ts:19`) plus the existing `relationship.field` discriminator (`property-predicates.ts:58-67`) to split HasOne vs BelongsTo. No new predicate is strictly required if existing checks compose correctly.
- **Tests**: extend `tests/codegen/frontend/` fixtures with a dedicated `one-to-one` aggregate (both variants) and snapshot the three generated files.
- **Downstream**: existing aurora-catalyst projects that already shipped manual fixes for this bug (e.g., `o-auth/access-token` in aurora-catalyst — see git status) will see the codegen catch up and STOP overwriting their manual edits with broken output. No breaking change to consumers because today's broken output already failed at runtime; the new output is strictly correct.
- **Out of scope**: backend codegen (handled separately), one-to-many / many-to-many handling (already correct), widget-typed relationships like SELECT / SEARCH_SELECT (those flow through a different code path in the form template).
