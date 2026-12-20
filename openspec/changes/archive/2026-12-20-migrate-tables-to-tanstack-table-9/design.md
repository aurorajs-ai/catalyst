# Design

## Context

See proposal.md — Why. The state the design starts from:

- One table construction point: `frontend/src/@aurora/composables/presets/use-data-table.ts`
  (`createAngularTable` + `getCoreRowModel`/`getSortedRowModel`/`getFilteredRowModel`/
  `getPaginationRowModel`, controlled state for sorting, pagination, visibility, order, pinning and
  selection held in the `@aurora/composables/atoms/data-table/*` atoms).
  `usePaginatedDataTable` and `useStaticDataTable` delegate to it.
- 40 files under `frontend/src/@aurora` import `@tanstack/angular-table`.
- Outside `@aurora`, code imports only rendering symbols: `flexRenderComponent` (145 imports),
  `CellContext` (92), `injectFlexRenderContext` (89), plus `FlexRender`/`FlexRenderDirective` in
  a few hand-written specs. 206 of those files are generated (four `.eta` templates); 12 are
  hand-written (custom cells, two `*.columns.ts`, two list components, specs).
- The persisted column layout (`ColumnLayout` in `data-table-layout-store.ts`, also embedded in a
  saved view of `tools/table-view`) is an Aurora-owned shape `{ left?: string[]; right?: string[] }`.
  The scaffold store writes it to `sessionStorage`; saved views write it to the database.
- `<au-data-table>` positions pinned cells with `column.getStart('left')`/`getAfter('right')` into
  `style.left`/`style.right`; `<au-column-toggle>` reads `getLeftLeafColumns()` and sums
  `column.getSize()` for its width warning.

Findings from the installed v9 migration guides (`@tanstack/angular-table@9.3.2` and
`@tanstack/table-core@9.3.1`, `skills/migrate-v8-to-v9`) that shape the plan beyond the API
renames already known:

1. Features and row models are passed as ONE option, `features: tableFeatures({...})`; row models
   are slots inside it (`sortedRowModel: createSortedRowModel()`, `filteredRowModel`,
   `paginatedRowModel`). The core row model is automatic. (`_features` is the internal field on the
   built table, not an option.)
2. `column.getSize()` belongs to `columnSizingFeature`. `@aurora` reads it in two places, so the
   shared set has EIGHT features, not seven.
3. `getIsSomeRowsSelected()` now means "at least one", including all selected. The three "select
   all" checkboxes that bind it to `[indeterminate]` would show indeterminate when everything is
   selected.
4. `RowData` is now `Record<string, any> | Array<any>`, not `unknown`. Generic `@aurora` cells
   typed `CellContext<unknown, unknown>` / `<T = unknown>` must constrain to `RowData`.
5. Row/column/cell/header methods moved to shared prototypes: destructuring or passing them as
   bare callbacks loses `this`.
6. Pinning has no `left`/`right` aliases at all: state keys, `pin()` arguments, `getIsPinned()`
   results, `getStart()`/`getAfter()` arguments and the `getLeft*`/`getRight*` families all move to
   `start`/`end`.
7. `injectTable` must run in an injection context, and features and columns must be hoisted out
   of the signal-tracked options initializer (the initializer reruns `setOptions` on every signal
   it reads).

## Goals / Non-Goals

**Goals:**

- `@aurora` is the only frontend code that names TanStack; generated and hand-written application
  code reaches the engine through `@aurora/components/data-table`.
- Behavior parity for every table interaction that exists today (sort, filter, paginate,
  select, show/hide, reorder, pin, export, saved views).
- Stored layouts and saved views written before the upgrade keep applying.

**Non-Goals:**

- **A features type parameter on the facade aliases.** Measured: zero uses of grouping,
  expanding, resizing, faceting or aggregation in `frontend`, `mobile` and the CLI templates.
  Later path, in its own task when a list needs one of them: add a default-valued parameter
  (`AuroraCellContext<T, V = unknown, F extends TableFeatures = AuroraFeatures>`), let
  `useDataTable` register the extra feature and row model, and teach `<au-data-table>` to render
  it. The default keeps every existing call site unchanged.
- **RTL support for pinned columns.** Pinned offsets stay physical (`style.left`/`style.right`):
  in a left-to-right layout `start` is left. No Aurora screen runs right-to-left today.
- **Adopting `createTableHook`/`injectAppTable`.** See Decision 1.
- **Migrating hand-written TanStack code of external applications.** The framework does not
  infer: the upgrade note tells developers to regenerate and to migrate their own imports.

## Decisions

### 1. A type-and-re-export facade in one file of the data-table module

`frontend/src/@aurora/components/data-table/lib/table-engine.ts`, exported from the module's
`index.ts` (HR-BARRELS-005: consumers import from `@aurora`, never by deep path):

