# report-column-display Specification

## Purpose

Declarative per-column display configuration for report cubes. Cube authors declare a `display` config on each dimension or measure to control its column presentation — width, toggles, alignment, cell renderer — without hand-writing a `DataTableColumnDef`. The config is serializable data only (no functions), travels over the GraphQL boundary, and is applied by the frontend viewer when building the report data-table. Existing reports without `display` are unaffected (backward compatible).

## Requirements

### Requirement: Cube columns accept declarative display config
Each report cube dimension and measure SHALL accept an optional `display` config that declares its column presentation, so cube authors control columns declaratively (analogous to a `.columns.ts`) without hand-writing a `DataTableColumnDef`.

#### Scenario: Dimension declares display
- **WHEN** a cube dimension declares `display: { columnType: 'STRING', size: 200 }`
- **THEN** the cube is valid and the display config is associated with that column

#### Scenario: Measure declares display
- **WHEN** a cube measure declares `display: { columnType: 'NUMBER', align: 'right' }`
- **THEN** the cube is valid and the display config is associated with that column

### Requirement: Display config is serializable data only
The `display` config MUST contain only serializable data — never functions — because it crosses the GraphQL boundary from the backend cube to the frontend. It supports: `label`, `columnType`, `size`, `minSize`, `sortable`, `filterable`, `exportable`, `searchable`, `align` (left|right), and `cellRenderer` (a string key). The backend cube MUST NOT import frontend or TanStack types. Fields `hidden`, `relation`, and `sticky` are excluded: `hidden` was never a DataTableColumnDef field and has no wired mechanism; `relation` does not apply to positional report rows; `sticky` is deferred pending the column-pinning resolution.

#### Scenario: Display travels over GraphQL
- **WHEN** a report with display-configured columns is executed
- **THEN** the execution result's column metadata carries the display config as serializable JSON

#### Scenario: No functions in the cube
- **WHEN** a cube author needs a bespoke cell renderer
- **THEN** they reference it by a serializable `cellRenderer` string key, not by embedding a function in the cube

### Requirement: The engine propagates display to the client
The report engine SHALL include each column's `display` config in the column metadata it emits (`buildColumnMeta`), so the frontend receives it alongside `key`, `type`/role, `label`, and `unit`.

#### Scenario: buildColumnMeta includes display
- **WHEN** `buildColumnMeta` builds the column metadata for a cube whose columns declare `display`
- **THEN** each emitted column meta includes its `display` config

### Requirement: The viewer applies display hints to the data-table column
The report column builder (`buildReportColumns`) SHALL apply the display data hints — `size`, `minSize`, `sortable`, `filterable`, `exportable`, `searchable`, `align` (left|right) — to the generated `DataTableColumnDef`. The header label SHALL be resolved as `display.label ?? meta.label ?? meta.key`.

#### Scenario: Size and toggles applied
- **WHEN** a column meta has `display: { size: 160, minSize: 120, sortable: false, exportable: false }`
- **THEN** the built `DataTableColumnDef` reflects those width and toggle values

#### Scenario: Searchable applied
- **WHEN** a column meta has `display: { searchable: true }`
- **THEN** the built `DataTableColumnDef` has `searchable: true`

#### Scenario: Alignment applied
- **WHEN** a column meta has `display: { align: 'right' }`
- **THEN** the built column right-aligns its header and cell

#### Scenario: display.label used as column header
- **WHEN** a dimension declares `display: { label: 'Rol' }`
- **THEN** the built column header uses 'Rol' as its label

### Requirement: Cell renderer is chosen by column type with role fallback
The report column builder SHALL choose the cell renderer from `display.columnType` (e.g. `BOOLEAN` → boolean cell, `NUMBER` → localized number, `DATE` → date, `STRING` → text). When `columnType` is absent, it SHALL fall back to the current role-based rendering (dimension = text, measure = number).

#### Scenario: Boolean column type
- **WHEN** a column meta has `display: { columnType: 'BOOLEAN' }`
- **THEN** the built column renders the boolean cell component

#### Scenario: No column type falls back to role
- **WHEN** a column meta has no `display.columnType`
- **THEN** the built column uses the existing role-based renderer

### Requirement: Bespoke cells are resolved via a named frontend registry
A bespoke cell renderer SHALL be referenced from the cube by a serializable `cellRenderer` key and resolved by the frontend against a registry of registered renderers. When the key is not registered, the builder SHALL fall back to the `columnType`/role rendering rather than fail.

#### Scenario: Registered renderer used
- **WHEN** a column meta has `display: { cellRenderer: 'severityBadge' }` and `severityBadge` is registered on the frontend
- **THEN** the built column uses the registered renderer

#### Scenario: Unregistered renderer falls back
- **WHEN** a column meta references a `cellRenderer` key that is not registered
- **THEN** the built column falls back to the `columnType`/role renderer and does not error

### Requirement: Absent display preserves current behavior
When a column declares no `display` config, the report column builder SHALL produce exactly the current role-based column (backward compatible), so existing reports are unaffected.

#### Scenario: Legacy report unchanged
- **WHEN** a report whose cube columns declare no `display` is executed
- **THEN** its columns render identically to before this change
