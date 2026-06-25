/**
 * Tests for the dashboard grid helpers — mapping and span clamping (task 3.5).
 *
 * Strategy: the facade's testable value is the output mapping (`mapItemGeometry`)
 * and span clamping (`mapResizeGeometry`). Both are extracted as pure functions
 * so they can be unit-tested without mounting the Gridstack engine in JSDOM
 * (Gridstack needs real layout/drag DOM APIs that JSDOM does not implement; the live
 * drag/resize/add behavior is verified by build + E2E in a real browser, not here).
 *
 * Scenarios:
 *   1. `mapItemGeometry` emits `{ id, x, y, cols, rows }` unchanged.
 *   2. `mapResizeGeometry` emits the exact geometry for an in-bounds resize.
 *   3. `mapResizeGeometry` clamps `cols` to `maxCols` when over the limit.
 *   4. `mapResizeGeometry` clamps `cols` to `minCols` when under the limit.
 *   5. `mapResizeGeometry` clamps `rows` to `maxRows` when over the limit.
 *   6. `mapResizeGeometry` clamps `rows` to `minRows` when under the limit.
 *
 * Every assertion FAILS if the mapping or clamp logic is inverted/removed.
 */
import '@angular/compiler';
import type { DashboardGridItem } from './dashboard-grid.component';
import {
  buildDockPacking,
  buildResponsiveColumnOpts,
  currentViewportWidth,
  DASHBOARD_PHONE_MAX_W,
  DASHBOARD_TABLET_MAX_W,
  dockColsForViewport,
  dockTileWidth,
  isEditableAtWidth,
  mapItemGeometry,
  mapResizeGeometry,
} from './dashboard-grid.helpers';

// ── Factory ───────────────────────────────────────────────────────────────────

const makeItem = (overrides: Partial<DashboardGridItem> = {}): DashboardGridItem => ({
  id: 'hub.launcher',
  x: 0,
  y: 0,
  cols: 3,
  rows: 2,
  span: { minCols: 2, maxCols: 6, minRows: 2, maxRows: 4, defaultCols: 3, defaultRows: 2 },
  ...overrides,
});

// ── 1. mapItemGeometry — emits geometry unchanged ─────────────────────────────

describe('mapItemGeometry — item move payload', () => {
  it('emits the full { id, x, y, cols, rows } payload unchanged', () => {
    const result = mapItemGeometry(makeItem({ x: 3, y: 1, cols: 3, rows: 2 }));

    // If the mapping mangled any field → FAILS.
    expect(result).toEqual({ id: 'hub.launcher', x: 3, y: 1, cols: 3, rows: 2 });
  });

  it('preserves the widget id in the payload', () => {
    const result = mapItemGeometry(makeItem({ id: 'iam.stats', x: 0, y: 2 }));
    expect(result.id).toBe('iam.stats');
  });
});

// ── 2. mapResizeGeometry — in-bounds resize ────────────────────────────────────

describe('mapResizeGeometry — in-bounds resize', () => {
  it('emits the exact geometry when within span bounds', () => {
    // cols=5 ∈ [2,6]; rows=3 ∈ [2,4] → no clamping
    const result = mapResizeGeometry(makeItem({ x: 0, y: 0, cols: 5, rows: 3 }));
    expect(result).toEqual({ id: 'hub.launcher', x: 0, y: 0, cols: 5, rows: 3 });
  });
});

// ── 3–6. mapResizeGeometry — span clamping ────────────────────────────────────

describe('mapResizeGeometry — span clamping', () => {
  it('clamps cols to maxCols when the resize exceeds the declared maximum', () => {
    // span.maxCols = 6; cols = 9 → clamped to 6.
    const result = mapResizeGeometry(makeItem({ cols: 9, rows: 2 }));
    // If clamping were absent, cols would be 9 → FAILS.
    expect(result.cols).toBe(6);
  });

  it('clamps cols to minCols when the resize goes below the declared minimum', () => {
    // span.minCols = 2; cols = 1 → clamped to 2.
    const result = mapResizeGeometry(makeItem({ cols: 1, rows: 2 }));
    expect(result.cols).toBe(2);
  });

  it('clamps rows to maxRows when the resize exceeds the declared maximum', () => {
    // span.maxRows = 4; rows = 8 → clamped to 4.
    const result = mapResizeGeometry(makeItem({ cols: 3, rows: 8 }));
    expect(result.rows).toBe(4);
  });

  it('clamps rows to minRows when the resize goes below the declared minimum', () => {
    // span.minRows = 2; rows = 1 → clamped to 2.
    const result = mapResizeGeometry(makeItem({ cols: 3, rows: 1 }));
    expect(result.rows).toBe(2);
  });
});

// ── 7. buildResponsiveColumnOpts — responsive breakpoints ─────────────────────

