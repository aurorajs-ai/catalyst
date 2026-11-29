## MODIFIED Requirements

### Requirement: Toggle state SHALL persist across sessions

The component MUST persist the user's column visibility, order, and pinning state in `localStorage` keyed by the table's `tableId` alone; the route, query string and `/:id` segments MUST NOT take part in the key. On initialization, if a persisted entry exists for the current key, the component MUST restore that state before applying the declared defaults. Entries saved under the previous route-based key are abandoned and MUST NOT be migrated. The "Reset to default" action MUST clear the persisted entry and restore the initial state derived from the column definitions.

#### Scenario: User pins a column, refreshes the page, and returns

- **WHEN** the user pins a column on a list page, then refreshes the browser
- **THEN** the column remains pinned after the page reloads, with its position and visibility preserved

#### Scenario: User clicks "Reset to default"

- **WHEN** the user clicks the "Reset to default" button in the column-toggle popover
- **THEN** the persisted localStorage entry for the current `tableId` is removed AND the table state returns to the defaults derived from the column definitions (visibility, order, pinning)

#### Scenario: Two distinct tables on the same route persist independently

- **WHEN** two `<au-column-toggle>` components on the same route are given different `tableId` inputs (e.g. `businessPartnerPortal.legalEntityContact.list` and `businessPartnerPortal.legalEntityExtractionField.list`, both embedded in the legal entity detail)
- **THEN** their persisted states are stored under different localStorage keys and do not interfere with each other

#### Scenario: Key does not change with the URL

- **WHEN** the user changes the query string of a list (e.g. `?sort=-createdAt`) or opens it from a different path
- **THEN** the column layout is read from and written to the same key, built from the `tableId` only

#### Scenario: Old route-based entry is abandoned

- **WHEN** localStorage holds a layout saved under the previous `router.url`-based key and the list loads with `tableId` `iam.tag.list`
- **THEN** that entry is not read, the declared defaults apply, and no migration runs
