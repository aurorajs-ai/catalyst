## ADDED Requirements

### Requirement: Opaque per-instance configuration on layout items

Each layout item SHALL carry an optional `config` value (jsonb, nullable) that belongs to the
placed widget instance. The dashboard bounded context MUST store, return and forward `config`
opaquely: it MUST NOT read its content, validate it against any schema, migrate it between
versions, or reject a save because of it. Only the widget that owns the instance interprets it.
Items saved without a configuration MUST persist `config` as null, and every existing item MUST
keep null after the schema change.

#### Scenario: Existing items survive the schema change unchanged

- **WHEN** the migration that adds `config` runs over a database with persisted layout items
- **THEN** every existing item has `config = null` and renders exactly as before

#### Scenario: The dashboard does not validate configuration content

- **WHEN** an account saves an item whose `config` is any JSON object the owning widget would consider invalid
- **THEN** the save succeeds and the value is stored as sent; the failure appears only when that widget renders

### Requirement: Reconfigure a placed widget instance

The dashboard SHALL offer a "Reconfigure" action on every placed instance whose widget declares a
config contract. The action MUST open that widget's own editor preloaded with the instance's
current configuration; confirming MUST replace only that instance's configuration, keep its
position and size, and remount the widget with the new configuration. Reconfiguring MUST be a
layout change: it happens in edit mode and is persisted by saving the layout. A widget's own
out-of-date state MAY request the action; the host then enters edit mode (when the width allows
editing) and opens the editor for that instance.

#### Scenario: Reconfigure from edit mode

- **WHEN** the user, in edit mode, chooses "Reconfigure" on a configurable instance, changes the report and confirms
- **THEN** that instance remounts with the new configuration, its geometry is unchanged, and saving the layout persists the new `config`

#### Scenario: Reconfigure requested by an out-of-date widget

- **WHEN** a configurable widget reports its configuration as out of date and the user clicks its "Reconfigure" action at desktop width
- **THEN** the dashboard enters edit mode and opens the editor for that instance, preloaded with its current configuration

#### Scenario: Cancelling leaves the instance untouched

- **WHEN** the user opens the editor through "Reconfigure" and cancels
- **THEN** the instance keeps its previous configuration and nothing is marked for saving

#### Scenario: No action for unconfigurable widgets

- **WHEN** an instance's widget declares no config contract
- **THEN** no "Reconfigure" action is shown for it

## MODIFIED Requirements

### Requirement: Widget catalog for adding widgets

The dashboard SHALL provide a catalog listing the widgets the current account is
permitted to see, from which the user can add a widget to the layout. Adding a
widget MUST create a `DashboardLayoutItem` using the widget's default span. When the
selected widget declares a config contract, the catalog MUST show a configuration
step with that widget's editor before the item is added, and the added item MUST
carry the configuration the editor produced; cancelling the step MUST add nothing.
Widgets without a config contract MUST be added directly, with no configuration step
and a null `config`.

#### Scenario: Account adds a widget from the catalog

- **WHEN** the user selects a permitted widget from the catalog in edit mode
- **THEN** a new layout item is created at an available position using the widget's `defaultCols`/`defaultRows`

#### Scenario: Catalog respects permissions

- **WHEN** the catalog is opened
- **THEN** it lists only widgets the current account's `dPermissions` permit (per the widget-framework gating)

#### Scenario: Configurable widget goes through the configuration step

- **WHEN** the user selects a widget that declares a config contract and confirms its editor
- **THEN** a new layout item is created with the widget's default span and the configuration the editor produced

#### Scenario: Cancelling the configuration step adds nothing

- **WHEN** the user selects a configurable widget and cancels its configuration step
- **THEN** no layout item is added

#### Scenario: Unconfigurable widget is added directly

- **WHEN** the user selects a widget that declares no config contract
- **THEN** the item is added immediately with `config = null`, as before this change

### Requirement: Per-user layout persistence scoped to the principal

The dashboard SHALL persist one layout per account, scoped to the authenticated
principal resolved from the JWT via `@CurrentAccount()`. The `my-layout` read and
the save endpoint MUST use the principal's account id and MUST NOT read account data
cross-BC from iam (no `@bridges` adapter), calquing `hub/app/my-preferences`. The save
payload MUST carry each item's optional `config` and the save MUST persist it as sent;
the `my-layout` read MUST return each item's `config`.

#### Scenario: Reading the current account's layout

- **WHEN** the authenticated account requests `my-layout`
- **THEN** the endpoint resolves `accountId` from the JWT principal and returns that account's layout and items, each with its `config`

#### Scenario: Saving a layout from the grid callbacks

- **WHEN** the user saves a layout in edit mode
- **THEN** the save endpoint upserts the layout for `@CurrentAccount().id` and replaces its items from the `{ id, x, y, cols, rows, config }` grid payload

#### Scenario: A widget instance keeps the report it consumes

- **WHEN** the user saves a layout containing a report widget whose configuration names `reportId: R`, and later reloads the dashboard
- **THEN** `my-layout` returns that item with the same `config`, including `reportId: R`, and the widget renders report R

#### Scenario: Item saved without configuration

- **WHEN** the save payload carries an item with no `config`
- **THEN** that item is persisted with `config = null`
