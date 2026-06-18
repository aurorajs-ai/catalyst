import type { DashboardGridItem, DashboardGridItemGeometry } from './dashboard-grid.component';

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
