# Spec Delta

## MODIFIED Requirements

### Requirement: Toggle state SHALL persist across sessions

The component MUST persist the user's column visibility, order, and pinning state keyed by the table's `tableId` alone; the route, query string and `/:id` segments MUST NOT take part in the key. The component MUST persist through a layout store that the application binds, never by reaching a storage or the server itself. The scaffold binds a store that keeps the layout in `localStorage`; an application with the `tools` package binds a store that keeps it in the account's default view of that `tableId` on the server. On initialization, if a persisted layout exists for the current `tableId`, the component MUST restore that state before applying the declared defaults; a layout that arrives after the first render MUST be applied when it arrives. Entries saved under the previous route-based key are abandoned and MUST NOT be migrated, and layouts kept in `localStorage` MUST NOT be migrated to the server. The "Reset to default" action MUST clear the persisted layout and restore the initial state derived from the column definitions.

#### Scenario: User pins a column, refreshes the page, and returns

- **WHEN** the user pins a column on a list page, then refreshes the browser
- **THEN** the column remains pinned after the page reloads, with its position and visibility preserved

#### Scenario: User clicks "Reset to default"

- **WHEN** the user clicks the "Reset to default" button in the column-toggle popover
- **THEN** the persisted layout for the current `tableId` is cleared AND the table state returns to the defaults derived from the column definitions (visibility, order, pinning)

#### Scenario: Two distinct tables on the same route persist independently

- **WHEN** two `<au-column-toggle>` components on the same route are given different `tableId` inputs (e.g. `businessPartnerPortal.legalEntityContact.list` and `businessPartnerPortal.legalEntityExtractionField.list`, both embedded in the legal entity detail)
- **THEN** their persisted states are stored under different keys and do not interfere with each other

#### Scenario: Key does not change with the URL

- **WHEN** the user changes the query string of a list (e.g. `?sort=-createdAt`) or opens it from a different path
- **THEN** the column layout is read from and written to the same key, built from the `tableId` only

#### Scenario: Old route-based entry is abandoned

- **WHEN** localStorage holds a layout saved under the previous `router.url`-based key and the list loads with `tableId` `iam.tag.list`
- **THEN** that entry is not read, the declared defaults apply, and no migration runs

#### Scenario: With tools installed the layout follows the account across browsers

- **GIVEN** an application with the `tools` package
- **WHEN** the user hides a column of `iam.tag.list` in one browser and later opens `iam.tag.list` signed in with the same account in another browser
- **THEN** the column is hidden there too

#### Scenario: Consecutive layout changes are saved as one write

- **GIVEN** an application with the `tools` package
- **WHEN** the user toggles several columns within the debounce window
- **THEN** a single save of the default view's columns reaches the server, carrying the final layout

#### Scenario: A localStorage layout is not carried to the server

- **GIVEN** an application that adds the `tools` package while a user has a layout of `iam.tag.list` in `localStorage`
- **WHEN** the user opens `iam.tag.list`
- **THEN** the declared defaults apply until the user changes the layout
