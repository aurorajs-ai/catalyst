import type { Responsive } from 'gridstack';
import type { DashboardGridItem, DashboardGridItemGeometry } from './dashboard-grid.component';

// ── Responsive breakpoints ──────────────────────────────────────────────────────

/**
 * Max grid width (px) for the TABLET breakpoint: at or below this the grid drops to 6 columns,
 * and layout editing is disabled. Above it is desktop (12 columns, editable).
 */
export const DASHBOARD_TABLET_MAX_W = 768;

/**
 * Max grid width (px) for the PHONE breakpoint: at or below this the grid drops to a single
 * column and widgets stack full-width.
 */
export const DASHBOARD_PHONE_MAX_W = 480;

/**
 * Builds the Gridstack `columnOpts` that reflow the grid by its OWN width (not the window, so an
 * expanded/collapsed sidebar doesn't distort it): 12 columns on desktop, 6 on tablet, 1 on phone.
 * Phone uses `layout: 'list'` to stack widgets full-width in order; the general/tablet transition
 * uses `moveScale` so spans scale proportionally. 6 and 1 are ≤ the 12-column max, so Gridstack
 * computes element widths inline — no extra static column CSS is needed.
 */
export function buildResponsiveColumnOpts(): Responsive {
  return {
    breakpointForWindow: false,
    layout: 'moveScale',
    breakpoints: [
      { w: DASHBOARD_TABLET_MAX_W, c: 6 },
      { w: DASHBOARD_PHONE_MAX_W, c: 1, layout: 'list' },
    ],
  };
}

/**
 * Whether layout editing (drag/resize/delete/add) is allowed at the given grid width. Editing is
 * gated to DESKTOP width (above the tablet breakpoint) so the persisted layout is only ever
 * authored in 12-column terms — a responsive collapse to 6/1 columns can never be saved as the
 * canonical layout.
 */
export function isEditableAtWidth(width: number): boolean {
  return width > DASHBOARD_TABLET_MAX_W;
}

/**
 * Maps a `DashboardGridItem` to the `DashboardGridItemGeometry` payload
 * emitted by `itemChange` (no clamping — position changes preserve the current cols/rows).
 */
export function mapItemGeometry(item: DashboardGridItem): DashboardGridItemGeometry {
  return { id: item.id, x: item.x, y: item.y, cols: item.cols, rows: item.rows };
}

/**
 * Maps a resized `DashboardGridItem` to the `DashboardGridItemGeometry` payload,
 * clamping `cols` and `rows` to the item's declared `span` min/max.
 *
 * Design decision D4: the facade enforces per-widget span constraints so that
 * gridster never returns a size outside the widget's declared limits.
 */
export function mapResizeGeometry(item: DashboardGridItem): DashboardGridItemGeometry {
  const clampedCols = Math.min(Math.max(item.cols, item.span.minCols), item.span.maxCols);
  const clampedRows = Math.min(Math.max(item.rows, item.span.minRows), item.span.maxRows);

  return { id: item.id, x: item.x, y: item.y, cols: clampedCols, rows: clampedRows };
}
