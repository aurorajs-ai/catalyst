## MODIFIED Requirements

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
