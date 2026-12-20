# data-table-user-pinning Specification

## Purpose

The `<au-column-toggle>` popover (paired with the shared `<au-data-table>`) lets the user pin or unpin columns at runtime, drag-reorder columns within their zone (sticky-left or scrollable), and persist the resulting layout per route+tableId in `localStorage`. Pinning is implemented via TanStack Table's native `enableColumnPinning`, so the invariant "pinned columns form a contiguous group at the chosen edge" is enforced by the library and the cumulative offsets read back through `column.getStart('left')` are pre-calculated. Columns whose `DataTableColumnDef.sticky` was declared by the developer are treated as **hard locks** — non-removable from the toggle UI — to preserve dev-declared UX intent. User-pinned columns are **soft locks** — freely toggleable. A non-blocking soft warning appears in the popover header when the sum of pinned column widths exceeds 50% of the viewport, advising the user without preventing further pinning.

## Requirements

### Requirement: Lock toggle SHALL pin a column in runtime

The `<au-column-toggle>` component MUST allow the user to pin or unpin a column at runtime by clicking the lock button on each item. Clicking the lock on an unpinned column MUST pin it to the table engine's `start` region (the left edge in a left-to-right layout), which moves the column to the left pinned zone and reorders the table accordingly. Clicking the lock on an unpinned column whose column definition does NOT declare `sticky` MUST be allowed (soft lock). The component MUST treat declared sticky columns as hard locks (see separate requirement).

#### Scenario: User pins a previously unpinned column

- **WHEN** the user clicks the unlock icon next to a column that is currently unpinned and has no declared `sticky` in its `DataTableColumnDef`
- **THEN** the column becomes pinned to the left, the icon switches to the lock state, and the table reorders so the newly pinned column appears at the end of the left pinned zone

#### Scenario: User unpins a soft-locked column

- **WHEN** the user clicks the lock icon on a column that the user previously pinned (i.e., `sticky` was NOT declared in its column definition)
- **THEN** the column is unpinned, returns to the scroll zone, and the icon switches back to the unlock state

### Requirement: Declared sticky columns SHALL be hard locks

A column whose `DataTableColumnDef.sticky` is set at declaration time MUST be rendered with a distinct visual treatment in the column-toggle (e.g., lock icon with a dot indicator) and MUST NOT respond to clicks. The user CAN NOT unpin these columns from the toggle UI. The dev-declared sticky intention is preserved across the entire session.

#### Scenario: User attempts to unpin a declared sticky column

- **WHEN** the user clicks the lock indicator on a column that was declared with `sticky: 'left'` in its `DataTableColumnDef`
- **THEN** nothing happens — the column remains pinned and the indicator remains in its locked state

#### Scenario: Visual differentiation between hard and soft locks

- **WHEN** the column-toggle popover is open
- **THEN** declared sticky columns render with a lock-with-dot icon (or equivalent badge) AND `pointer-events: none`/no `tabindex`, while user-pinned columns render with a normal lock icon that is interactive

### Requirement: Drag and drop SHALL be restricted to within the same zone

The column-toggle MUST render its items in TWO independent `cdkDropList` containers — one for the pinned-left zone and one for the scroll zone — separated by a visible divider. The two lists MUST NOT be connected via `cdkDropListConnectedTo`. As a result, dragging an item from one zone MUST NOT allow dropping it in the other zone. Cross-zone transitions MUST happen exclusively through the lock toggle button.

#### Scenario: User drags an item within the pinned zone

- **WHEN** the user drags a pinned column above or below another pinned column within the pinned-left zone
- **THEN** the order of pinned columns updates to reflect the drop position, and the table reorders the pinned-left columns accordingly

#### Scenario: User drags an item within the scroll zone

- **WHEN** the user drags an unpinned column above or below another unpinned column within the scroll zone
- **THEN** the order of unpinned columns updates to reflect the drop position, and the table reorders the scroll columns accordingly

#### Scenario: User attempts to drag a pinned item to the scroll zone

- **WHEN** the user drags an item from the pinned zone and releases it over the scroll zone
- **THEN** the drop is rejected (CDK does not register a drop because the lists are not connected) and the item snaps back to its original position

### Requirement: Pinned columns SHALL form a contiguous group

The data table MUST guarantee that pinned columns appear contiguously at the chosen edge (left or right). It MUST NOT be possible to render a non-pinned column between two pinned columns of the same edge. This invariant is enforced by TanStack's column pinning, which automatically reorders the column array when a pin state changes.

#### Scenario: User pins a column not adjacent to existing pinned columns

- **WHEN** the visible columns are `[actions(pinned), select(pinned), name, email, status]` and the user pins `status`
- **THEN** the table renders columns in the order `[actions, select, status, name, email]` — `status` joins the contiguous pinned-left group at its end, not in its original position

