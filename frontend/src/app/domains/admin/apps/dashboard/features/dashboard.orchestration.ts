/**
 * Pure orchestration helpers for the dashboard page (task 6.1).
 *
 * The page component wires these to `LayoutService` + signals + the gridster facade.
 * They are extracted as pure functions because angular-gridster2 cannot mount in JSDOM
 * (NG0103 with the zoneless provider — see `dashboard.helpers.spec.ts`), so the page's
 * testable contract lives here, not in a rendered component.
 *
 * The page itself is verified by code-review + the component spec's flow tests
 * (LayoutService mocked, grid stubbed).
 */
import type { AuroraWidgetDef, DashboardGridItem, DashboardGridItemGeometry } from '@aurora';
import type { DashboardSaveLayoutItem, DashboardSaveMyLayoutInput } from '../layout';
import { findNextPosition } from './dashboard.helpers';

/**
 * Applies a geometry change (drag or resize) to the grid items list, immutably.
 *
 * The matching item (by `id`) gets its `x/y/cols/rows` replaced with the payload's;
 * every other item is returned untouched. Items not present in the list are ignored
 * (the grid only ever emits geometry for an item it is rendering).
 *
 * Returns the SAME array reference when the geometry is unchanged. This is critical:
 * gridster fires `itemChange`/`itemResize` on EVERY layout pass (not just user drags),
 * including no-op passes. If we always produced a new array, the `items` signal would
 * emit, re-bind `[items]`, trigger another gridster layout, fire the callback again… an
 * infinite change-detection loop (NG0103). Returning the identical reference on a no-op
 * stops the feedback at the signal level.
 *
 * @param items - Current placed grid items.
 * @param geometry - The `{ id, x, y, cols, rows }` payload from `itemChange`/`itemResize`.
 * @returns The same array if nothing changed; otherwise a NEW array with the item updated.
 */
export function applyGeometryChange(
  items: DashboardGridItem[],
  geometry: DashboardGridItemGeometry,
): DashboardGridItem[] {
  const index = items.findIndex((item) => item.id === geometry.id);
  if (index === -1) {
    return items;
  }

  const current = items[index];
  if (
    current.x === geometry.x &&
    current.y === geometry.y &&
    current.cols === geometry.cols &&
    current.rows === geometry.rows
  ) {
    return items;
  }

  const next = items.slice();
  next[index] = {
    ...current,
    x: geometry.x,
    y: geometry.y,
    cols: geometry.cols,
    rows: geometry.rows,
  };
  return next;
}

/**
 * Places a newly chosen widget into the current layout at the next free position.
 *
 * Width/height come from the widget's `span.defaultCols/defaultRows`; the position is
 * computed by `findNextPosition` so the new tile does not overlap an existing one. The
 * returned grid item carries a temporary client-side id (the backend assigns the real PK
 * on save; the page re-fetches afterwards to rehydrate).
 *
 * @param items - Current placed grid items.
 * @param widget - The widget definition chosen from the catalog.
 * @param tempId - A client-side id for the new item until the server assigns one.
 * @returns A NEW array with the new item appended at its computed position.
 */
export function addWidgetItem(
  items: DashboardGridItem[],
  widget: AuroraWidgetDef,
  tempId: string,
): DashboardGridItem[] {
  const { x, y } = findNextPosition(items, widget.span.defaultCols);

  const newItem: DashboardGridItem = {
    id: tempId,
    x,
    y,
    cols: widget.span.defaultCols,
    rows: widget.span.defaultRows,
    span: widget.span,
  };

  return [...items, newItem];
}

/**
 * Removes a placed item from the layout by id, immutably.
 *
 * @param items - Current placed grid items.
 * @param id - The id of the item to remove.
 * @returns A NEW array without the removed item.
 */
export function removeItem(items: DashboardGridItem[], id: string): DashboardGridItem[] {
  return items.filter((item) => item.id !== id);
}

/**
 * Maps a grid item to the widget id that backs it.
 *
 * The grid item's `id` is the persisted layout-item id (or a temp id), NOT the widget id.
 * The widget id is recovered from the original layout rows by matching the layout-item id,
 * or — for items added this session whose layout-item id is temporary — from a parallel map
 * the page maintains. This helper is the page's lookup contract.
 */
export function toSaveItem(
  item: DashboardGridItem,
  widgetIdById: ReadonlyMap<string, string>,
  configById: ReadonlyMap<string, unknown>,
): DashboardSaveLayoutItem | null {
  const widgetId = widgetIdById.get(item.id);
  if (widgetId === undefined) {
    return null;
  }

  return {
    widgetId,
    x: item.x,
    y: item.y,
    cols: item.cols,
    rows: item.rows,
    // Opaque, per-instance config (design D1/D2): resolved by grid-item id, sent explicitly as
    // `null` when the instance has none, so the backend persists exactly what is on screen.
    config: configById.get(item.id) ?? null,
  };
}

/**
 * Builds the `save-my-layout` payload from the current grid items.
 *
 * Each grid item is mapped to its backing `widgetId` via `widgetIdById`; items whose
 * widget id cannot be resolved are dropped (defensive — should not happen in practice).
 * Position/size come straight from the grid item, so the persisted layout matches exactly
 * what the user sees after drag/resize/add/delete.
 *
 * @param items - Current placed grid items.
 * @param widgetIdById - Map from grid-item id → widget id (built by the page).
 * @param configById - Map from grid-item id → opaque per-instance config (design D1/D2).
 * @returns The mutation payload ready for `LayoutService.saveMyLayout`.
 */
export function buildSavePayload(
  items: DashboardGridItem[],
  widgetIdById: ReadonlyMap<string, string>,
  configById: ReadonlyMap<string, unknown>,
): DashboardSaveMyLayoutInput {
  const saveItems = items.flatMap((item) => {
    const saveItem = toSaveItem(item, widgetIdById, configById);
    return saveItem === null ? [] : [saveItem];
  });

  return { items: saveItems };
}
