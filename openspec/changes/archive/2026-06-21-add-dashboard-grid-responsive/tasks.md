## 1. Breakpoint constants and responsive Gridstack options

- [x] 1.1 Add named constants beside `GRID_COLUMNS` / `CELL_HEIGHT` for the tablet (768) and phone (480) breakpoint widths, so the `columnOpts` config and the desktop-gate share one source of truth (D4). _(in `dashboard-grid.helpers.ts`: `DASHBOARD_TABLET_MAX_W`, `DASHBOARD_PHONE_MAX_W`.)_
- [x] 1.2 Add `columnOpts` to the `initGrid()` `GridStackOptions`: `breakpointForWindow: false`, `layout: 'moveScale'`, `breakpoints: [{ w: 768, c: 6 }, { w: 480, c: 1, layout: 'list' }]` (D1, D2). _(via `buildResponsiveColumnOpts()`.)_

## 2. Gate layout editing to desktop width

- [x] 2.1 In `AuDashboardGrid`, observe the grid's own rendered width (outside Angular's zone) and derive an `editableByWidth` flag that flips at the tablet breakpoint. _(ResizeObserver → `isEditableAtWidth(width)`.)_
- [x] 2.2 Make the effective static state `!(editMode() && editableByWidth)` so `applyEditMode()` keeps the grid static whenever the width is at/below tablet, even if `editMode()` is true (D3).
- [x] 2.3 Surface the desktop-width condition to the dashboard page (`editableByWidthChange` output) so its edit affordances (Edit/Save toggle, add-widget) are hidden below desktop and edit mode auto-exits on shrink (D3).

## 3. Tests (TDD — failing test first, then implementation)

- [x] 3.1 Unit test: `buildResponsiveColumnOpts()` includes the 768→6 and 480→1 breakpoints, `breakpointForWindow: false`, and `list` layout on phone.
- [x] 3.2 Unit test: `isEditableAtWidth()` allows editing only above the tablet breakpoint (tablet and phone are read-only).
- [x] 3.3 Editing-gated-below-desktop means no drag/resize fires below tablet → no collapsed-geometry save. Covered by 3.2 (the gate) + the grid forcing `setStatic` below desktop; verified live in the browser (editing unavailable at tablet/phone). _(A jsdom unit test for the no-emit path is infeasible — Gridstack drag/resize needs real layout DOM.)_

## 4. Verification

- [x] 4.1 Manual browser check at desktop / tablet / phone widths: 12 / 6 / 1 columns, phone widgets full-width and stacked, editing only available at desktop. _(Verified: grid-width-based, sidebar-aware; phone screenshot confirmed full-width stacking.)_
- [x] 4.2 Browser check: phone → desktop restores the 12-column multi-span layout (Gridstack per-column-count cache, driven reliably by the width observer's `grid.onResize()`), not a collapsed one. _(Verified end-to-end without manual triggers.)_
- [x] 4.3 Run `/code-review` in fresh context on the diff and fix confirmed findings before completion. _(Found + fixed: on a FRESH load at tablet/phone width the grid never emitted its seeded editability, leaving the page's edit affordances shown over a static grid — fixed with an initial `editableByWidthChange` emit after init. Plus a DRY cleanup of the edit/width combo. Re-verified in browser at desktop + tablet fresh loads.)_