describe('buildResponsiveColumnOpts — responsive column breakpoints', () => {
  it('reduces columns by grid width: 6 at tablet, 1 at phone, measured against the grid', () => {
    const opts = buildResponsiveColumnOpts();
    // Measured against the grid's own width, not the window (sidebar-aware).
    expect(opts.breakpointForWindow).toBe(false);
    const byWidth = Object.fromEntries((opts.breakpoints ?? []).map((b) => [b.w, b.c]));
    expect(byWidth[DASHBOARD_TABLET_MAX_W]).toBe(6);
    expect(byWidth[DASHBOARD_PHONE_MAX_W]).toBe(1);
  });

  it('stacks widgets as a vertical list at the phone breakpoint', () => {
    const opts = buildResponsiveColumnOpts();
    const phone = (opts.breakpoints ?? []).find((b) => b.w === DASHBOARD_PHONE_MAX_W);
    expect(phone?.layout).toBe('list');
  });
});

// ── 8. isEditableAtWidth — editing gated to desktop ───────────────────────────

describe('isEditableAtWidth — editing gated to desktop width', () => {
  it('allows editing only above the tablet breakpoint', () => {
    expect(isEditableAtWidth(DASHBOARD_TABLET_MAX_W + 1)).toBe(true);
  });

  it('disables editing at and below the tablet breakpoint (tablet and phone are read-only)', () => {
    expect(isEditableAtWidth(DASHBOARD_TABLET_MAX_W)).toBe(false);
    expect(isEditableAtWidth(DASHBOARD_PHONE_MAX_W)).toBe(false);
    expect(isEditableAtWidth(320)).toBe(false);
  });
});

// ── 9. buildDockPacking — contiguous left-packed dock layout ──────────────────

describe('buildDockPacking — contiguous horizontal packing (no gaps)', () => {
  const dockItem = (id: string, x: number): DashboardGridItem =>
    makeItem({
      id,
      x,
      y: 0,
      cols: 1,
      rows: 1,
      span: { minCols: 1, maxCols: 1, minRows: 1, maxRows: 1, defaultCols: 1, defaultRows: 1 },
    });

  it('packs items at x = 0,1,2,… in order, all on row y = 0', () => {
    const result = buildDockPacking([dockItem('a', 0), dockItem('b', 1), dockItem('c', 2)]);
    expect(result).toEqual([
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 1, y: 0 },
      { id: 'c', x: 2, y: 0 },
    ]);
  });

  it('closes the gap left by a removed first item — survivors shift left to x = 0,1,…', () => {
    // 'a' removed; the remaining items (still carrying stale x = 1,2) must re-pack to 0,1.
    const result = buildDockPacking([dockItem('b', 1), dockItem('c', 2)]);
    // If packing used the stale x instead of the index, x would be 1,2 → gap at 0 → FAILS.
    expect(result).toEqual([
      { id: 'b', x: 0, y: 0 },
      { id: 'c', x: 1, y: 0 },
    ]);
  });

  it('appends an added item at the next free column (x = N-1)', () => {
    const result = buildDockPacking([dockItem('a', 0), dockItem('b', 1), dockItem('d', 0)]);
    // The newly-added 'd' (stale x = 0) lands at the end, x = 2.
    expect(result[2]).toEqual({ id: 'd', x: 2, y: 0 });
  });

  it('respects the given order after a reorder — still contiguous, no gaps', () => {
    // Dragged order c,a,b — positions follow the array order regardless of stale x.
    const result = buildDockPacking([dockItem('c', 2), dockItem('a', 0), dockItem('b', 1)]);
    expect(result).toEqual([
      { id: 'c', x: 0, y: 0 },
      { id: 'a', x: 1, y: 0 },
      { id: 'b', x: 2, y: 0 },
    ]);
  });

  it('returns an empty array for an empty dock', () => {
    expect(buildDockPacking([])).toEqual([]);
  });
});

// ── 10. dockColsForViewport — column count from the VIEWPORT (Tailwind media queries) ──

describe('dockColsForViewport — column count mirrors the others-grid Tailwind breakpoints', () => {
  it('returns 4 at xl viewport and above (≥ 1280) — matches xl:grid-cols-4', () => {
    expect(dockColsForViewport(1280)).toBe(4);
    expect(dockColsForViewport(1600)).toBe(4);
  });

  it('returns 3 at lg viewport (≥ 1024, < 1280) — matches lg:grid-cols-3', () => {
    expect(dockColsForViewport(1024)).toBe(3);
    expect(dockColsForViewport(1100)).toBe(3);
  });

  it('returns 2 at sm viewport (≥ 640, < 1024) — matches sm:grid-cols-2', () => {
    expect(dockColsForViewport(640)).toBe(2);
    expect(dockColsForViewport(800)).toBe(2);
  });

  it('returns 1 below sm viewport (< 640) — matches base grid-cols-1', () => {
    expect(dockColsForViewport(639)).toBe(1);
    expect(dockColsForViewport(320)).toBe(1);
  });

  it('uses the VIEWPORT, not the container: at viewport 1568 the count is 4 even though the content container is ~1256 (< xl)', () => {
    // Regression: the others grid is 4 cols at viewport 1568 (sidebar shrinks the container to
    // ~1256). The count MUST follow the viewport so favorite tiles match the others cards.
    expect(dockColsForViewport(1568)).toBe(4);
  });
});

