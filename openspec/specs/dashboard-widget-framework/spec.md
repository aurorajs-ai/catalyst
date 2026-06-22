# dashboard-widget-framework Specification

## Purpose
TBD - created by archiving change add-composable-dashboard-widgets. Update Purpose after archive.
## Requirements
### Requirement: Widget contract in the @aurora platform

The `@aurora` platform SHALL expose a `DashboardWidgetDef` contract that any bounded
context can publish against without importing the dashboard bounded context. The
contract MUST declare a namespaced unique `id`, a `translation` i18n key, an `icon`
name, an optional `permission` gate, a lazy `component` factory, and a `span` with
min/max/default columns and rows. The contract MUST be a structural interface, not
an abstract base class.

#### Scenario: A bounded context declares a widget without depending on the dashboard BC

- **WHEN** a bounded context publishes a `DashboardWidgetDef` and the dashboard BC is NOT installed
- **THEN** the declaring bounded context compiles, the widget is simply never rendered, and no import of the dashboard BC is required

#### Scenario: Widget id is namespaced and unique

- **WHEN** a widget is declared with `id: 'hub.launcher'`
- **THEN** the id carries the owning BC namespace and is treated as the globally unique key used by layout persistence

### Requirement: Permission gating identical to navigation

The widget framework SHALL gate widgets by the optional `permission` field exactly
as `NavItem` does: a widget with a `permission` the current account does not hold
MUST NOT be shown, and a widget without a `permission` MUST always be visible.

#### Scenario: Account lacks the widget permission

- **WHEN** a widget declares `permission: 'hub.launchpad.access'` and the current account's `dPermissions` does not include it
- **THEN** the widget is excluded from the catalog and from rendering

#### Scenario: Widget without a permission

- **WHEN** a widget declares no `permission`
- **THEN** the widget is always visible to every authenticated account

### Requirement: Refreshable capability detected by interface

The framework SHALL determine a widget's refresh capability by checking whether the
live component instance satisfies the `RefreshableWidget` interface (`refresh():
void`), NOT by reading a declarative flag. The tile chrome MUST show its refresh
button only when the resolved component instance is refreshable.

#### Scenario: Widget implements RefreshableWidget

- **WHEN** the resolved widget component instance exposes a `refresh()` method
- **THEN** the tile chrome shows the refresh button in normal/use mode and invoking it calls `refresh()`

#### Scenario: Widget does not implement RefreshableWidget

- **WHEN** the resolved widget component instance has no `refresh()` method
- **THEN** the tile chrome shows no refresh button, regardless of any declaration

### Requirement: Widget registry via multi-provider token

The framework SHALL aggregate widgets through an `InjectionToken` registered with
`multi: true` and a `provideWidget(...)` function modeled on
`provideAuthenticatedInitializer`. Each bounded context MUST contribute its
`DashboardWidgetDef[]` by spread, and consumers MUST inject the collected token, not
import widgets by deep path.

#### Scenario: Multiple BCs contribute widgets

- **WHEN** two bounded contexts each call `provideWidget(...)` with their widgets
- **THEN** a consumer injecting the widget token receives the flattened array of all contributed widgets

#### Scenario: No BC contributes widgets

- **WHEN** no bounded context registers any widget
- **THEN** the injected widget token resolves to an empty array and the dashboard renders an empty catalog without error

### Requirement: Grid facade over angular-gridster2

The framework SHALL provide a grid facade that wraps angular-gridster2 so consumers
never import gridster directly. The facade MUST use 12 fixed columns with infinite
vertical scroll rows, MUST enforce each widget's per-item min/max column and row
spans, and MUST emit position changes as `{ id, x, y, cols, rows }`.

#### Scenario: Item moved or resized in edit mode

- **WHEN** the user drags or resizes a tile in edit mode
- **THEN** the facade emits `{ id, x, y, cols, rows }` reflecting the new geometry

#### Scenario: Resize attempt beyond a widget's span

- **WHEN** the user resizes a tile beyond its declared min/max columns or rows
- **THEN** the facade clamps the size to the declared span and does not exceed it

### Requirement: Tile chrome separated from widget content

The framework SHALL render the tile chrome (title, drag handle, refresh button,
delete button) separately from the widget content supplied by the BC. The drag
handle and delete button MUST appear only in edit mode; the refresh button MUST
appear only in normal/use mode and only for refreshable widgets.

#### Scenario: Chrome controls in edit mode

- **WHEN** the dashboard is in edit mode
- **THEN** each tile shows the drag handle and delete button and hides the refresh button

#### Scenario: Chrome controls in normal mode

- **WHEN** the dashboard is in normal/use mode
- **THEN** each tile hides the drag handle and delete button, and shows the refresh button only if the widget is refreshable

