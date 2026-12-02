# Spec Delta

## REMOVED Requirements

### Requirement: Toggle state SHALL persist across sessions

**Reason**: Owner decision 2026-12-01: manual column changes last only for the browser tab session, like the manual filter, sort, search and page. The layout no longer reaches the server or `localStorage`.
**Migration**: Replaced by "Toggle state SHALL last for the browser session". Layouts already in `localStorage` or in the default view's columns are abandoned and not migrated.

## ADDED Requirements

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
