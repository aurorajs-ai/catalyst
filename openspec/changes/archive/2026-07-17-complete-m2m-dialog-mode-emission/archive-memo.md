# Archive Memo: complete-m2m-dialog-mode-emission

## What Modules Will See On Regeneration

After this change is archived, modules regenerated through the catalyst CLI will observe the following updates:

### Frontend Module Emission

1. **Many-to-Many List Column** (`*.columns.ts`)
   - New column generated per many-to-many relationship property
   - Column is **not sortable** (backend does not support sorting by to-many relations)
   - Uses `accessorFn` with null-guarded joins: `(row.<rel> ?? []).map((x) => x?.<displayField>).filter(Boolean).join(', ')`
   - Sets explicit `header` (required because sort-header synthesis only works for sortable columns)
   - Is `searchable`, `filterable`, and `exportable: true`
   - Identified with `id: '<rel>.<displayField>'` and `relation: { association: '<rel>' }`

2. **Grid-Select-Multiple-Elements Fail-Fast Validation**
   - Declaring `front.detailMode: 'dialog'` + `widget.type: 'grid-select-multiple-elements'` now **aborts generation with an error**
   - Error message is actionable: names `<bc>/<module>.<property>` and lists two remedies:
     1. Use one of the three m2m form widgets (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`)
     2. Set `front.detailMode: 'view'`
   - **No files are written** when this error is triggered

3. **Many-to-Many Form Widgets in Dialog Mode**
   - The three m2m form widgets (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) now render in **both** `front.detailMode: 'view'` and `front.detailMode: 'dialog'`
   - Previously only available in view mode; now available regardless of detail mode
   - Dialog mode forwards relation options to the embedded form (async variant also forwards loading/search/loadMore)

4. **Pivot Frontend Files in Dialog Mode**
   - Dialog-mode aggregates no longer emit pivot data-access files (list-config, detail-config, graphql, resolvers)
   - These files are only needed for the `grid-select-multiple-elements` manager widget, which requires view mode
   - **Existing files in consumeders may be orphaned and can be safely deleted**

### Backend Module Emission

1. **Pivot Permission Seeding** (`<bc>.seed.ts`)
   - Many-to-many pivot modules now have their CRUD permissions seeded automatically
   - The `addPivotReferences` step calls `codeWriter.addSeedPermissions()` for each pivot
   - Seeding uses the pivot's own bounded context identifier

2. **Repository Hooks Error Propagation** (`*-drizzle-*.repository.ts.eta`)
   - Both `createdAggregateHook` and `updatedByIdAggregateHook` now re-throw errors after logging them
   - Previously errors were swallowed (silent success); now they propagate as failed mutations
   - This applies to all `catch` blocks in the m2m hook sections
   - **Note**: Full transactional atomicity (wrapping parent + pivot writes in a single DB transaction) remains a follow-up to aurora-core-back

## Follow-Ups and Notes

### In-Scope Completions
- All validation tests pass (1782 passing, 0 failing)
- `openspec validate --strict` validates the change specs
- Judgment-day (fresh-context review) APPROVED

### Out-of-Scope Follow-Ups

1. **Transactional Atomicity (D4)** — deferred to aurora-core-back
   - Currently a failed pivot write propagates as a failed mutation (re-throw)
   - Future: wrap parent + pivot writes in a single database transaction
   - Requires changes to the core-back base repository's `create`/`updateById` flow

2. **Consumeders Must Regenerate** (monorepo-specific)
   - The bespoke `update-equipments-processes` flow in the consumeders should be removed on next regeneration of `equipment`
   - All m2m list columns and form widgets will be re-emitted by the catalyst CLI
   - Orphaned pivot frontend files can be deleted

3. **Validator Hoisting** (preexisting pattern debt)
   - The `validateGridElementsManagerTargets` validator exhibits the same over-promised redaction logic as other grid validators
   - Worth consolidating in a future refactor (not in scope for this change)

4. **Test Helper Path Derivation**
   - The `DASHBOARD_TRANSLATIONS` path used in m2m form tests should be derived from a constant rather than hardcoded
   - Useful for consistency across test suites (not in scope for this change)

## Spec Changes

This change **adds** requirements to two main specs:

- `openspec/specs/backend-module-generator/spec.md` — Pivot permission seeding + repository hook error propagation
- `openspec/specs/frontend-module-generator/spec.md` — GSME fail-fast, m2m form widgets in dialog mode, m2m list columns, pivot file gating

All delta specs have been merged into the main specs as part of the archive process.
