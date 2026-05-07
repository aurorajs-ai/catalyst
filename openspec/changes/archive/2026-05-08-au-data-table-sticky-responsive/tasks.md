## 1. Type extension

- [x] 1.1 Add `sticky?: 'left' | 'right'` as top-level optional property to `DataTableColumnDef` in `frontend/src/@aurora/components/data-table/types.ts`
- [x] 1.2 Update the JSDoc of `DataTableColumnDef` to document `sticky` and the rigid/elastic distinction (presence of `minSize` < `size` denotes elastic)

## 2. Component: layout strategy

- [x] 2.1 In `frontend/src/@aurora/components/data-table/components/data-table.component.ts`, change the `<table>` element to apply `table-layout: fixed`, `width: 100%`, and a computed `min-width`
- [x] 2.2 Add `protected readonly tableMinWidth = computed(...)` that sums `minSize ?? size ?? 0` of all visible columns from `table().getVisibleHeaders()`
- [x] 2.3 Bind `[style.min-width.px]="tableMinWidth()"` on the `<table>` element

## 3. Component: sticky offsets

- [x] 3.1 Add `protected readonly stickyOffsets = computed(...)` returning a `Map<columnId, { side: 'left' | 'right'; offset: number }>` derived from visible columns
- [x] 3.2 Iterate visible columns left-to-right accumulating `cumulativeLeft`; for each column with `sticky: 'left'`, store its current offset and add its `getSize()` to the accumulator
- [x] 3.3 Iterate visible columns right-to-left accumulating `cumulativeRight`; for each column with `sticky: 'right'`, store its current offset and add its `getSize()` to the accumulator
- [x] 3.4 Apply `position: sticky`, computed `[style.left.px]` or `[style.right.px]`, and a background class to the `<th>` and `<td>` of sticky columns
- [x] 3.5 Apply z-index layering: body sticky cells `z-10`, head sticky vertical (existing) `z-20`, head sticky horizontal+vertical intersection `z-30`

## 4. Component: truncate + tooltip on elastic cells

- [x] 4.1 Add helper `protected isElastic(colDef: DataTableColumnDef<T>): boolean` returning `colDef.minSize !== undefined && colDef.minSize < (colDef.size ?? 150)`
- [x] 4.2 Add helper `protected hasOverflowVisible(colDef: DataTableColumnDef<T>): boolean` reading `colDef.meta?.overflow === 'visible'`
- [x] 4.3 Apply `truncate` Tailwind utility class on `<td>` when `isElastic(col) && !hasOverflowVisible(col)`
- [x] 4.4 Bind `[attr.title]` on `<td>` of elastic non-override columns using the resolved cell text (extract via `element.textContent` from the rendered cell, or fall back to the cell value if it is a primitive string)
- [x] 4.5 Verify that custom cells (`BooleanCellComponent`, `*ListActionsCell`) render correctly under truncate; add `meta: { overflow: 'visible' }` to action columns whose menus would be clipped — audit found no required overrides: boolean columns are rigid (size=80, no minSize) so truncate doesn't apply, and dropdown menus render via CDK portal outside the `<td>`

## 5. Stories

- [x] 5.1 Update `frontend/src/@aurora/components/data-table/components/data-table.stories.ts` adding case "Few columns (2-3) wide viewport" — verify elastic columns absorb surplus, no empty space
- [x] 5.2 Add case "Many columns wide viewport" — verify all columns visible, no horizontal scroll
- [x] 5.3 Add case "Many columns narrow viewport" — verify horizontal scroll, sticky-left columns remain anchored, truncation + tooltip work
- [x] 5.4 Use the `catalyst-component-story-composer` skill while authoring these cases

## 6. Migration: list-components in `iam/`

- [x] 6.1 `frontend/src/app/domains/admin/bounded-contexts/iam/tag/features/tag-list.component.ts` — add `sticky: 'left'` to `actions` and `select`; declare `minSize` on elastic data columns (name, description, etc.)
- [x] 6.2 `frontend/src/app/domains/admin/bounded-contexts/iam/user/features/user-list.component.ts` — same pattern; ensure `actions` column with menu has `meta: { overflow: 'visible' }` if needed (none required — see 4.5 audit)
- [x] 6.3 `frontend/src/app/domains/admin/bounded-contexts/iam/role/features/role-list.component.ts` — same pattern
- [x] 6.4 `frontend/src/app/domains/admin/bounded-contexts/iam/bounded-context/features/bounded-context-list.component.ts` — same pattern
- [x] 6.5 `frontend/src/app/domains/admin/bounded-contexts/iam/account/features/account-list.component.ts` — same pattern
- [x] 6.6 `frontend/src/app/domains/admin/bounded-contexts/iam/tenant/features/tenant-list.component.ts` — same pattern
- [x] 6.7 `frontend/src/app/domains/admin/bounded-contexts/iam/permission/features/permission-list.component.ts` — same pattern

## 7. Manual QA

- [x] 7.1 Verify all 7 listings: pagination causes no width jump (sample on page 1 vs page 2)
- [ ] 7.2 Verify all 7 listings on a narrow viewport (≤ 768px wide): horizontal scroll appears, `actions` and `select` remain anchored at left edge
- [ ] 7.3 Verify all 7 listings on a wide viewport (≥ 1400px): elastic columns absorb surplus, no empty space, sticky is transparent
- [ ] 7.4 Verify hover over truncated cells shows native tooltip with full content
- [ ] 7.5 Verify column-toggle: hide a sticky-left column → remaining sticky columns shift correctly; show it again → original offsets restored
- [ ] 7.6 Verify action menus and dropdowns inside cells are not clipped (override `meta: { overflow: 'visible' }` works)

## 8. Cleanup

- [x] 8.1 Run Prettier on all modified files
- [ ] 8.2 Run `pnpm front:test` to ensure no regressions in existing tests
- [x] 8.3 Run `openspec validate au-data-table-sticky-responsive --strict` — passes; also `tsc --noEmit -p tsconfig.app.json` is clean
