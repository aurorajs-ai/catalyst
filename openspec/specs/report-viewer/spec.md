# report-viewer Specification

## Purpose

The generic frontend report viewer and its master-detail catalog screen. The viewer derives its columns at runtime from the engine's `ColumnMeta[]` via `buildReportColumns` (dimensions left-aligned, measures right-aligned with es-ES number formatting), reuses `@aurora/components/data-table` for pagination/export/column-toggle instead of duplicating it, switches between the data-table's static mode (client `resultMode`) and a fetch adapter that calls `executeReport` on page/sort change (server `resultMode`), renders a generic filter bar from a `FilterDescriptor[]` (no hardcoded filter fields), and exposes six mutually exclusive states (no-selection, loading, populated, too-large, error, forbidden) driven by the actual fetch result. The catalog is a master-detail layout — never a tile/icon-grid launchpad — with a collapsible left panel listing reports grouped by category plus a favorites section, hover cards for descriptions, and the selected report's viewer rendered in-place on the right without page navigation. All neutral colors use Spartan/Tailwind design tokens; only category accent colors and the favorites star color may be hardcoded hex constants.

## Requirements

### Requirement: Generic viewer renders dynamic runtime columns

The report viewer component SHALL derive its column definitions at runtime from the `ColumnMeta[]` returned by the engine, via a `buildReportColumns` utility. Dimension columns MUST be rendered left-aligned; measure columns MUST be rendered right-aligned with es-ES locale number formatting (thousands separator, decimal comma) and their declared unit suffix (€, %, etc.) using `font-variant-numeric: tabular-nums`. The viewer MUST reuse `@aurora/components/data-table` (pagination, export, column-toggle, composables) and MUST NOT duplicate those capabilities.

#### Scenario: Dimension columns are left-aligned

- **WHEN** the viewer renders a report whose first three columns are dimensions
- **THEN** all three columns display their cell content left-aligned

#### Scenario: Measure columns are right-aligned with es-ES formatting

- **WHEN** the viewer renders a measure column with value `1842`
- **THEN** the cell displays `1.842` (es-ES thousands separator) aligned to the right

#### Scenario: Column definitions update when a different report is selected

- **WHEN** the user selects a different report from the catalog
- **THEN** the column definitions are rebuilt from the new report's `ColumnMeta[]` and the table re-renders with the new columns

### Requirement: Client mode uses static data table; server mode uses paginated fetch adapter

When the report's cube `resultMode` is `'client'`, the viewer SHALL use the static (in-memory) mode of `au-data-table`, passing all rows at once and delegating pagination/sort to the frontend. When `resultMode` is `'server'`, the viewer SHALL use a fetch adapter that calls `executeReport` on each page change or sort change, passing `pagination`, `sort`, and `filters` as params.

#### Scenario: Client mode does not re-fetch on page change

- **WHEN** the viewer is in client mode and the user navigates to page 2
- **THEN** no new network request is made; the data-table slices the in-memory rows

#### Scenario: Server mode re-fetches on page change

- **WHEN** the viewer is in server mode and the user navigates to page 2
- **THEN** the fetch adapter calls `executeReport` with `pagination.page = 2` and the new rows are rendered

#### Scenario: Server mode re-fetches on sort change

- **WHEN** the viewer is in server mode and the user clicks a column header to sort
- **THEN** the fetch adapter calls `executeReport` with the updated `sort` parameter, page resets to 1

### Requirement: Sortable sticky header

The viewer's table header SHALL be sticky (remains visible while scrolling the rows) and every column SHALL be sortable by clicking its header cell, toggling between ascending, descending, and no-sort states with a visible indicator (↑/↓).

#### Scenario: Header remains visible during vertical scroll

- **WHEN** the table has enough rows to overflow and the user scrolls down
- **THEN** the column headers remain fixed at the top of the table viewport

#### Scenario: Clicking a sorted column header cycles sort direction

- **WHEN** a column is sorted ascending and the user clicks its header
- **THEN** the sort direction changes to descending; clicking again removes the sort

### Requirement: Column show/hide toggle

The viewer SHALL provide a "Columns" button that opens a dropdown menu listing each column with a checkbox. Unchecking a column hides it from the table view without removing it from the underlying data. The hidden state MUST reset when the user selects a different report.

#### Scenario: Unchecking a column hides it from the table

- **WHEN** the user opens the Columns menu and unchecks column "Region"
- **THEN** the "Region" column disappears from the table headers and cells immediately

#### Scenario: Column visibility resets on report change

- **WHEN** the user hides columns in report A and then selects report B
- **THEN** all columns of report B are visible (no hidden state carried over from report A)

### Requirement: Export to CSV and Excel

The viewer SHALL provide an "Export" button that opens a dropdown with at least "Export to CSV" and "Export to Excel" options. Triggering either option downloads the current result set (all rows for client mode; the currently loaded page for server mode) in the selected format and shows an ephemeral toast notification confirming the action.

#### Scenario: Export CSV triggers a file download

- **WHEN** the user selects "Export to CSV" from the Export menu
- **THEN** a CSV file download is initiated and a success toast is shown for approximately 2 seconds

#### Scenario: Export Excel triggers a file download

- **WHEN** the user selects "Export to Excel" from the Export menu
- **THEN** an Excel file download is initiated and a success toast is shown for approximately 2 seconds

### Requirement: Generic filter form from FilterDescriptor array

The viewer SHALL render a filter bar derived from a `FilterDescriptor[]` provided by the report definition. Each descriptor specifies a field, a label, and a filter widget type (date-range, select, text). The viewer MUST NOT hardcode any filter fields. Clicking "Apply" triggers re-execution with the current filter values; in server mode this re-fetches; in client mode this re-filters the in-memory rows.

