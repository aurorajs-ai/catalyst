## Why

The shared data-table (`frontend/src/@aurora/components/data-table`) has no single, column-level way to align a column. The header can already right-align (via `meta.headerAlign === 'right'`, read by the component to add `text-right` to the `<th>`), but there is NO component mechanism to align the CELL: every caller that needs an aligned cell must hand-roll a custom cell renderer. The proof is in the repo — no conventional `*.columns.ts` aligns anything; only the report viewer aligns, and it does so with a `<span class="block text-right">` markup hack in `build-report-columns.ts`. We want ONE column property that moves header AND cell together, so any listing inherits alignment without a bespoke cell renderer.

## What Changes

- Add a top-level, first-class `align?: 'left' | 'right'` field to `DataTableColumnDef` (alongside `sticky`/`label`, NOT inside `meta`). No `center` — the data-table has no mechanism for it.
- The component aligns the string cell via `[class.text-right]` on the inner content `<div [innerHTML]>` (symmetric with how the header aligns on `<th>`), driven by a new protected `isCellRightAligned(cell)` reading `colDef.align === 'right'`.
- `isHeaderRightAligned` is extended to also read `colDef.align` (`colDef.align === 'right' || meta.headerAlign === 'right'`), so the public `align` moves header and cell together.
- Component-rendered cells (BooleanCell, RowSelection/HeadSelection, action cells) are unaffected by construction: flexRender replaces the inner `<div>` with the component's own DOM, and those columns carry no `meta`/`align`.
- The report viewer delegates to the new mechanism: `build-report-columns.ts` sets `colDef.align` instead of wrapping content, `buildRightAlignedTextCell` is DELETED, and `buildNumericCell` KEEPS `font-variant-numeric:tabular-nums` (a numeric style) but DROPS its `text-right` (alignment is now the component's job). Result: one alignment mechanism app-wide.
- `meta.headerAlign` survives as the low-level header-only escape hatch (nothing in the repo writes it after this change, but the read stays for the rare header≠cell case where the cell is handled by a bespoke renderer).

## Capabilities

### New Capabilities

- `data-table-column-align`: A column-level `align` property on `DataTableColumnDef` that right-aligns a column's header and string data cell together, with component-rendered cells unaffected and a preserved header-only escape hatch.

### Modified Capabilities

<!-- None. report-column-display keeps its requirement ("WHEN display.align:'right' THEN right-aligns header and cell") TRUE; only the underlying mechanism changes (implementation-level), so no delta requirement is needed for it. -->

_None._

## Business rules affected

None.

## Harness rules applicable

The change touches only `frontend/src/@aurora/**` (data-table component + types; report-viewer builder). The governing active rules from `byPath` are:

- `HR-BARRELS-001` (informational) — COMPLY. The change adds a field and reads it internally; it introduces no new import surface and does not import assets by deep-path.
- `HR-BARRELS-002` (blocking) — COMPLY (vacuously). No `@bridges` code is touched.
- `HR-PORTS-001` (blocking) — COMPLY. The change is entirely inside `@aurora` (presentation), with no cross-layer `@aurora ↔ app` dependency; ports/adapters do not apply.

## Impact

- Affected code (all under `frontend/src/@aurora`, presentation-only, no security surface):
  - `components/data-table/types.ts` — add `align?: 'left' | 'right'` to `DataTableColumnDef`.
  - `components/data-table/components/data-table.component.ts` — add `isCellRightAligned`, bind `[class.text-right]` on the inner cell `<div>`, extend `isHeaderRightAligned`.
  - `components/data-table/components/data-table.component.spec.ts` — add tests for the new behavior.
  - `modules/report-viewer/build-report-columns.ts` — delegate to `colDef.align`; delete `buildRightAlignedTextCell`; `buildNumericCell` drops `text-right`, keeps `tabular-nums`.
  - `modules/report-viewer/build-report-columns.spec.ts` — assert `colDef.align` is set; drop the `<span class="block text-right">` markup assertions; keep number `tabular-nums`.
- `report-viewer.types.ts` `display.align` stays `'left' | 'right'`, now routed to `colDef.align`.
- No API, dependency, or backend impact. `truncate`/`sticky`/elastic remain orthogonal to `text-align` (no CSS collisions).