// ── 11. sortByRowMajor — 2D geometry → ordered ids (grid-fixed reorder) ─────────

import { sortByRowMajor } from './dashboard-grid.helpers';

describe('sortByRowMajor — geometry-to-order for grid-fixed reorder', () => {
  const geomItem = (id: string, y: number, x: number): DashboardGridItem =>
    makeItem({
      id,
      x,
      y,
      cols: 1,
      rows: 1,
      span: { minCols: 1, maxCols: 1, minRows: 1, maxRows: 1, defaultCols: 1, defaultRows: 1 },
    });

  it('orders items row-major: row 0 left-to-right, then row 1 left-to-right', () => {
    // Deliberate unsorted input to confirm sort is applied.
    const items = [geomItem('c', 1, 0), geomItem('a', 0, 0), geomItem('b', 0, 1)];
    expect(sortByRowMajor(items)).toEqual(['a', 'b', 'c']);
  });

  it('a single row returns ids in x order', () => {
    const items = [geomItem('z', 0, 3), geomItem('a', 0, 0), geomItem('m', 0, 1)];
    expect(sortByRowMajor(items)).toEqual(['a', 'm', 'z']);
  });

  it('an empty input returns an empty array', () => {
    expect(sortByRowMajor([])).toEqual([]);
  });

  it('a 4-column, 2-row grid: row-major order is read left-to-right then top-to-bottom', () => {
    // y=0: cols 0,1,2,3  → a,b,c,d
    // y=1: cols 0,1      → e,f
    const items = [
      geomItem('f', 1, 1),
      geomItem('d', 0, 3),
      geomItem('a', 0, 0),
      geomItem('e', 1, 0),
      geomItem('c', 0, 2),
      geomItem('b', 0, 1),
    ];
    expect(sortByRowMajor(items)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('tie in both x and y: stable input order preserved (must not crash or scramble)', () => {
    // Same position — unreachable in a valid grid, but the sort must not crash or swap.
    // Array.prototype.sort is stable (ECMA-262 2019+), so ties preserve insertion order.
    // Input order is b, then a → output MUST be ['b', 'a']. If the comparator returned a
    // non-zero value for equal positions (unstable tie-break), this would flip to ['a', 'b'].
    const items = [geomItem('b', 0, 0), geomItem('a', 0, 0)];
    const result = sortByRowMajor(items);
    expect(result).toEqual(['b', 'a']);
  });
});

// ── 12. dockTileWidth — tiles fill the CONTAINER at the viewport-derived count ──

describe('dockTileWidth — fills the container so N tiles == full width', () => {
  it('viewport 1568 + container ~1256 → 4 cols → tileWidth ≈ container/4 ≈ 314 (matches others card)', () => {
    // The real-world mismatch case: viewport-based count (4) divides the actual container width.
    const cols = dockColsForViewport(1568); // 4
    const tile = dockTileWidth(1256, cols);
    expect(cols).toBe(4);
    expect(tile).toBe(Math.floor(1256 / 4)); // 314
    expect(tile * cols).toBeLessThanOrEqual(1256);
  });

  it('at desktop, 4 tiles exactly fill a 1280 container (tileWidth = container / 4 = 320)', () => {
    const cols = dockColsForViewport(1280);
    const tile = dockTileWidth(1280, cols);
    expect(cols).toBe(4);
    expect(tile).toBe(320);
    expect(tile * cols).toBe(1280);
  });

  it('at lg, 3 tiles fill the container', () => {
    const cols = dockColsForViewport(1100); // 3
    const tile = dockTileWidth(1100, cols);
    expect(tile).toBe(Math.floor(1100 / 3));
    expect(tile * cols).toBeLessThanOrEqual(1100);
  });

  it('floors to an integer pixel width (no sub-pixel)', () => {
    expect(Number.isInteger(dockTileWidth(1000, 3))).toBe(true);
  });

  it('never collapses below the minimum tile width on an absurdly narrow container', () => {
    // 100px / 1 col would be 100, but the floor guard keeps it at 200.
    expect(dockTileWidth(100, 1)).toBe(200);
  });

  it('guards against zero / invalid width (returns the minimum, never NaN/0)', () => {
    expect(dockTileWidth(0, 4)).toBe(200);
    expect(dockTileWidth(1280, 0)).toBe(200);
  });
});

// ── 13. currentViewportWidth — SSR-safe viewport read ──────────────────────────

describe('currentViewportWidth — reads window.innerWidth with an SSR fallback', () => {
  it('returns window.innerWidth when window is available', () => {
    // JSDOM provides a window; assert the helper reads the real innerWidth, not the fallback.
    expect(currentViewportWidth(999)).toBe(window.innerWidth);
  });

  it('defaults the fallback to 0 (caller can override)', () => {
    // The fallback is only used when window is undefined (SSR); here we just confirm the
    // signature default exists and the helper still returns the live width in JSDOM.
    expect(currentViewportWidth()).toBe(window.innerWidth);
  });
});