#### Scenario: Filter bar renders one control per FilterDescriptor

- **WHEN** a report provides three FilterDescriptors (one date-range, one select, one text)
- **THEN** the filter bar contains exactly three controls of the corresponding types

#### Scenario: Applying filters triggers re-execution

- **WHEN** the user sets a filter value and clicks "Apply"
- **THEN** `executeReport` is called (server mode) or the in-memory rows are re-filtered (client mode) with the new filter values, and the page resets to 1

### Requirement: Master-detail catalog layout — NOT a launchpad

The reporting screen SHALL be a master-detail layout: a left panel (catalog list, 376px fixed width) and a right panel (report viewer, flex-grow). It MUST NOT be a tile/icon grid launchpad. The left panel shows reports grouped by category with a Favorites section at the top. Each report card shows name, category badge, row count badge (last run), and last-updated badge. The catalog panel SHALL be collapsible to a 54px rail showing only a toggle button and a vertical label.

#### Scenario: Catalog panel collapses to a rail

- **WHEN** the user clicks the collapse button in the catalog panel header
- **THEN** the left panel shrinks to 54px showing only the expand button and a vertical "CATALOGUE · N" label, and the right panel expands to fill the freed space

#### Scenario: Catalog panel expands from the rail

- **WHEN** the catalog panel is in rail (collapsed) state and the user clicks the expand button
- **THEN** the left panel returns to its 376px width and the full report list is visible

#### Scenario: Favorites section appears above category groups

- **WHEN** the user has at least one favorited report
- **THEN** the left panel shows a "Favorites" section (golden star color point) at the top of the list, before the category groups

#### Scenario: Clicking a report card opens it in the right panel without navigating away

- **WHEN** the user clicks a report card in the left panel
- **THEN** the right panel renders that report's viewer in-place (no full-page navigation occurs) and the page and sort reset to their initial values

### Requirement: HoverCard shows report description without crowding the card

The catalog list SHALL display a Spartan HoverCard (popover) over each report card after an open delay of approximately 320ms. The popover SHALL show the report name, category badge, full description text, and a metadata grid (frequency, last row count, last updated). The popover SHALL stay open if the cursor moves into it, and SHALL close after approximately 160ms once the cursor leaves both the card and the popover.

#### Scenario: HoverCard opens after delay and shows description

- **WHEN** the user hovers over a report card for 320ms without clicking
- **THEN** a HoverCard popover appears showing the report description (which is not shown on the card itself)

#### Scenario: HoverCard stays open when cursor moves into it

- **WHEN** the HoverCard is open and the cursor moves from the card into the popover
- **THEN** the HoverCard remains open

#### Scenario: HoverCard closes after leaving both card and popover

- **WHEN** the cursor leaves both the report card and the HoverCard popover
- **THEN** the HoverCard closes after approximately 160ms

### Requirement: Six viewer states

The right panel SHALL render one of six mutually exclusive states based on execution status and selection:

1. **No selection**: no report chosen — centered prompt "Select a report" with icon.
2. **Loading**: skeleton of header + ~8 rows with shimmer animation, triggered while fetching.
3. **Populated**: full table with data rendered normally.
4. **Too large** (client mode only): centered amber banner "Result too large" with cap explanation (50,000 rows) and "Add filter" / "Group more" action buttons; NO partial data shown.
5. **Execution error**: centered red banner with error message and error code, plus a "Retry" button.
6. **Forbidden**: catalog empty with "No reports available / contact an administrator" message and right panel with a lock icon.

These states MUST be derived from the actual fetch result (loading / ok / too-large / error / 403) and from whether a report is selected; they MUST NOT be toggled by a manual demo control in production.

#### Scenario: No-selection state shows when no report is chosen

- **WHEN** the user arrives at the reporting screen and no report is selected
- **THEN** the right panel shows the "Select a report" prompt and no table is rendered

#### Scenario: Loading state shows during fetch

- **WHEN** a report is selected and the fetch is in progress
- **THEN** the right panel shows a skeleton with shimmer animation instead of the table

#### Scenario: Too-large state shows when cap is exceeded in client mode

- **WHEN** the engine returns `{ tooLarge: true }` for a client-mode report
- **THEN** the right panel shows the amber "Result too large" banner with the 50,000-row cap explanation and action buttons; no row data is displayed

#### Scenario: Error state shows on execution failure

- **WHEN** the engine returns an error (e.g., timeout) while executing a report
- **THEN** the right panel shows the red error banner with the error code and a "Retry" button; clicking "Retry" re-triggers the fetch

#### Scenario: Forbidden state shows when account lacks permission

- **WHEN** the backend returns a 403 / forbidden response for the catalog query
- **THEN** the left panel shows "No reports available / contact an administrator" and the right panel shows a lock icon state

### Requirement: Spartan UI tokens — no hardcoded hex colors

The viewer and catalog components SHALL use Spartan/Tailwind design tokens (`bg-background`, `text-foreground`, `border-border`, `text-muted-foreground`, etc.) for all neutral colors. Category accent colors (Ventas `#f97316`, Finanzas `#16a34a`, RRHH `#8b5cf6`, Operaciones `#3b82f6`, Marketing `#ec4899`) and the favorites star color (`#f5b301`) MAY be hardcoded as intentional brand constants. No other hex color literals MUST appear in component styles.

#### Scenario: Theme toggle switches all neutral colors correctly

- **WHEN** the user toggles from dark theme to light theme
- **THEN** all backgrounds, foregrounds, borders, and muted text update to the light theme values via CSS variables; no color remains "stuck" from the previous theme

#### Scenario: Category accent colors are consistent across themes

- **WHEN** the theme is toggled between dark and light
- **THEN** the category color dots, icon backgrounds, and badge text colors remain unchanged (they are intentional, theme-independent accents)
