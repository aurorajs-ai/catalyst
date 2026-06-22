# dashboard-composition Specification

## Purpose
TBD - created by archiving change add-composable-dashboard-widgets. Update Purpose after archive.
## Requirements
### Requirement: Dashboard page composes the user's layout from declared widgets

The dashboard bounded context SHALL render a page that lays out the current
account's persisted `DashboardLayoutItem` rows over the grid facade, resolving each
item's `widgetId` to a declared, permission-visible `DashboardWidgetDef`. Items
whose `widgetId` does not resolve to a visible widget MUST be skipped without error.

#### Scenario: Layout rendered for the current account

- **WHEN** an authenticated account opens the dashboard and has persisted layout items
- **THEN** each item is placed at its `{ x, y, cols, rows }` and its widget content is lazily loaded and rendered

#### Scenario: Layout item references an unresolved widget

- **WHEN** a persisted item's `widgetId` does not match any declared, permission-visible widget
- **THEN** that item is skipped at render time and the rest of the dashboard renders normally

### Requirement: Widget catalog for adding widgets

The dashboard SHALL provide a catalog listing the widgets the current account is
permitted to see, from which the user can add a widget to the layout. Adding a
widget MUST create a `DashboardLayoutItem` using the widget's default span.

#### Scenario: Account adds a widget from the catalog

- **WHEN** the user selects a permitted widget from the catalog in edit mode
- **THEN** a new layout item is created at an available position using the widget's `defaultCols`/`defaultRows`

#### Scenario: Catalog respects permissions

- **WHEN** the catalog is opened
- **THEN** it lists only widgets the current account's `dPermissions` permit (per the widget-framework gating)

### Requirement: Explicit edit mode

The dashboard SHALL gate all layout mutation behind an explicit edit mode toggled by
a button. Drag, resize, tile deletion, and the catalog "add" affordance MUST be
active only in edit mode; in normal/use mode the grid is static.

#### Scenario: Edit mode enabled

- **WHEN** the user enables edit mode
- **THEN** drag, resize, the per-tile delete button, and the add-from-catalog affordance become active

#### Scenario: Normal mode

- **WHEN** edit mode is disabled
- **THEN** the grid is static, no tile can be moved, resized, or deleted, and only refresh (for refreshable widgets) is interactive

### Requirement: Per-user layout persistence scoped to the principal

The dashboard SHALL persist one layout per account, scoped to the authenticated
principal resolved from the JWT via `@CurrentAccount()`. The `my-layout` read and
the save endpoint MUST use the principal's account id and MUST NOT read account data
cross-BC from iam (no `@bridges` adapter), calquing `hub/app/my-preferences`.

#### Scenario: Reading the current account's layout

- **WHEN** the authenticated account requests `my-layout`
- **THEN** the endpoint resolves `accountId` from the JWT principal and returns that account's layout and items

#### Scenario: Saving a layout from the grid callbacks

- **WHEN** the user saves a layout in edit mode
- **THEN** the save endpoint upserts the layout for `@CurrentAccount().id` and replaces its items from the `{ id, x, y, cols, rows }` grid payload

### Requirement: Layout owner is account XOR role

The `DashboardLayout` aggregate SHALL carry nullable `accountId` and `roleId`
foreign keys that are mutually exclusive with at least one present — implements
BR-DASHBOARD-LAYOUT. The persistence handler MUST reject a layout that has both or
neither owner. The role-template resolution logic is out of scope for this change.

#### Scenario: Account-owned layout persisted

- **WHEN** a layout is saved with `accountId` set and `roleId` null
- **THEN** the layout is accepted

#### Scenario: Layout with both owners rejected

- **WHEN** a layout is saved with both `accountId` and `roleId` set, or with neither set
- **THEN** the persistence handler rejects it as a violation of BR-DASHBOARD-LAYOUT