```ts
export const auroraTableFeatures = tableFeatures({
  rowSortingFeature, rowPaginationFeature, columnFilteringFeature,
  columnVisibilityFeature, columnOrderingFeature, columnPinningFeature,
  rowSelectionFeature, columnSizingFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});
export type AuroraFeatures = typeof auroraTableFeatures;

export type AuroraCellContext<T extends RowData, V = unknown> = CellContext<AuroraFeatures, T, V>;
export type AuroraHeaderContext<T extends RowData, V = unknown> = HeaderContext<AuroraFeatures, T, V>;
export type AuroraColumnDef<T extends RowData, V = unknown> = ColumnDef<AuroraFeatures, T, V>;
export type AuroraTable<T extends RowData> = Table<AuroraFeatures, T>;
export type AuroraRow<T extends RowData> = Row<AuroraFeatures, T>;
export type AuroraColumn<T extends RowData, V = unknown> = Column<AuroraFeatures, T, V>;

export {
  flexRenderComponent as auroraRenderComponent,
  injectFlexRenderContext as injectAuroraRenderContext,
  FlexRender as AuroraRender,
};
```

The exact feature-slot names and the filter/sort function registries are confirmed against
`table-core/dist/` during implementation (the guide warns that `'auto'` resolves only registered
functions: if a column uses a built-in by name, that built-in is registered in the same call).

Names: `auroraRenderComponent` and `injectAuroraRenderContext` (not `auroraCell` /
`injectAuroraCellContext`) because both serve headers as well as cells — `HeadSelection`,
`SortButton` and three header components read a `HeaderContext` through the same helper.
`injectAuroraRenderContext` stays generic over the context type (a pure re-export), so a caller
writes `injectAuroraRenderContext<AuroraCellContext<IamTag>>()`.

Alternatives considered:

- *Port + adapter (DI interface, Aurora-owned table model).* Rejected with the owner: every
  generated cell would go through a mapping layer to shield against a library that `@aurora`
  already owns; HR-PORTS-001 does not ask for it (it governs `@aurora → app` inversions, not a
  third-party dependency of `@aurora`).
