## Purpose

Widget archetypes are the reusable rendering primitives (Stat, Chart, Table) that dashboard authors
compose to display data without writing bespoke UI for each widget: every instance differs only by
the configuration and data source it is given, never by a new component. This capability defines
the contract those archetypes share — parameterization via config inputs, typed factories for
compile-time-safe authoring, optional drill-down links to a source route, and a uniform refresh
capability — so that adding a new dashboard widget is a matter of configuring an existing archetype
rather than building a new one.

## Introduction

Widget archetypes are reusable components that render different visualization types (Stat, Chart, Table) driven entirely by configuration and a pluggable data source. This spec defines the archetype system, how they are parameterized, how they render drill-down links, and how they support refresh.

## Requirements

### Requirement: Stat archetype renders a headline value with optional delta and sparkline
The Stat archetype SHALL render a single headline value formatted per its config, and SHALL render a delta indicator and a sparkline only when its config supplies those data sources, otherwise showing the value alone.

#### Scenario: Value only
- **WHEN** a Stat widget is configured with a scalar data source and no delta or sparkline source
- **THEN** the tile shows the formatted value and renders no delta and no sparkline

#### Scenario: Value with delta and sparkline
- **WHEN** a Stat widget is configured with a scalar source plus a delta source and a sparkline series source
- **THEN** the tile shows the value, the delta indicator, and the sparkline trend

#### Scenario: Value formatting
- **WHEN** the Stat config sets `format: 'compact'` and the value is 24800
- **THEN** the displayed value is the compact form (e.g. "24.8K")

### Requirement: Chart archetype renders the chart type selected by config
The Chart archetype SHALL render an ECharts chart whose type (area, bar, line, or pie) is selected by its `chartType` config, driven by the series produced by its data source.

#### Scenario: Chart type from config
- **WHEN** a Chart widget is configured with `chartType: 'bar'` and a series data source
- **THEN** the tile renders a bar chart of that series

#### Scenario: Single component for all chart types
- **WHEN** two Chart widgets are configured with `chartType: 'area'` and `chartType: 'pie'`
- **THEN** both are served by the one Chart archetype component, differing only by config

### Requirement: Table archetype renders a read-only top-N preview
The Table archetype SHALL render a read-only preview of at most N rows from its data source with no in-widget sort, filter, pagination, or row-detail; full interaction is reached through the drill-down link.

#### Scenario: Top-N preview
- **WHEN** a Table widget is configured with a row source returning more than N rows
- **THEN** the tile shows at most N rows with no sort, filter, pagination, or detail controls

### Requirement: Optional drill-down link on any archetype
Every archetype SHALL render a drill-down affordance to a source route when its config supplies an optional `link`, and SHALL render none when `link` is absent.

#### Scenario: Link present
- **WHEN** a widget config includes `link: { route: '/iam/account', label: 'Ver todo' }`
- **THEN** the tile renders a navigation affordance routing to `/iam/account`

#### Scenario: Link absent
- **WHEN** a widget config omits `link`
- **THEN** the tile renders no drill-down affordance

### Requirement: Archetypes are parameterized per instance via config inputs
The system SHALL pass each widget definition's config to its archetype component as component inputs, so one archetype component serves many catalog entries that differ only by config.

#### Scenario: Two entries, one component
- **WHEN** two Stat widget definitions declare different data sources and labels
- **THEN** both mount the same Stat archetype component, each receiving its own config inputs

### Requirement: Type-safe authoring via per-archetype factories
The framework SHALL expose a typed factory per archetype (Stat, Chart, Table) that produces a valid widget definition, giving authors compile-time checking of the archetype's config shape.

#### Scenario: Typed factory
- **WHEN** an author calls the Stat factory with a config missing a required field
- **THEN** the TypeScript compiler reports an error at the call site

### Requirement: Archetype widgets are refreshable
Each archetype SHALL implement the refresh capability so that re-running its data source is available through the tile's refresh control without per-widget code.

#### Scenario: Refresh re-runs the source
- **WHEN** the user clicks refresh on an archetype-based widget
- **THEN** the archetype re-executes its data source and updates the rendered value
