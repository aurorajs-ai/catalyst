## Why

Pivot aggregates auto-derived from m2m relationships (`iam/permission-role`, `iam/role-account`, `iam/tenant-account`) currently receive a full set of frontend files (list / detail / form / form-embed / list-actions-cell / columns). Their generated list-component fails TS2339 on `<row>.id` and `<row>?.name` because pivot types (`IamPermissionRole`, `IamRoleAccount`, `IamTenantAccount`) have composite keys (no single `id`) and no `name` field. After sub-change A (`add-front-display-field`), the `?.name` issue resolved for non-pivot aggregates by adding `front.displayField`, but pivots still lack any usable display field and the `id` accessor remains structurally broken.

The architectural rule confirmed in the umbrella `pivot-and-displayfield-emission-strategy` design is dogmatic: **in Aurora, pivots are NEVER first-class frontend subjects.** A pivot exists as backend storage for an m2m relationship; its UI representation is the widget on the m2m field on one or both parent aggregates. Sub-change **B** (this change) implements that rule at the codegen level: skip frontend list/detail/form/form-embed/list-actions-cell/columns/index emission for pivot aggregates. Their data-access (list-config, detail-config, graphql, resolvers) is still emitted because future sub-change C's manager widget will consume those configs.

## What Changes

- **BREAKING (codegen output)**: `front.handler.ts::generateModulePivotFiles` augments the per-pivot `excludedFiles` list with: `<mod>-list.component.ts`, `<mod>-detail.component.ts`, `<mod>-form.component.ts`, `<mod>-form-embed.component.ts`, `<mod>-list-actions-cell.component.ts`, `<mod>.columns.ts`, `index.ts`. These files are no longer emitted for pivot aggregates.
- **NEW domain helper**: `isPivotAggregate(schema)` in a new `src/generator/domain/pivot.ts` (or extending `property-filters.ts`). Detection rule: structural — the schema has all-FK aggregate-properties (after excluding system properties like `id`, `rowId`, `createdAt`, `updatedAt`, `deletedAt`). A pivot has only the FKs from the m2m parents plus standard system fields. Used by the orphan-warning emitter.
- **NEW codegen behavior**: when the codegen detects pre-existing files in the pivot's destination directory matching the now-excluded paths, it prints a `[ORPHAN PIVOT FILES]` warning listing the orphans (categorized as "safe to delete" vs "keep — used by manager widget"). The codegen does NOT delete files automatically (sacred rule).
- Pivot data-access (`<mod>.list-config.ts`, `<mod>.detail-config.ts`, `<mod>.graphql.ts`, `<mod>.resolvers.ts`) continues to emit. These are consumed by the future manager-widget orchestrator (`useRelationshipPivot`) in sub-change C.
- Pivot type entries in `aurora.types.ts` continue to emit (the `IamPermissionRole`, etc., types are needed by the manager widget for `TPivot` generic).

## Capabilities

### New Capabilities

<!-- None — extends existing capability. -->

### Modified Capabilities

- `frontend-module-generator`: pivot aggregates skip UI emission while keeping data-access and types. The generator emits an orphan warning for pre-existing files that are no longer produced.

## Impact

- **Files modified in `aurora-catalyst-cli`**:
  - `src/generator/handlers/front.handler.ts` — `generateModulePivotFiles` augments `excludedFiles`; new `emitOrphanPivotFilesWarning(pivotSchema, outputBase)` helper called after the pivot regen completes.
  - `src/generator/domain/pivot.ts` (new file) — `isPivotAggregate(schema)` and `getPivotFrontendExcludedFiles(modKebab)` helpers. Optionally re-exported via `property-filters.ts`.
- **No template changes**: this is a handler-level decision, not a template-level one. The `frontend/module/__module_name__/...` template tree is unchanged.
- **Files in `aurora-catalyst/frontend`** (downstream — user manual rm):
  - `iam/permission-role/features/*` (5 files)
  - `iam/permission-role/permission-role.columns.ts`
  - `iam/permission-role/index.ts`
  - Same for `iam/role-account/` and `iam/tenant-account/`
  - Total: 21 orphan files across 3 pivot directories.
- **Out of scope (sub-change C)**:
  - Manager-pattern emission for `grid-select-multiple-elements` (the widget that USES the pivot's data-access). Until C ships, the widget remains stubbed in the form templates.
  - Re-enabling `widget.type: 'grid-select-multiple-elements'` in `form-body.eta::isRenderableField` (currently filtered out per `fix-codegen-template-emission-bugs`).
- **Known remaining errors after this change**: with the orphan files deleted, `tsc -p tsconfig.app.json` exits 0. The grid-multi widget remains unusable until sub-change C.
