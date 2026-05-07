## ADDED Requirements

### Requirement: Sticky columns SHALL anchor to a horizontal edge

The `<au-data-table>` component MUST render columns whose `DataTableColumnDef` declares `sticky: 'left'` anchored to the left edge of the scroll wrapper, and columns declaring `sticky: 'right'` anchored to the right edge. Sticky behavior applies to both the `<th>` and the `<td>` of the column. Multiple sticky columns on the same edge MUST stack with cumulative offsets so they render contiguously without overlap.

#### Scenario: Single sticky-left column remains visible during horizontal scroll

- **WHEN** a table has a column with `sticky: 'left'` and the viewport is narrower than the table's `min-width`
- **THEN** the user scrolls horizontally and the sticky-left column remains anchored at the left edge while non-sticky columns scroll under it

#### Scenario: Two contiguous sticky-left columns render with cumulative offsets

- **WHEN** the column array is `[actions(size=50, sticky='left'), select(size=40, sticky='left'), ...data]`
- **THEN** `actions` renders with `left: 0` and `select` renders with `left: 50px`, both visually contiguous and anchored at the left edge during horizontal scroll

#### Scenario: Sticky-right column remains visible during horizontal scroll

- **WHEN** a table has a column with `sticky: 'right'` and the viewport is narrower than the table's `min-width`
- **THEN** the column remains anchored at the right edge of the scroll wrapper while non-sticky columns scroll under it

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

### Requirement: Sticky offsets SHALL recalculate when column visibility changes

The cumulative offsets used to position sticky columns MUST be derived reactively from the current set of visible columns (e.g., via TanStack Table's `getVisibleHeaders()`). When a user toggles a column's visibility (via the column-toggle UI), the offsets of remaining sticky columns MUST update to reflect the new layout.

#### Scenario: Hiding a sticky-left column shifts subsequent sticky-left columns

- **WHEN** the visible columns are `[actions(sticky='left', size=50), select(sticky='left', size=40), ...]` and the user hides `actions` via the column toggle
- **THEN** `select` recomputes its offset to `left: 0` instead of `left: 50px`

#### Scenario: Showing a hidden sticky column restores the original offset chain

- **WHEN** a sticky-left column is hidden, then re-shown via the column toggle
- **THEN** the offsets of all sticky-left columns return to the original cumulative sequence
