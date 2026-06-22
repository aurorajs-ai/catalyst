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
  buildResponsiveColumnOpts,
  DASHBOARD_PHONE_MAX_W,
  DASHBOARD_TABLET_MAX_W,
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
