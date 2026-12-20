# data-table-engine-facade Specification

## Purpose

Confines the third-party table engine to `@aurora`: one public surface of
`@aurora/components/data-table` gives generated and hand-written frontend code everything it needs
to type and render table cells and headers, so an engine upgrade is absorbed inside `@aurora`.

## Requirements

### Requirement: The data-table barrel exposes the table engine facade

`@aurora/components/data-table` SHALL export, through its `index.ts` and therefore through the
`@aurora` barrel (per HR-BARRELS-005): the shared feature set and its type; cell and header
context types parameterised only by row type and value type; column definition, table, row and
column types parameterised only by row type; and the helpers to render a component in a cell or
header, to read the render context inside that component, and the render directive.

#### Scenario: A cell component is written against the facade only

- **WHEN** a frontend file outside `frontend/src/@aurora` declares a column whose cell renders an
  Angular component, and that component reads its row and value from the render context
- **THEN** every symbol it needs is imported from `@aurora`
- **AND** the file type-checks without naming the engine's features parameter

#### Scenario: A component spec renders a cell through the facade

- **WHEN** a hand-written spec mounts a cell component inside a test host that uses the render
  directive
- **THEN** the directive and the render helper are imported from `@aurora`

### Requirement: The shared feature set is declared once

The feature set every Aurora table uses SHALL be declared in exactly one place inside `@aurora`
and SHALL cover sorting, pagination, column filtering, column visibility, column ordering, column
pinning, row selection and column sizing, with the sorted, filtered and paginated row models.
Every table built by `@aurora` SHALL use that set.

#### Scenario: A table built by the data-table preset exposes the shared features

- **WHEN** a list builds its table through the data-table preset
- **THEN** the table offers sorting, pagination, filtering, visibility, ordering, pinning,
  selection and sizing operations
- **AND** the feature set the table uses is the one exported by the facade

#### Scenario: A column reads its size

- **WHEN** `<au-data-table>` or `<au-column-toggle>` reads the size of a column
- **THEN** the size is available because sizing belongs to the shared feature set

### Requirement: The facade carries no behavior of its own

The facade SHALL consist only of the feature-set declaration, type aliases and re-exports of
engine symbols under Aurora names. It SHALL NOT wrap engine values at runtime, define an
injectable abstraction, or declare a features type parameter on its aliases.

#### Scenario: A re-exported helper is the engine's own function

- **WHEN** the facade's render-component helper is compared with the engine's helper
- **THEN** both references are the same function

### Requirement: No frontend file outside `@aurora` imports the table engine

No file under `frontend/src` outside `frontend/src/@aurora` SHALL import `@tanstack/angular-table`.
This covers generated files, hand-written files and specs.

#### Scenario: Searching the application tree for engine imports

- **WHEN** `frontend/src/app` (and every other directory of `frontend/src` except `@aurora`) is
  searched for imports of `@tanstack/angular-table`
- **THEN** the search finds no match

### Requirement: The frontend builds and tests against engine version 9

`frontend/package.json` SHALL depend on `@tanstack/angular-table` `^9.3`, and the frontend
production build and test suite SHALL pass with it.

#### Scenario: Building the frontend

- **WHEN** `pnpm --filter aurora-front build` runs
- **THEN** it finishes with no type error

### Requirement: Selection header shows indeterminate only for a partial selection

The "select all" checkbox of `<au-head-selection>`, `grid-pick-dialog` and
`grid-select-multiple-elements` SHALL be checked when every row is selected, indeterminate when at
least one but not every row is selected, and empty when no row is selected.

#### Scenario: Every row selected

- **WHEN** every row of the table is selected
- **THEN** the header checkbox is checked and NOT indeterminate

#### Scenario: Some rows selected

- **WHEN** at least one row and not every row is selected
- **THEN** the header checkbox is indeterminate and NOT checked

#### Scenario: Select all refreshes every row checkbox

- **WHEN** the user clicks the header checkbox with no row selected
- **THEN** every row checkbox on the page shows as checked without any other interaction
