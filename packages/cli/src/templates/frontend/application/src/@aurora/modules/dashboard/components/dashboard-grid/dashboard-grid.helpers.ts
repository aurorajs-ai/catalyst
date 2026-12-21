import type { GridStackMode, GridStackOptions, Responsive } from 'gridstack';
import type { DashboardGridItem, DashboardGridItemGeometry } from './dashboard-grid.component';

// ── Layout mode ─────────────────────────────────────────────────────────────────

/**
 * Gridstack layout mode for every dashboard grid: `'top'` is vertical gravity — widgets compact
 * upward into free rows. It does NOT pack horizontally; the dock does that in `buildDockPacking`.
 */
export const DASHBOARD_GRID_MODE: GridStackMode = 'top';

// ── Fixed-cell resize lock ──────────────────────────────────────────────────────

/**
 * Resize-disabling gridstack options for the launchpad fixed-cell modes (`dock`, `grid-fixed`).
 * Every tile is a uniform 1×1 and must be DRAG-ONLY — no resize handles. `disableResize` turns
 * off resize behavior; `resizable.handles: ''` asks gridstack not to register handle directions.
 * (Gridstack 14 still injects a handle element for an empty `handles` string, so the launchpad
 * CSS also hard-hides `.ui-resizable-handle` in these modes — this config is the engine-level half.)
 */
export const FIXED_CELL_RESIZE_DISABLED: Pick<GridStackOptions, 'resizable' | 'disableResize'> = {
  resizable: { handles: '' },
  disableResize: true,
};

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

// ── Dock packing ────────────────────────────────────────────────────────────

/** Target position for a single dock tile after horizontal re-packing. */
export interface DockTilePosition {
  id: string;
  x: number;
  y: number;
}

/**
 * Computes the contiguous, left-packed positions for a single-row horizontal dock.
 *
 * Gridstack's `'top'` mode (`DASHBOARD_GRID_MODE`) only provides VERTICAL gravity (items fall to the lowest free
 * row); it does NOT pack horizontally. So when a dock tile is removed, the surviving tiles
 * keep their old `x` and a gap opens where the removed tile was. This helper produces the
 * desired layout — every item placed at `x = its index in the ordered list`, `y = 0` — which
 * the component then applies to the gridstack engine, guaranteeing no gaps.
 *
 * Pure function (no DOM, no engine) so the packing contract is unit-testable.
 *
 * @param items The dock items in their desired left-to-right order.
 * @returns One `{ id, x, y }` per item, with `x` = 0,1,2,… and `y` = 0.
 */
export function buildDockPacking(items: readonly DashboardGridItem[]): DockTilePosition[] {
  return items.map((item, index) => ({ id: item.id, x: index, y: 0 }));
}

// ── Dock responsive width ─────────────────────────────────────────────────────

/**
 * Tailwind breakpoints (px) that mirror the "others"-grid card layout
 * (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`).
 *
 * IMPORTANT: Tailwind responsive prefixes are MEDIA QUERIES keyed off the VIEWPORT width, NOT the
 * element/container width. So the dock column COUNT must be decided from `window.innerWidth` with
 * these exact thresholds to match the others grid; the actual pixel DIVISION then uses the
 * container width (see `dockTileWidth`).
 */
export const DOCK_BREAKPOINT_SM = 640;
export const DOCK_BREAKPOINT_LG = 1024;
export const DOCK_BREAKPOINT_XL = 1280;

/**
 * Number of tiles the dock should lay out per row — mirrors the others-grid Tailwind breakpoints so
 * a row of dock favorites matches a row of others cards: 4 at xl, 3 at lg, 2 at sm, 1 below.
 *
 * Takes the VIEWPORT width (`window.innerWidth`), NOT the container width: Tailwind's
 * `sm:`/`lg:`/`xl:` prefixes are viewport media queries, so at viewport 1568 (content container
 * ~1256 after sidebar+padding) the others grid is 4 cols even though the container is < 1280. Using
 * the container width here would pick 3 cols and produce wider, mismatched tiles.
 */
export function dockColsForViewport(viewportWidth: number): number {
  if (viewportWidth >= DOCK_BREAKPOINT_XL) return 4;
  if (viewportWidth >= DOCK_BREAKPOINT_LG) return 3;
  if (viewportWidth >= DOCK_BREAKPOINT_SM) return 2;
  return 1;
}

/**
 * Computes the per-tile gridstack column-cell width so `cols` tiles exactly fill the CONTAINER.
 *
 * gridstack lays each `.grid-stack-item` on a column boundary of `tileWidth` and insets its
 * `.grid-stack-item-content` by `margin` on every side, so the VISIBLE card = `tileWidth − 2×margin`
 * and the gap between two cards = `2×margin` (16px with margin=8) — matching the others-grid
 * `gap-4`. Setting `tileWidth = containerWidth / cols` makes a full row of `cols` tiles
 * (grid element width = cols × tileWidth) exactly fill the container, so a dock favorite is the same
 * width as an others card. `cols` comes from `dockColsForViewport` (viewport-based, to match
 * Tailwind), while the division uses the actual CONTAINER width. A guard floor keeps tiles from
 * collapsing on absurdly narrow widths.
 *
 * @param containerWidth The dock scroll-container's inner width (px).
 * @param cols The target columns per row (from `dockColsForViewport`).
 */
export function dockTileWidth(containerWidth: number, cols: number): number {
  const MIN_TILE_WIDTH = 200;
  if (containerWidth <= 0 || cols <= 0) return MIN_TILE_WIDTH;
  return Math.max(MIN_TILE_WIDTH, Math.floor(containerWidth / cols));
}

// ── Grid-fixed reorder helper ─────────────────────────────────────────────────

// ── Viewport read (SSR-safe) ───────────────────────────────────────────────────

/**
 * Returns the current viewport width (`window.innerWidth`) with an SSR-safe fallback.
 * Use this everywhere a viewport width is needed instead of inlining
 * `typeof window !== 'undefined' ? window.innerWidth : fallback` with drifting fallbacks.
 *
 * @param fallback Value to use when `window` is unavailable (SSR). Defaults to 0.
 */
export function currentViewportWidth(fallback = 0): number {
  return typeof window !== 'undefined' ? window.innerWidth : fallback;
}
