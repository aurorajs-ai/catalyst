# hub-launchpad Specification

## Purpose
TBD - created by archiving change add-hub-launchpad-personalization. Update Purpose after archive.
## Requirements
### Requirement: Favorites dock and all-apps grid render as two independent zones

The launchpad SHALL render two independent gridstack grids: a top favorites dock (single horizontal row, horizontally scrollable) and a bottom all-apps 2D grid. There is NO cross-grid drag between them.

Moving an app between the two zones SHALL be done exclusively via the star button on the card. Dragging a tile within either grid reorders tiles within that same grid only; no drag ever crosses the zone boundary.

#### Scenario: Favorites dock renders as a single scrollable row

- **GIVEN** an authenticated account with one or more favorite apps
- **WHEN** the launchpad loads
- **THEN** the favorites dock appears at the top as a single horizontal row
- **AND** the dock is scrollable horizontally when tiles overflow the viewport
- **AND** edge fading is applied to indicate scrollable content

#### Scenario: All-apps grid renders as a 2D layout with gravity

- **GIVEN** an authenticated account with one or more non-favorite apps
- **WHEN** the launchpad loads
- **THEN** the all-apps grid appears below the favorites dock as a 2D grid
- **AND** tiles compact upward with no empty space above them (`float:false`)
- **AND** no free gaps are left above any tile

### Requirement: The star button is the sole mechanism for moving an app between zones

The star button on each app card SHALL toggle `isFavorite` for the authenticated account, moving the app between the favorites dock and the all-apps grid. No drag or keyboard action SHALL move a tile across zone boundaries.

When an app is toggled, its stored position in the previous zone is discarded (x/y reset to null so the tile flow-places in its new grid). The change is applied optimistically and persisted via `saveMyLaunchpadLayout`. On mutation error the launchpad reverts to the prior state.

#### Scenario: Star click favorites an all-apps tile

- **GIVEN** an authenticated account viewing the launchpad with app `A` in the all-apps grid (`isFavorite=false`)
- **WHEN** the account clicks the star button on tile `A`
- **THEN** `A` moves to the favorites dock immediately (optimistic)
- **AND** a `saveMyLaunchpadLayout` call persists `A` with `isFavorite=true`
- **AND** after a reload `A` is rendered in the favorites dock

#### Scenario: Star click unfavorites a dock tile

- **GIVEN** an authenticated account with app `B` in the favorites dock (`isFavorite=true`)
- **WHEN** the account clicks the star button on tile `B`
- **THEN** `B` moves to the all-apps grid immediately (optimistic)
- **AND** a `saveMyLaunchpadLayout` call persists `B` with `isFavorite=false`
- **AND** after a reload `B` is rendered in the all-apps grid

#### Scenario: Save failure reverts the zone transfer

- **GIVEN** app `A` was toggled to favorites optimistically
- **WHEN** the `saveMyLaunchpadLayout` mutation fails
- **THEN** the launchpad reverts `A` to the all-apps grid with its prior state
- **AND** no partial change is persisted

### Requirement: Drag reorders tiles within each grid and the position is persisted

Within the favorites dock, drag SHALL reorder tiles in their horizontal row order. Within the all-apps grid, drag SHALL reorder tiles in their 2D position. Neither grid accepts drops from the other.

When a pointer drag settles, both grids' live layouts are read and merged into a single `saveMyLaunchpadLayout` call. The exact `(x, y)` of each tile in both grids MUST be persisted per app per account.

#### Scenario: Drag reorders tiles within the favorites dock

- **GIVEN** an authenticated account dragging tile `A` within the favorites dock
- **WHEN** the account drops tile `A` at a new position in the dock row
- **THEN** `A` moves to the new position immediately
- **AND** a `saveMyLaunchpadLayout` call persists the updated `(x, y=0)` order for all dock tiles

#### Scenario: Drag reorders tiles within the all-apps grid

- **GIVEN** an authenticated account dragging tile `C` within the all-apps grid
- **WHEN** the account drops tile `C` at a new cell
- **THEN** `C` settles at the dropped cell (gravity — tiles above compact upward)
- **AND** a `saveMyLaunchpadLayout` call persists the updated `(x, y)` for all app tiles

### Requirement: Reload reproduces the exact saved layout

On load, the launchpad SHALL reconstruct each tile's group membership and exact desktop position from the account's persisted preferences, so the rendered layout matches what was last saved.

The `my-preferences` query MUST return `x` and `y` (alongside `appId` and `isFavorite`) so the frontend can place tiles at their stored cells. There is no `sort` field — `(x, y)` is the only position state.

#### Scenario: Saved positions are restored on reload

