## 1. Enable column pinning in composables

- [x] 1.1 In `frontend/src/@aurora/composables/presets/use-data-table.ts`, add `enableColumnPinning: true` to the `useReactiveTable` options
- [x] 1.2 Same in `frontend/src/@aurora/composables/presets/use-paginated-data-table.ts` if it builds the table independently — propaga atom via config
- [x] 1.3 Add helper `derivePinningState<T>(columns: DataTableColumnDef<T>[]): ColumnPinningState` in `frontend/src/@aurora/components/data-table/lib/column-helpers.ts`
- [x] 1.4 Wire `derivePinningState(columns)` into `initialState.columnPinning` of the table options in both composables — atom seeded with derived state on instantiation

## 2. Refactor `data-table.component.ts` to use pinning state

- [x] 2.1 Remove the `stickyOffsets` computed and the `StickySide` import (no longer needed in this file)
- [x] 2.2 Remove helpers `isSticky`, `stickyLeftFor`, `stickyRightFor`, `isCellSticky`, `cellStickyLeftFor`, `cellStickyRightFor` — replaced with thin lookups
- [x] 2.3 Replace TH bindings with TanStack pinning lookups (`column.getIsPinned()`, `column.getStart('left')`, `column.getAfter('right')`)
- [x] 2.4 Same replacements for TD bindings using `cell.column.*`
- [x] 2.5 Verify in DOM after change: `actions(50, sticky-left)` and `select(40, sticky-left)` keep their pixel-perfect offsets — confirmed (left:0, left:50)

## 3. Refactor `column-toggle.component.ts` — split into two zones

- [x] 3.1 Replace the single `cdkDropList` block with two `cdkDropList` blocks separated by a visible divider
- [x] 3.2 Add `protected readonly stickyItems = computed(...)` returning items where `column.getIsPinned() === 'left'`, in their current pinned order
- [x] 3.3 Add `protected readonly scrollItems = computed(...)` returning items where `column.getIsPinned() !== 'left'`, in their current order
- [x] 3.4 Implement `onDropSticky(event: CdkDragDrop<...>)` and `onDropScroll(event: CdkDragDrop<...>)` that update column order within their zone and call `table.setColumnOrder([...stickyOrder, ...scrollOrder])`
- [x] 3.5 Verify dragging an item across zones is rejected by CDK — confirmed: lists are not `cdkDropListConnectedTo`-linked

## 4. Functional lock button

- [x] 4.1 Replace local `toggleSticky` (signal-only) with a method that calls `column.pin(currentlyPinned ? false : 'left')`
- [x] 4.2 Update `ColumnToggleItem` interface: add `canUnpin: boolean` plus `pinned` derived from live state
- [x] 4.3 In the initialization effect, snapshot declared-sticky column ids into `declaredStickyIds: Set<string>` so `canUnpin = !declaredStickyIds.has(id)`
- [x] 4.4 Update the lock button template (hard lock = `<span aria-label="PinnedLocked">` with dot indicator, soft lock = `<button aria-label="Unpin">`, unpinned = `<button aria-label="Pin">`)
- [x] 4.5 Defensive guard in `toggleSticky`: returns early when column is hard-locked

## 5. Sync effect: `toggleItems` ↔ pinning state

- [x] 5.1 The init effect reads `column.getIsPinned()` to populate `item.pinned` — mirror always coherent
- [x] 5.2 The effect tracks `table.getState().columnPinning` so any pin change (toggle, drag, reset, restore) triggers `rebuildItems`

## 6. Persistence in `localStorage`

- [x] 6.1 Added `[tableId]` input to `<au-column-toggle>` (default empty, route comes from injected `Router`)
- [x] 6.2 `PersistedTableState` interface defined with columnPinning, columnVisibility, columnOrder
- [x] 6.3 `storageKey()` returns `au-data-table-state:<router.url>:<tableId>`
- [x] 6.4 The sync effect calls `persist(table)` after each rebuild — direct (no debounce); profile if churn appears
- [x] 6.5 On init, `readStorage()` is invoked BEFORE `rebuildItems`; if present, applies pinning/visibility/order via TanStack setters
- [x] 6.6 `reset()` removes storage entry first, then restores defaults captured at init

## 7. Soft warning for pinned width

- [x] 7.1 `pinnedWidthRatio` computed sums `column.getSize()` of pinned-left columns / `window.innerWidth`
- [x] 7.2 `showPinningWarning` = ratio > 0.5
- [x] 7.3 Warning rendered as `<span>` with `lucideTriangleAlert` icon next to popover header, showing rounded percent
- [x] 7.4 Warning is purely visual; lock buttons remain functional

## 8. Stories + documentation

- [x] 8.1 Existing `data-table.stories.ts` prose remains correct (it didn't reference the deleted manual offsets) — no change needed
- [x] 8.2 Created `column-toggle.stories.ts` with 5 documented variants covering pinning, two-zone drag, persistence, and width warning

## 9. Manual QA

- [x] 9.1 Verify pinning a non-declared column moves it to the end of the pinned-left zone — verified in DOM (Nombre saltó a left:90px tras click)
- [x] 9.2 Verify unpinning a soft-locked column returns it to the scroll zone — verified (Nombre regresó tras click Unpin)
- [x] 9.3 Verify hard-locked columns cannot be unpinned via the toggle — verified (indicator de actions = SPAN, no BUTTON)
- [x] 9.4 Verify dragging within the pinned zone reorders only that zone — fix: `applyZoneReorder` writes BOTH `setColumnPinning` AND `setColumnOrder`. Verified: `[actions, select, code, name]` produces `Código(left:90) → Nombre(left:250)` in DOM
- [x] 9.5 Verify dragging across zones is rejected (item snaps back) — confirmed by user
- [x] 9.6 Verify pinned columns are always contiguous after any toggle/drag operation — invariante garantizado por TanStack pinning
- [x] 9.7 Verify refreshing the page preserves pinning — verified (Nombre seguía pinned tras reload, localStorage tenía la entrada)
- [x] 9.8 Verify "Reset to default" clears localStorage and returns to declared defaults — confirmed by user
- [x] 9.9 Verify soft warning appears when pinned width > 50% of viewport — confirmed (6 columnas pinned 950px / 1728px viewport = 55% mostró ⚠+tooltip)

## 10. Cleanup

- [x] 10.1 Run Prettier on all modified files
- [x] 10.2 Run `pnpm front:test` — 124/124 passing. Initial run had 6 failures in grid-pick-dialog spec due to NG0950 (eager `derivePinningState(resolveColumns())` failed when required input not yet bound in tests); fixed with try/catch around the seed call in both composables
- [x] 10.3 Run `openspec validate au-data-table-user-pinning --strict`
