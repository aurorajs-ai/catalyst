# data-table-responsive Specification

## Purpose

The `<au-data-table>` shared component (`frontend/src/@aurora/components/data-table/`) provides a responsive data-table experience for ALL list pages and embedded grids. It guarantees: (a) sticky horizontal anchoring of selected columns (typically actions and selection) so they remain visible during horizontal scroll on narrow viewports, (b) layout stability across pagination so column widths do not jump between pages, (c) graceful truncation of overflowing text in elastic columns with native browser tooltip, and (d) reactive recomputation of sticky offsets when column visibility changes via the column-toggle UI. The component is consumed directly by standalone list-components and indirectly via `<au-grid-select-multiple-elements>` and `<au-grid-pick-dialog>`, both of which forward the appropriate `surface` so sticky cell backgrounds match the surrounding container.

## Requirements

### Requirement: Sticky columns SHALL anchor to a horizontal edge

The `<au-data-table>` component MUST render columns that are pinned to the left edge of the scroll wrapper anchored to the left edge, and columns pinned to the right edge anchored to the right edge. Pinning state is owned by TanStack Table's column pinning feature (`enableColumnPinning: true`); columns whose `DataTableColumnDef` declares `sticky: 'left' | 'right'` MUST seed the initial pinning state at table construction time. Subsequent pinning changes (via the column-toggle UI or imperative `column.pin(...)` calls) MUST update the rendered layout. Sticky behavior applies to both the `<th>` and the `<td>` of the column. Multiple pinned columns on the same edge MUST stack with cumulative offsets read from `column.getStart('left')` and `column.getAfter('right')` so they render contiguously without overlap.

#### Scenario: Single pinned-left column remains visible during horizontal scroll

- **WHEN** a table has a column pinned to the left (either declared via `sticky: 'left'` or pinned at runtime) and the viewport is narrower than the table's `min-width`
- **THEN** the user scrolls horizontally and the pinned-left column remains anchored at the left edge while non-pinned columns scroll under it

#### Scenario: Two contiguous pinned-left columns render with cumulative offsets

- **WHEN** the column array is `[actions(size=50, pinned-left), select(size=40, pinned-left), ...data]`
- **THEN** `actions` renders at `left: column.getStart('left') = 0` and `select` renders at `left: column.getStart('left') = 50px`, both visually contiguous and anchored at the left edge during horizontal scroll

#### Scenario: Pinned-right column remains visible during horizontal scroll

- **WHEN** a table has a column pinned to the right and the viewport is narrower than the table's `min-width`
- **THEN** the column remains anchored at the right edge of the scroll wrapper while non-pinned columns scroll under it

#### Scenario: Pinning state declared via `sticky` initializes the table

- **WHEN** `useDataTable` (or `usePaginatedDataTable`) receives columns with `sticky: 'left'` declared on `actions` and `select`
- **THEN** TanStack's column pinning state is initialized with `{ left: ['actions', 'select'], right: [] }` and the table renders both columns as pinned without any subsequent imperative pin call

### Requirement: Table layout SHALL be stable across pagination

The `<au-data-table>` MUST apply `table-layout: fixed` and `width: 100%` to the underlying `<table>` element so column widths are determined by the header row and do not change when the row contents change. The table MUST also declare a `min-width` equal to the sum of `minSize` (or `size` for rigid columns) of all currently visible columns, ensuring that the table never collapses below the minimum required width to display its columns.

#### Scenario: Column widths do not change when changing pages

- **WHEN** a paginated table renders page 1 with short text in a column and the user navigates to page 2 with long text in the same column
- **THEN** the column width on page 2 is identical to the column width on page 1, and any overflow is handled by truncation rather than column resize

#### Scenario: Table fills the wrapper when total column widths are smaller than viewport

- **WHEN** the sum of all visible column `size` values is less than the wrapper width
- **THEN** the table stretches to `width: 100%` of the wrapper, with elastic columns absorbing the surplus space proportionally

#### Scenario: Table forces horizontal scroll when total minimum widths exceed viewport

- **WHEN** the sum of all visible column `minSize` (or `size` for rigid columns) is greater than the wrapper width
- **THEN** the table maintains its `min-width` and the wrapper exposes a horizontal scroll bar

### Requirement: Elastic columns SHALL truncate overflowing content with native tooltip

A column is considered elastic when its `DataTableColumnDef` declares both `size` and `minSize` with `minSize < size`. Elastic columns MUST render their `<td>` content with truncation (`overflow: hidden`, `text-overflow: ellipsis`, `white-space: nowrap`) and MUST expose the resolved cell text via a `title` attribute on the `<td>` so the browser displays a native tooltip on hover when content is truncated.

#### Scenario: Long text in an elastic column is truncated with ellipsis

- **WHEN** an elastic column with `size=200, minSize=120` receives a cell value whose rendered width exceeds the current column width
- **THEN** the cell content is clipped with a trailing ellipsis (`…`) and the full text is preserved in the `title` attribute of the `<td>`

#### Scenario: Hovering a truncated cell shows the full text via native tooltip

- **WHEN** a user hovers a truncated cell in an elastic column
- **THEN** the browser displays the native tooltip with the full text after the standard hover delay

#### Scenario: Rigid columns do not apply truncation

- **WHEN** a column declares only `size` (without `minSize`) — i.e., it is rigid
- **THEN** the column's `<td>` does not apply truncation classes and does not set the `title` attribute

### Requirement: Custom cells SHALL be able to opt out of truncation

A column whose `DataTableColumnDef` declares `meta: { overflow: 'visible' }` MUST render its `<td>` with `overflow: visible`, and the truncation classes MUST be omitted on that `<td>`. This allows custom cells with floating UI (dropdowns, popovers, menus) to escape the cell boundary without being clipped.

#### Scenario: Action menu inside a custom cell is not clipped

- **WHEN** a column declares `meta: { overflow: 'visible' }` and its cell renders a button that opens a dropdown menu
- **THEN** the dropdown can extend beyond the `<td>` boundary without being clipped by the cell's overflow rules

#### Scenario: Override does not affect truncation in other columns

- **WHEN** one column declares `meta: { overflow: 'visible' }` and another elastic column does not
- **THEN** only the column with the override skips truncation; the elastic column without override still truncates and shows tooltips

### Requirement: Sticky offsets SHALL recalculate when column visibility or pinning changes

The cumulative offsets used to position pinned columns MUST be derived from the live pinning state and the visible-column set (e.g., `column.getStart('left')` already accounts for hidden columns). When the user toggles a column's visibility OR changes its pinning state, the offsets of remaining pinned columns MUST update to reflect the new layout immediately.

#### Scenario: Hiding a pinned-left column shifts subsequent pinned-left columns

- **WHEN** the visible pinned columns are `[actions(size=50), select(size=40), ...]` and the user hides `actions` via the column toggle
- **THEN** `select` recomputes its offset to `column.getStart('left') = 0` instead of `50px`

#### Scenario: Showing a hidden pinned column restores the original offset chain

- **WHEN** a pinned-left column is hidden, then re-shown via the column toggle
- **THEN** `column.getStart('left')` for all pinned-left columns returns to the original cumulative sequence

#### Scenario: User pins a previously unpinned column

- **WHEN** the visible columns are `[actions(pinned), select(pinned), name, email]` and the user pins `email` via the column-toggle lock button
- **THEN** the table reorders to `[actions, select, email, name]`, and `email.getStart('left') = 90px` (sum of actions + select)
