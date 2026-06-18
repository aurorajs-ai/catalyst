import type { DashboardWidgetDef } from '@aurora';
import type { DashboardGridItem } from '../../../../../../@aurora/modules/dashboard/components';
import type { DashboardLayoutItem } from '../layout';

/**
 * Resolves persisted layout items against the set of visible widgets.
 *
 * Items whose `widgetId` does not match any entry in `visibleWidgets` are silently
 * dropped — this handles forward-compatible widget removal (design D7).
 *
 * @param layoutItems - Persisted layout rows from the backend.
 * @param visibleWidgets - Permission-filtered widget definitions for the current account.
 * @returns Grid items that have a matching visible widget, in original order.
 */
export function resolveLayoutItems(
  layoutItems: DashboardLayoutItem[],
  visibleWidgets: DashboardWidgetDef[],
): DashboardGridItem[] {
  const widgetMap = new Map(visibleWidgets.map((w) => [w.id, w]));

  return layoutItems.flatMap((item) => {
    const widgetDef = widgetMap.get(item.widgetId);
    if (widgetDef === undefined) {
      return [];
    }

    return [
      {
        id: item.id,
        x: item.x,
        y: item.y,
        cols: item.cols,
        rows: item.rows,
        span: widgetDef.span,
      },
    ];
  });
}

/**
 * Finds the next available grid position for a new widget.
 * Scans each row from top-left; returns the first cell not occupied by an existing item.
 *
 * Simple greedy strategy: place at the lowest y where there is room.
 * Good enough for the catalog "add" flow — the gridster collision engine will push
 * overlapping items automatically if needed.
 *
 * @param existingItems - Current layout items.
 * @param cols - Width in columns for the new widget.
 * @param totalCols - Total columns in the grid (default 12).
 * @returns `{ x, y }` position for the new item.
 */
export function findNextPosition(
  existingItems: DashboardGridItem[],
  cols: number,
  totalCols = 12,
): { x: number; y: number } {
  if (existingItems.length === 0) {
    return { x: 0, y: 0 };
  }

  const maxY = existingItems.reduce((acc, item) => Math.max(acc, item.y + item.rows), 0);

  // Try each row from y=0
  for (let y = 0; y <= maxY; y++) {
    for (let x = 0; x <= totalCols - cols; x++) {
      const overlaps = existingItems.some(
        (item) =>
          x < item.x + item.cols && x + cols > item.x && y < item.y + item.rows && y + 1 > item.y,
      );

      if (!overlaps) {
        return { x, y };
      }
    }
  }

  // Append below existing items
  return { x: 0, y: maxY };
}
