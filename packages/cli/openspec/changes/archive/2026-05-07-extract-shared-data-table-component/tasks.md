## 1. Locate the @aurora/components barrel and verify import path

- [x] 1.1 Find the existing public-API export file for `@aurora/components` (likely `aurora-catalyst/frontend/src/@aurora/components/index.ts` or a re-exported path through `@aurora/index.ts`). Confirm the convention used by existing components (e.g. `BooleanCell`, `TablePaginationComponent`) so `DataTableComponent` follows the same export pattern. **Resolved:** new file at `data-table/components/data-table.component.ts`; barrel re-export added in `data-table/index.ts`. Convention matches `table-pagination.component.ts` (per-component file with default export from the barrel).

## 2. Create the `<au-data-table>` runtime component

- [x] 2.1 Create `aurora-catalyst/frontend/src/@aurora/components/data-table/data-table.component.ts` with the API in design.md Decision 2. Standalone, signal-based, OnPush.
- [x] 2.2 Wire imports: `HlmTableImports`, `HlmSpinnerImports`, `FlexRenderDirective`. Generic `<T>`. Required `[table]` input, optional `[loading]`, `[emptyMessage]`, `[rowClickable]`. Output `(rowClick)<T>`.
- [x] 2.3 Template per design.md Decision 2 — scroll wrapper + `<table hlmTable>` + sticky header + `@for/@empty` body + `@if (loading())` spinner inside the empty `<td>`.
- [x] 2.4 Compute `columnCount` via the last header group's `headers.length` for the empty-state colspan.
- [x] 2.5 Export `DataTableComponent` from the `@aurora/components` barrel (path resolved in task 1.1).

## 3. Create the Storybook story

- [x] 3.1 Create `aurora-catalyst/frontend/src/@aurora/components/data-table/data-table.stories.ts` with stories: `Default` (with rows), `Empty` (no rows, not loading), `Loading` (no rows, loading), `RowClickable` (rows with single-pick behavior).
- [x] 3.2 Use a small fixture (`{ id, name, scope }` — same shape as the existing `grid-select-multiple-elements.stories.ts`) so the stories are self-contained.
- [x] 3.3 Verify the story renders correctly via `pnpm storybook` (or whichever script the project uses to launch Storybook).

## 4. Refactor `au-grid-select-multiple-elements` to consume `<au-data-table>`

- [x] 4.1 In `aurora-catalyst/frontend/src/@aurora/components/grid-select-multiple-elements/grid-select-multiple-elements.component.ts`, replace the `<div class="max-h-[700px] ..."><table hlmTable>...</table></div>` block (the linked-rows table) with `<au-data-table [table]="binding.table" [loading]="loading().linked" [emptyMessage]="emptyLinkedMessage()" />`.
- [x] 4.2 Add `DataTableComponent` to the `imports` array; drop `HlmTableImports` if no longer referenced elsewhere in the template.
- [x] 4.3 Remove the now-redundant manual `@if (loading().linked) { spinner } @else { @for ... }` branching that was added in `grid-multi-render-as-shell-section` (the new component handles it correctly via the `@empty` + spinner path).

## 5. Refactor `au-grid-pick-dialog` to consume `<au-data-table>`

- [x] 5.1 In `aurora-catalyst/frontend/src/@aurora/components/grid-pick-dialog/grid-pick-dialog.component.ts`, replace the inline `<table>` block with `<au-data-table [table]="binding.table" [loading]="loading()" [emptyMessage]="emptyMessage()" [rowClickable]="canPickRow" (rowClick)="onRowClick($event)" />`.
- [x] 5.2 Define `protected readonly canPickRow = (row: Row<T>) => !this.multi() && row.getCanSelect()` to encapsulate the predicate.
- [x] 5.3 Adjust `onRowClick` if needed — the new signature receives `T` (row.original), not `Row<T>` or the raw click event.
- [x] 5.4 Add `DataTableComponent` to the `imports` array; drop `HlmTableImports` if no longer used.

## 6. Refactor the codegen list-component template

- [x] 6.1 In `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`, replace the `<div class="max-h-[700px] ..."><div hlmTableContainer><table hlmTable>...</table></div></div>` block with `<au-data-table [table]="paginated.table" [loading]="paginated.loading()" [emptyMessage]="t('<bcKebab>.<modKebab>.No<modNamesPascal>Found')" />`.
- [x] 6.2 Add `'DataTableComponent'` to the `auroraImports` array (always — every list emits a table).
- [x] 6.3 Add `'DataTableComponent'` to the `componentImports` array (passed to `@Component.imports`).
- [x] 6.4 Drop `'HlmTableImports'` from `auroraImports` and `componentImports` IF no other markup at the list level uses it. Verify by inspecting the regenerated output.

## 7. Build, regen, and verify byte-equivalence

- [x] 7.1 Run `pnpm build` from the CLI repo. Confirm clean exit.
- [x] 7.2 Regenerate `iam/permission`, `iam/role`, `iam/account`, `iam/tenant`, `iam/bounded-context`, `iam/tag`, `iam/user`. Confirm each list-component template shrinks (less inline markup) and uses `<au-data-table>`.
- [x] 7.3 Run `pnpm exec tsc --noEmit -p tsconfig.app.json` in the frontend. Zero errors expected.

## 8. Browser verification

- [x] 8.1 Open `/iam/permission` (standalone list, ~525 rows). Confirm visual identity to pre-change. Paginate, search, sort. No regressions.
- [x] 8.2 Open `/iam/bounded-context` (standalone list with embed children). Confirm visual identity. Open `/iam/bounded-context/edit/<id>` and verify the embed `<au-permission-list mode="embed">` still renders correctly inside the section card.
- [x] 8.3 Open `/iam/role/edit/<id>` (m2m widget). Paginate the linked permissions table — confirm no scroll-yank (regression check from previous change). Search a known permission — confirm it filters and resets pagination. Open the Link dialog, paginate, search, single-pick a candidate.
- [x] 8.4 Visual diff of pre-change vs post-change screenshots for at least 2 list views. Should be byte-identical at the rendered DOM level.

## 9. Archive memo

- [x] 9.1 Document the migration: 50+ lines of inline `<table>` markup per list-component → 1-line `<au-data-table>` reference. The visual output is unchanged; the maintenance surface collapses to one component.
- [x] 9.2 Note that the bugs fixed in `grid-multi-render-as-shell-section` (loading-replaces-rows blink, search-after-pagination empty-page) are now structurally prevented: a single component owns the behavior and cannot drift across the three call sites.
- [x] 9.3 Run `openspec validate extract-shared-data-table-component` to confirm well-formed.