- *`createTableHook` (v9's own app-convention factory).* It binds features and component
  registries once and returns `injectAppTable` plus a feature-bound column helper. It would
  replace `useDataTable`'s construction path and change how columns are declared in every
  generated file — a template-shape change far larger than the problem. The aliases give the
  same "features fixed once" property with no change to column declarations.
- *Keep importing TanStack in generated code and only fix types.* Rejected: the next major breaks
  the same 206 files again.

### 2. `useDataTable` builds with `injectTable`; state reads move to atoms

`createAngularTable` → `injectTable(() => ({ features: auroraTableFeatures, columns, data, state,
on*Change }))`. Columns are resolved outside the initializer (`computed` over
`config.columns`) and read inside it, so the initializer reruns only when data, columns or state
change. Every `on*Change` callback resolves both updater forms before calling the atom setter
(`typeof next === 'function' ? next(current) : next`) — today's behavior, kept explicit.
`useDataTable` already runs in field initializers of the list components; a verification task
confirms every caller (the three presets, `grid-pick-dialog`, `grid-select-multiple-elements`,
`report-viewer`) runs in an injection context, and moves any that does not.

`table.getState().x` → `table.atoms.x.get()` (`<au-table-pagination>`, `<au-column-toggle>`,
`<au-data-table-views>`). Atom reads are signal-backed, so templates and `computed` track them.

### 3. Pinning: engine `start`/`end` inside, `left`/`right` at the edges Aurora owns

Inside `@aurora`, everything that talks to the engine uses `start`/`end`: the pinning atom's state
and seed (`{ start: [], end: [] }`), `derivePinningState`, `column.pin('start')`,
`getIsPinned() === 'start'`, `getStart('start')`, `getAfter('end')`, `getStartLeafColumns()`.

Two Aurora-owned vocabularies keep `left`/`right`, because they are contracts other code and
stored data depend on:

- `StickySide` (`sticky: 'left' | 'right'` on `DataTableColumnDef`) — declared in hand-written
  lists and in report columns. `derivePinningState` maps `LEFT → start`, `RIGHT → end`.
- `ColumnLayout.columnPinning` — the persisted shape in `sessionStorage` and in saved views
  (`tools/table-view`). `<au-column-toggle>` maps `left ↔ start`, `right ↔ end` when it saves and
  applies a layout. No data migration, and an application's own `DataTableLayoutStore` binding
  keeps compiling.

The mapping is two pure functions in `components/data-table/lib/` (a file beside
`column-helpers.ts`, unit-tested), NOT in the facade: the facade stays types and re-exports.

Alternative considered: switch the persisted layout to `{ start, end }`. Rejected: it needs a
data migration of `tools_table_view` rows and a read-time fallback for `sessionStorage`, and it
lets an engine vocabulary leak into a stored contract — the coupling this change removes.

### 4. Selection checkboxes compute indeterminate explicitly

`[indeterminate]="table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()"` in
`head-selection`, `grid-pick-dialog` and `grid-select-multiple-elements` (finding 3).

Whether `au-row-selection`/`au-head-selection` still need `ChangeDetectionStrategy.Eager` is NOT
decided here. v9 reads selection through signal-backed atoms, so OnPush may now refresh sibling
rows on "select all" — or may not, if `row.getIsSelected()` is evaluated outside a tracked
context. A task measures it in the browser: switch to OnPush, select all, check that every row
checkbox updates. Keep `Eager` if it does not; if it does, drop `Eager` and update the
`frontend/CLAUDE.md` paragraph that names these cells as the only `Eager` case.

### 5. Templates emit the facade; `importManager` merges it into the `@aurora` import

The four templates replace their `path: '@tanstack/angular-table'` entries with
`{ items: [...], path: '@aurora' }` entries (`auroraRenderComponent`, `injectAuroraRenderContext`,
`type AuroraCellContext`). `importManager` already merges items sharing a path, so the output has
a single `@aurora` import per file. The template SHAPE (which files, which columns, which
preservation regions) does not change, so this is not a generation-contract change under the
Architectural Artifact Gate.

### 6. Regeneration and mirror

`pnpm cli:build` first (the global `catalyst` runs `packages/cli/dist`), then `catalyst generate`
for every frontend module of this repository, reconciling `.origin` files per
`catalyst-cli/references/origin-conciliation.md` (HR-CODEGEN-001: generated files are editable;
relevance first — the only hunk this change brings is the import/alias swap). The 12 hand-written
files are migrated by hand. Then `pnpm --dir packages/cli install` and
`node scripts/packager/publish.mjs` to regenerate the CLI scaffold mirror, including the reporting
package files under `packages/cli/src/templates/frontend/packages/reporting/` (HR-ARTIFACTS-001:
tracked with a drift gate, never edited by hand).

### 7. Test strategy (TDD, Complex tier)

- Facade: a spec `lib/table-engine.spec.ts` pins the contract — the re-exported helpers are the
  engine's functions (`toBe`), and a table built with `auroraTableFeatures` exposes
  `getSize`, `pin`, `toggleAllRowsSelected`, `getIsSorted`, `setPageIndex`, `setColumnOrder`,
  `toggleVisibility`, `setFilterValue`. Type-level contract (aliases take no features parameter)
  is pinned with `expectTypeOf` in the same spec.
- Pinning mapping: unit spec of the two mapping functions and of `derivePinningState` (written
  red first against `start`/`end`).
- Column toggle: existing `column-toggle.component.spec.ts` extended — applying a `{ left: [...] }`
  layout pins to `start`; saving produces `{ left, right }` only.
- Selection: spec of `head-selection` for the three states (none / some / all).
- `useDataTable`: existing specs migrated; one added for the shared feature set.
- Templates: CLI tests under `packages/cli/test/codegen/frontend/` — a new test asserts that no
  emitted file of the four templates contains `@tanstack/angular-table`; golden fixtures under
  `test/generator/handlers/__fixtures__/` are updated by regeneration, not by hand.
- Runners: `pnpm --filter aurora-front test --include=<glob> --watch=false` (scoped),
  `pnpm --filter aurora-front build`, `pnpm cli:test`.

## Risks / Trade-offs

- [Methods detached from their prototype fail at runtime, not at compile time] → grep `@aurora`
  for destructured or bare-passed row/column/cell/header methods (`.map(row.get…)`,
  `const { get… } =`) during the migration and run the browser pass over every table kind.
- [A list component calls a preset outside an injection context → runtime NG0203] → verification
  task over every `useDataTable`/`usePaginatedDataTable`/`useStaticDataTable` caller; the
  generated list calls it from field initializers.
- [`'auto'` sort/filter resolution finds no registered built-in → silent no-op] → confirm the
  registries against `table-core/dist` and test sorting and filtering on a static table
  (`useStaticDataTable`, client-side pipeline) in the browser pass.
- [External applications break on upgrade] → expected and declared BREAKING; the docs note
  (acceptance criterion #9) states: regenerate frontend modules, migrate hand-written
  `@tanstack/angular-table` imports to `@aurora`.
- [Bundle size] → v9 is tree-shakeable per feature; registering eight features should not exceed
  v8's all-in bundle. The production build budget check catches a regression.

## Migration Plan

Single PR to `main`. Order: facade + `@aurora` migration (frontend compiles with v9) → templates
→ regeneration → hand-written app files → mirror → browser pass. Rollback: revert the PR; no data
or stored layout changes shape, so nothing persists past a revert.
