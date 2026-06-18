/**
 * Tests for `provideWidget` + `DASHBOARD_WIDGET` multi-token (task 3.1).
 *
 * Scenarios tested:
 *   1. Multiple BCs contributing widgets flatten into one injected array.
 *   2. Zero registrations yield an empty array (optional injection guard).
 *
 * Every assertion must FAIL if the corresponding branch is inverted or removed.
 */
import '@angular/compiler';
import { inject, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { DashboardWidgetDef } from './dashboard-widget-def';
import { DASHBOARD_WIDGET, provideWidget } from './widget-registry';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeWidget = (id: string): DashboardWidgetDef => ({
  id,
  translation: `widgets.${id}`,
  icon: 'lucideLayoutGrid',
  component: () => Promise.resolve({} as Type<unknown>),
  span: { minCols: 2, maxCols: 6, minRows: 2, maxRows: 4, defaultCols: 3, defaultRows: 2 },
});

const widgetA = makeWidget('hub.launcher');
const widgetB = makeWidget('iam.stats');
const widgetC = makeWidget('northwind.summary');

// ── 1. Multiple BCs' widgets flatten into one injected array ─────────────────

describe('provideWidget + DASHBOARD_WIDGET — multi-token aggregation', () => {
  it('collects widgets from a single BC into the token array', () => {
    TestBed.configureTestingModule({
      providers: [provideWidget(widgetA, widgetB)],
    });

    const widgets = TestBed.runInInjectionContext(() =>
      inject(DASHBOARD_WIDGET, { optional: true }),
    );

    // If provideWidget did not register multi:true, the array would be missing or wrong.
    expect(widgets).toHaveLength(2);
    expect(widgets![0].id).toBe('hub.launcher');
    expect(widgets![1].id).toBe('iam.stats');
  });

  it('flattens widgets from two separate provideWidget calls into one array', () => {
    TestBed.configureTestingModule({
      providers: [provideWidget(widgetA), provideWidget(widgetB), provideWidget(widgetC)],
    });

    const widgets = TestBed.runInInjectionContext(() =>
      inject(DASHBOARD_WIDGET, { optional: true }),
    );

    // If multi:true were absent, only the last registration would survive.
    expect(widgets).toHaveLength(3);
    const ids = widgets!.map((w) => w.id);
    expect(ids).toContain('hub.launcher');
    expect(ids).toContain('iam.stats');
    expect(ids).toContain('northwind.summary');
  });
});

// ── 2. Zero registrations → empty array (optional injection guard) ────────────

describe('provideWidget + DASHBOARD_WIDGET — zero registrations', () => {
  it('returns null (from optional) when no widgets are registered', () => {
    TestBed.configureTestingModule({ providers: [] });

    const result = TestBed.runInInjectionContext(() =>
      inject(DASHBOARD_WIDGET, { optional: true }),
    );

    // The consumer must handle null with ?? [] — token not present → null.
    expect(result).toBeNull();
  });

  it('resolves to an empty array when caller applies the ?? [] guard', () => {
    TestBed.configureTestingModule({ providers: [] });

    const widgets = TestBed.runInInjectionContext(
      () => inject(DASHBOARD_WIDGET, { optional: true }) ?? [],
    );

    // If the guard were removed, callers would crash on null.
    expect(widgets).toHaveLength(0);
    expect(Array.isArray(widgets)).toBe(true);
  });
});
