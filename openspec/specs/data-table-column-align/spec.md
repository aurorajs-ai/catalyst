# data-table-column-align Specification

## Purpose

Declarative, single-knob column alignment for the shared data-table (`@aurora/components/data-table`): a column-level `align?: 'left' | 'right'` on `DataTableColumnDef` that right-aligns a column's header AND its data cells together, so any listing (and the report viewer) inherits alignment without hand-writing a bespoke cell renderer. Component-rendered cells are unaffected by construction; the low-level `meta.headerAlign` override remains as a header-only escape hatch.

## Requirements

### Requirement: Column-level align on DataTableColumnDef

`DataTableColumnDef` SHALL accept a column-level `align?: 'left' | 'right'` field. When a column declares `align: 'right'`, both its header and its string data cells right-align. When `align` is absent or `'left'`, the column uses the default left alignment.

#### Scenario: Column declares align right

- **WHEN** a column definition sets `align: 'right'`
- **THEN** its header and its string data cells render right-aligned

#### Scenario: Column omits align

- **WHEN** a column definition omits `align` (or sets `align: 'left'`)
- **THEN** its header and its string data cells render with the default left alignment

### Requirement: A single align knob moves header and cell together

A single `align` value SHALL govern both the header and the cell. When `align: 'right'`, the `<th>` and the string-cell content both right-align — one knob, two pieces — so a listing inherits alignment without a bespoke cell renderer. This holds for BOTH string/non-sortable headers (aligned via the inner-`<div>` `text-right` class) and sortable headers (aligned via `SortButton`'s `justify-end` flexbox justification).

#### Scenario: Right align moves both pieces (non-sortable header)

- **WHEN** a column declares `align: 'right'` and has a string (non-sortable) header
- **THEN** the inner content `<div>` of the header receives `text-right`
- **AND** the inner content `<div>` of the string cell receives `text-right`

#### Scenario: Right align moves sortable header

- **WHEN** a column declares `align: 'right'` and `sortable: true`
- **THEN** the `SortButton` rendered in the `<th>` applies `!justify-end` on its `<button>`
- **AND** the label+icon pair is pushed to the right edge of the button
- **AND** `!justify-start` is absent (the left-default is overridden)

### Requirement: Component-rendered cells are unaffected by align

Component-rendered cells SHALL NOT be altered by `align`. When a column renders via a `flexRenderComponent` (selection, actions, boolean), the component's own DOM replaces the inner content `<div>` and the column carries no `align`, so its layout is untouched by construction.

#### Scenario: Component cell ignores align

- **WHEN** a column renders its cell through a `flexRenderComponent` (e.g. row selection, actions, boolean)
- **THEN** `align` does not add any alignment class or otherwise alter the component cell's layout

### Requirement: Header-only escape hatch preserved

The low-level `meta.headerAlign` override MUST remain honored as a header-only escape hatch. When a column sets `meta.headerAlign: 'right'` without `align`, only the header right-aligns, leaving the cell to a bespoke renderer for the rare header≠cell case.

#### Scenario: Header-only alignment

- **WHEN** a column sets `meta.headerAlign: 'right'` and does not set `align`
- **THEN** only the `<th>` header right-aligns
- **AND** the string cell keeps its default left alignment

### Requirement: Report columns delegate alignment to the mechanism

Report viewer columns SHALL delegate alignment to the column-level `align` mechanism and MUST NOT emit bespoke alignment markup. When a report cube column declares `display.align`, the report viewer maps it to `colDef.align` and produces no `<span class="block text-right">` wrapper; numeric styling (`font-variant-numeric:tabular-nums`) is retained as a separate concern.

#### Scenario: Report column maps display.align to colDef.align

- **WHEN** a report cube column declares `display.align: 'right'`
- **THEN** the built column sets `colDef.align: 'right'`
- **AND** the cell content contains no bespoke `<span class="block text-right">` alignment wrapper

#### Scenario: Numeric styling retained without alignment markup

- **WHEN** a report column is numeric
- **THEN** its cell keeps `font-variant-numeric:tabular-nums`
- **AND** its right alignment comes from `colDef.align`, not from a `text-right` class in the cell markup