#### Scenario: User unpins a column from the middle of the pinned group

- **WHEN** the visible columns are `[actions(pinned), email(pinned), select(pinned), name, status]` and the user unpins `email`
- **THEN** the table renders columns in the order `[actions, select, name, email, status]` — `email` returns to the scroll zone immediately after the last pinned column, and the pinned group remains contiguous

### Requirement: Toggle SHALL warn when pinned width exceeds 50% of viewport

The column-toggle component MUST compute the ratio of total pinned-column width to the wrapper viewport width. When this ratio exceeds `0.5`, the popover MUST display a non-blocking warning indicator near the "Manage Columns" header indicating that pinned columns occupy a significant portion of the viewport. The warning MUST NOT prevent any user action.

#### Scenario: Pinned columns occupy less than 50% of viewport

- **WHEN** the sum of pinned column widths is less than 50% of the wrapper width
- **THEN** no warning is displayed in the column-toggle popover

#### Scenario: Pinned columns exceed 50% of viewport

- **WHEN** the sum of pinned column widths exceeds 50% of the wrapper width
- **THEN** a non-blocking warning indicator (text or badge) appears near the popover header, but the user can still pin additional columns without the action being prevented

### Requirement: Toggle state SHALL last for the browser session

The component MUST keep the user's column visibility, order and pinning state for the browser tab session only, keyed by the table's `tableId` alone, through a layout store the application binds; the scaffold store uses `sessionStorage`, and no layout is kept in `localStorage` or on the server. A kept layout MUST be restored before the declared defaults, and "Reset to default" MUST clear it.

#### Scenario: User pins a column, refreshes the page, and returns

- **WHEN** the user pins a column on a list page, then refreshes the browser tab
- **THEN** the column remains pinned after the page reloads, with its position and visibility preserved

#### Scenario: User clicks "Reset to default"

- **WHEN** the user clicks the "Reset to default" button in the column-toggle popover
- **THEN** the kept layout for the current `tableId` is cleared AND the table state returns to the defaults derived from the column definitions (visibility, order, pinning)

#### Scenario: Two distinct tables on the same route keep their state independently

- **WHEN** two `<au-column-toggle>` components on the same route are given different `tableId` inputs (e.g. `businessPartnerPortal.legalEntityContact.list` and `businessPartnerPortal.legalEntityExtractionField.list`, both embedded in the legal entity detail)
- **THEN** their states are stored under different keys and do not interfere with each other

#### Scenario: Key does not change with the URL

- **WHEN** the user changes the query string of a list (e.g. `?sort=-createdAt`) or opens it from a different path
- **THEN** the column layout is read from and written to the same key, built from the `tableId` only

#### Scenario: Old route-based entry is abandoned

- **WHEN** localStorage holds a layout saved under the previous `router.url`-based key and the list loads with `tableId` `iam.tag.list`
- **THEN** that entry is not read, the declared defaults apply, and no migration runs

#### Scenario: The layout is stored in sessionStorage only

- **WHEN** the user hides a column of `iam.tag.list`
- **THEN** the layout is written to `sessionStorage` and nothing is written to `localStorage` or to the server

#### Scenario: A new session starts from the declared columns

- **GIVEN** a user who hid a column of `iam.tag.list` in an earlier browser session, or on another device
- **WHEN** the user opens `iam.tag.list` in a new browser tab session with no active view holding columns
- **THEN** the declared defaults apply

#### Scenario: A localStorage layout is not read

- **GIVEN** a user with a layout of `iam.tag.list` left in `localStorage` by an earlier version
- **WHEN** the user opens `iam.tag.list`
- **THEN** the declared defaults apply until the user changes the layout

### Requirement: The kept column layout SHALL keep its left/right pinning shape

The column layout handed to the layout store and stored in a saved view MUST express pinning as `left` and `right` column lists, whatever the engine's own pinning vocabulary. A layout read from a store or a saved view MUST be applied with `left` as the start region and `right` as the end region, so layouts kept before the engine upgrade keep applying without a data migration.

#### Scenario: A layout kept before the upgrade is applied

- **GIVEN** a saved view of `iam.tag.list` whose layout pins `name` under `left`, written before the engine upgrade
- **WHEN** the user applies that view
- **THEN** `name` is shown pinned at the left edge of the table

#### Scenario: Pinning a column saves a left/right layout

- **WHEN** the user pins `name` on `iam.tag.list`
- **THEN** the layout handed to the layout store lists `name` under `left` and holds no `start` or `end` key

#### Scenario: Declared sticky columns seed the pinned regions

- **WHEN** a list declares a column with `sticky: 'left'` and another with `sticky: 'right'`
- **THEN** the first renders pinned at the left edge and the second pinned at the right edge