- **GIVEN** an account previously saved layouts in both grids
- **WHEN** the account reloads the launchpad
- **THEN** each favorites tile is rendered in its saved dock order (`y=0`, `x=dock order`)
- **AND** each all-apps tile is rendered at its saved `(x, y)`
- **AND** no tile appears in the wrong grid

#### Scenario: Tiles with no stored position fall back to flow placement

- **GIVEN** an app the account has never placed (no preference row, or `x`/`y` null)
- **WHEN** the launchpad loads
- **THEN** that app is placed by the default flow order in its group
- **AND** no error occurs for the missing position

### Requirement: Responsive reflow is visual only and never persisted

At widths below the desktop breakpoint the launchpad SHALL reflow tiles visually but MUST NOT persist any position authored at a non-desktop width; exactly one canonical desktop layout is stored.

Editing and saving are gated to desktop width, mirroring the dashboard grid's width gate.

#### Scenario: Narrow-width viewing does not overwrite the canonical layout

- **GIVEN** an account with a saved desktop layout
- **WHEN** the account opens the launchpad at tablet or phone width and the grid reflows
- **THEN** no `saveMyLaunchpadLayout` call is made from the reflow
- **AND** the stored desktop positions are unchanged

#### Scenario: Editing affordances are hidden below desktop width

- **GIVEN** the launchpad rendered below the desktop breakpoint
- **WHEN** the account interacts with the grid
- **THEN** drag editing is disabled (the grid is static at that width)
- **AND** no position change can be persisted

### Requirement: Keyboard-accessible reordering within each grid

Reordering within each grid SHALL be fully operable from the keyboard (WCAG 2.1.1), through the same persistence path the pointer drag uses.

The grip MUST be a focusable interactive control: Enter or Space grabs the tile, arrow keys move it one cell at a time within the same grid (dock: left/right only; all-apps: 2D), Escape cancels and restores the pre-grab position, and Enter/Space commits. An `aria-live` region MUST announce grab, each move, cancel, and commit. Keyboard moves operate within ONE grid only — cross-zone moves are not possible via keyboard (use the star button instead).

#### Scenario: Keyboard grab, move, and commit within all-apps persists like a pointer drag

- **GIVEN** an authenticated account with the grip of tile `D` focused in the all-apps grid
- **WHEN** the account presses Enter to grab, presses ArrowRight twice, then presses Enter to commit
- **THEN** `D` moves two cells to the right within the all-apps grid
- **AND** the same optimistic update + `saveMyLaunchpadLayout` the pointer path uses is invoked
- **AND** each step is announced via the `aria-live` region

#### Scenario: Escape cancels a keyboard move without persisting

- **GIVEN** tile `D` is grabbed via the keyboard and moved one cell
- **WHEN** the account presses Escape
- **THEN** `D` returns to its pre-grab position
- **AND** no save is performed
- **AND** the cancellation is announced

#### Scenario: Keyboard moves in the dock are horizontal only

- **GIVEN** a favorites dock tile `F` is grabbed via the keyboard
- **WHEN** the account presses ArrowUp or ArrowDown
- **THEN** `F` does not move (vertical moves are no-ops in the single-row dock)
- **AND** `F` can be moved left or right within the dock row

### Requirement: Launchpad layout persistence is scoped to the authenticated account

The `saveMyLaunchpadLayout` handler SHALL resolve the owning account exclusively from the JWT principal via `@CurrentAccount()` and MUST ignore any account identifier present in the request payload (BR-HUB-APP-ACCOUNT-001).

An account can neither read nor mutate another account's launchpad layout. The save is a full-replace upsert keyed by `(appId, accountId)` where `accountId` is always the principal, range- and count-guarded before any database write.

#### Scenario: A client-supplied account id is ignored

- **GIVEN** an authenticated account `principalA`
- **WHEN** a `saveMyLaunchpadLayout` request includes an injected `accountId` for a different account `B`
- **THEN** the handler writes rows for `principalA` only
- **AND** account `B`'s layout is untouched

#### Scenario: Two accounts have isolated layouts for the same app

- **GIVEN** accounts `A` and `B` both have preferences for app `X`
- **WHEN** `A` saves a layout placing `X` at a given cell
- **THEN** only `A`'s pivot row for `X` changes
- **AND** `B`'s pivot row for `X` is unchanged

#### Scenario: An oversized or malformed payload is rejected before any write

- **GIVEN** a `saveMyLaunchpadLayout` request whose entry count exceeds the cap, or contains a non-UUID `appId`, a duplicate `appId`, or an out-of-range `x`/`y`
- **WHEN** the handler processes it
- **THEN** it throws a bad-request error before performing any database write
- **AND** no pivot rows are created or modified
