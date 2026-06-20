## Why

The customizable widget dashboard (`au-dashboard-grid`, Gridstack-driven) is locked to **12 columns at every viewport width** — an explicit decision that replicated the previous fixed grid. As the screen narrows, those 12 columns shrink proportionally until widgets become too thin to read or use. The dashboard needs to reflow at tablet and phone widths so widgets stay usable.

## What Changes

- The widget grid reduces its **column count at width breakpoints** instead of shrinking 12 fixed columns: **12 (desktop) → 6 (tablet) → 1 (phone)**, via Gridstack v12's native `columnOpts.breakpoints`. Widgets scale proportionally; on phone every widget becomes full-width and stacks vertically.
- **Layout editing (drag / resize / delete / add) is gated to desktop width.** Below the tablet breakpoint the dashboard is read-only. This keeps the persisted layout authored only in 12-column terms, so a responsive collapse can never be saved as if it were the canonical layout.
- Breakpoints are measured against the **grid's own width** (not the window), so the dashboard reflows correctly regardless of the sidebar state.
- No change to the widget contract, the data sources, the tile chrome, or the save payload shape.

## Capabilities

### New Capabilities
- `dashboard-grid-responsive`: responsive column-count breakpoints for the widget dashboard grid (12/6/1 by grid width) and the rule that layout editing is available only at desktop width.

### Modified Capabilities
<!-- None: the widget-dashboard grid layout has no archived spec yet (it belongs to the
     still-active `add-composable-dashboard-widgets` change); this introduces the responsive
     behavior as its own capability rather than a delta against an unarchived change. -->
- None.

## Business rules affected

None.

## Harness rules applicable

- **HR-BARRELS-001** (informational) — COMPLY: no new barrels; edits stay within existing files and import patterns.
- **HR-BARRELS-002** (blocking) — COMPLY: no deep cross-imports or barrel cycles introduced; the grid keeps importing Gridstack types directly as today.
- **HR-PORTS-001** (`frontend/src/@aurora/**`) — COMPLY: the change is self-contained Gridstack configuration inside `@aurora/modules/dashboard`; no `@app` import is added.
- **HR-MODES-001** (informational) — COMPLY: framework-mode change to a reusable `@aurora` component (generalizes the grid for all consumers).
- **HR-CODEGEN-001** (blocking) — COMPLY: the touched files (`dashboard-grid.component.ts`, optionally `dashboard.component.ts`) are hand-written framework code, not `@aurora-catalyst-generated`; no generated/`.origin` reconciliation involved.

## Impact

- **Code**: `frontend/src/@aurora/modules/dashboard/components/dashboard-grid/dashboard-grid.component.ts` (add `columnOpts` to the Gridstack init options; expose/gate edit-availability by width). Possibly `dashboard.component.ts` and/or `dashboard-grid.component.css` for the edit-mode-by-width wiring and any breakpoint CSS.
- **Dependencies**: none added — uses Gridstack v12.6's existing `columnOpts` / `Responsive` API.
- **Persistence**: unchanged payload; editing gated to desktop guarantees only the 12-column layout is ever saved.
- **Tests**: unit coverage for the responsive options and the edit-availability gate; manual browser verification at desktop / tablet / phone widths.
