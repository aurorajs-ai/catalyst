# dashboard-sample-widgets Specification

## Purpose
TBD - created by archiving change add-composable-dashboard-widgets. Update Purpose after archive.
## Requirements
### Requirement: Reference widgets validate the contract end-to-end

An existing bounded context SHALL publish two to three reference widgets via its
`<bc>.widgets.ts` to prove the `DashboardWidgetDef` contract works end-to-end: at
least one count stat-tile and at least one chart widget built on the chart facade.
At least one reference widget MUST implement `RefreshableWidget`.

#### Scenario: Stat-tile widget renders a count

- **WHEN** the stat-tile reference widget is placed on the dashboard
- **THEN** it renders a count value sourced from its BC's data-access layer

#### Scenario: Chart widget renders via the chart facade

- **WHEN** the chart reference widget is placed on the dashboard
- **THEN** it renders an echarts chart through `@aurora/components/chart`

#### Scenario: A reference widget is refreshable

- **WHEN** a reference widget that implements `RefreshableWidget` is shown in normal/use mode
- **THEN** the tile chrome shows a refresh button and invoking it re-fetches the widget's data

### Requirement: Reference widgets are registered by spread

The publishing bounded context SHALL register its reference widgets through
`provideWidget(...)` and expose them via its `<bc>.widgets.ts`, aggregated by spread
exactly like the navigation registry, with icons contributed through the BC icons
provider spread.

#### Scenario: Reference widgets appear in the catalog

- **WHEN** the publishing BC's widgets are registered and the account holds the required permissions
- **THEN** the reference widgets appear in the dashboard catalog with their declared translation and icon

