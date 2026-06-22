# dashboard-chart-facade Specification

## Purpose
TBD - created by archiving change add-composable-dashboard-widgets. Update Purpose after archive.
## Requirements
### Requirement: Chart facade over echarts/core direct

The `@aurora/components/chart` facade SHALL wrap echarts using `echarts/core` and
only the tree-shaken modules actually used, and MUST NOT depend on ngx-echarts or
the `echarts` umbrella import. The facade itself is the Angular integration layer.

#### Scenario: Facade is the single echarts integration point

- **WHEN** a widget needs a chart
- **THEN** it consumes `@aurora/components/chart` and no part of the app imports ngx-echarts or the `echarts` umbrella

### Requirement: Chart lifecycle and resource cleanup

The chart facade SHALL initialize the chart in `afterNextRender` and MUST call
`chart.dispose()` when the component is destroyed, so the echarts canvas does not
leak.

#### Scenario: Component destroyed

- **WHEN** the chart component is destroyed
- **THEN** `chart.dispose()` is called exactly once and the chart instance is released

#### Scenario: Initialization timing

- **WHEN** the chart component mounts
- **THEN** the echarts instance is created in `afterNextRender`, after the host element exists in the DOM

### Requirement: Responsive resizing

The chart facade SHALL observe its host element with a `ResizeObserver` and call
`chart.resize()` on size changes, skipping the first synchronous observer fire that
arrives before layout settles.

#### Scenario: Host element resized after layout settles

- **WHEN** the host element changes size after the initial layout
- **THEN** the facade calls `chart.resize()` to match the new dimensions

#### Scenario: First synchronous observer fire

- **WHEN** the `ResizeObserver` fires synchronously on attach before layout settles
- **THEN** the facade skips that first fire and does not resize prematurely

### Requirement: Theming from CSS custom properties

The chart facade SHALL read its colors from the application's CSS custom properties
at initialization and on re-initialization, so charts follow the active app theme
without a separate echarts theme object.

#### Scenario: App theme tokens applied at init

- **WHEN** the chart initializes
- **THEN** it reads the relevant CSS custom properties (Spartan/Tailwind tokens) and applies them to the chart options

#### Scenario: Theme re-read on re-initialization

- **WHEN** the chart re-initializes (for example after a theme change triggers a reinit)
- **THEN** it re-reads the CSS custom properties and updates the chart colors accordingly

