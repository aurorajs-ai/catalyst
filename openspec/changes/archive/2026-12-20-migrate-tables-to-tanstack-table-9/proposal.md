# Proposal

## Why

Dependabot PR #885 bumps `@tanstack/angular-table` from 8.21 to 9.3 and cannot be merged: v9
redesigns the API (every type gains a `TFeatures` parameter, tables are built with `injectTable`
and register their features and row models, column pinning moves from `left/right` to
`start/end`, state is read through `table.atoms`). Measured in this worktree, `ng build` with v9
yields ~1300 type errors in 187 files: 153 of them are generated code that imports TanStack
directly, so every TanStack major will keep breaking every generated module of every Aurora
application unless the library is confined to `@aurora`.

## What Changes

- Bump `@tanstack/angular-table` to `^9.3` in `frontend/package.json` (and in the CLI scaffold
  mirror through the packager).
- Add a TanStack facade to `@aurora/components/data-table` (one file, `lib/table-engine.ts`):
  the shared feature set declared once (`auroraTableFeatures`, type `AuroraFeatures`), type
  aliases with the features parameter fixed (`AuroraCellContext`, `AuroraHeaderContext`,
  `AuroraColumnDef`, `AuroraTable`, `AuroraRow`, `AuroraColumn`), and re-exports under Aurora
  names of the rendering helpers (`auroraRenderComponent`, `injectAuroraRenderContext`,
  `AuroraRender`). Aliases and re-exports only: no runtime mapping, no DI interface, no class.
- Migrate every `@aurora` consumer of TanStack to the v9 API: `useDataTable` builds the table
  with `injectTable` and the shared feature set; state reads move to `table.atoms`; column
  pinning uses `start/end`; the "select all" indeterminate state is computed as
  `some && !all` (v9 changed the meaning of `getIsSomeRowsSelected`).
- The persisted column layout (`ColumnLayout.columnPinning` in `DataTableLayoutStore` and in
  saved views) keeps its `{ left, right }` shape; `@aurora` maps it to TanStack's
  `{ start, end }` at the store boundary, so stored layouts and saved views keep loading and no
  data migration is needed.
- Change the four frontend module templates so generated code imports only from `@aurora`, never
  from `@tanstack/angular-table`.
- Regenerate every generated frontend module of this repository and the CLI scaffold mirror;
  migrate the hand-written files under `frontend/src/app` that import TanStack to the facade.
- **BREAKING** (for applications built on Aurora): an application upgrading to this version must
  regenerate its frontend modules (the generated list, columns and cells move to the facade).
  Hand-written application code that imports `@tanstack/angular-table` directly must be migrated
  by its developer, either to the facade or to the v9 API.

## Capabilities

### New Capabilities

- `data-table-engine-facade`: the single `@aurora` surface through which the rest of the
  frontend (generated and hand-written) reaches the table engine; the shared feature set, the
  typed aliases and the rendering re-exports, and the rule that nothing outside
  `frontend/src/@aurora` imports `@tanstack/angular-table`.

### Modified Capabilities

- `data-table-composables`: `useDataTable` builds the table with `injectTable` and the shared
  feature set instead of `createAngularTable`.
- `data-table-user-pinning`: the lock toggle pins a column to the `start` region (v9 logical
  pinning) while the persisted layout keeps its `left/right` shape.
- `frontend-module-generator`: the boolean cell dispatch imports its rendering helper from
  `@aurora`; a new requirement states that generated frontend modules import nothing from
  `@tanstack/angular-table`.

## Processes affected

None. `bc:framework` and `bc:cli` declare no `processes.yaml`, and no process of `tools` (owner of
saved views) changes: the persisted layout shape is kept.

## Business rules affected

None. `bc:framework` and `bc:cli` have no catalog; the `tools/table-view` rules
(`BR-TOOLS-TABLE-VIEW-001`…`007`) govern visibility, ownership and the active view, not the
layout shape, and the layout shape is preserved.

## Harness rules applicable

- `HR-PORTS-001` COMPLY (not triggered): it governs `@aurora → app` inversions. Here `@aurora`
  depends on a third-party library and the application depends on `@aurora`; no `@aurora` file
  imports app or BC code, so no port/adapter is needed.
- `HR-BARRELS-005` COMPLY: the facade is exported from `@aurora/components/data-table/index.ts`,
  and generated and hand-written code import it through the `@aurora` barrel, never by deep path.
- `HR-CODEGEN-001` COMPLY: generated modules are regenerated from the changed templates; any
  `.origin` file left by a hand-edited generated file is reconciled, not bypassed.
- `HR-ARTIFACTS-001` COMPLY: the CLI scaffold mirror (`packages/cli/src/templates/frontend`) is a
  tracked artifact with a drift gate; it is regenerated with `node scripts/packager/publish.mjs`
  in this change, not edited by hand.

## Impact

- Dependencies: `@tanstack/angular-table` 8.21 → 9.3 (`frontend/package.json`, `pnpm-lock.yaml`,
  CLI mirror `package.json`). Mobile does not use TanStack.
- `frontend/src/@aurora`: 34 files (data-table components, cells and lib, data-table atoms and
  presets, `grid-pick-dialog`, `grid-select-multiple-elements`, `status-badge`, `report-viewer`).
- `packages/cli`: four `.eta` templates under
  `src/templates/codegen/frontend/module/__module_name__/`, their golden fixtures and tests, and
  the boolean-cell requirement of the generator spec.
- `frontend/src/app`: 206 generated files regenerated; 12 hand-written files (custom cells,
  columns and specs) migrated to the facade.
- Applications built on Aurora: regenerate frontend modules on upgrade; hand-written TanStack
  imports are the developer's responsibility. The migration note belongs in the technical docs
  (task acceptance criterion #9).
