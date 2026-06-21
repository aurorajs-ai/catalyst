/**
 * Tests for the Chart archetype (task 2.2).
 *
 * Coverage (pure logic only — no echarts DOM in JSDOM):
 *   A. buildChartOptions — pie chart series type
 *   B. buildChartOptions — bar chart with xAxis
 *   C. buildChartOptions — area chart produces line series with areaStyle
 *   D. buildChartOptions — extraOptions merge
 *   E. defineChartWidget — factory output shape
 *   F. Single component serves multiple chart types (same component ref)
 *   G. Type-level check: missing chartType/source is a compile error (comment-asserted)
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import type { WidgetDataSource } from '../widget-data-source';
import { defineChartWidget } from './chart-widget';
import {
  buildChartOptions,
  ChartWidgetComponent,
  type ChartSeries,
} from './chart-widget.component';

/** Minimal Transloco setup — ChartWidgetComponent injects TranslocoService. */
const TRANSLOCO_TESTING = TranslocoTestingModule.forRoot({
  langs: {},
  translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
});

// ── A. buildChartOptions — pie ────────────────────────────────────────────────

describe('buildChartOptions — pie chart', () => {
  it('produces a series with type "pie"', () => {
    const series: ChartSeries[] = [{ data: [{ name: 'A', value: 10 }] }];
    const result = buildChartOptions('pie', series, null, null);
    const seriesArr = result['series'] as { type: string }[];
    expect(seriesArr[0].type).toBe('pie');
  });

  it('does not include xAxis or yAxis for pie charts', () => {
    const series: ChartSeries[] = [{ data: [{ name: 'B', value: 5 }] }];
    const result = buildChartOptions('pie', series, null, null);
    expect(result['xAxis']).toBeUndefined();
    expect(result['yAxis']).toBeUndefined();
  });

  it('reserves bottom room for the legend so the pie fills the tile (no dead band)', () => {
    const series: ChartSeries[] = [{ data: [{ name: 'A', value: 10 }] }];
    const result = buildChartOptions('pie', series, null, null);
    const seriesArr = result['series'] as {
      top: number;
      bottom: number;
      radius: string;
      center: [string, string];
    }[];
    // The pie centers in the area ABOVE the legend (bottom inset), not over the whole
    // canvas — otherwise the legend fills the lower half and the top is left empty.
    expect(seriesArr[0].bottom).toBeGreaterThan(0);
    expect(seriesArr[0].radius).toBe('72%');
    expect(seriesArr[0].center).toEqual(['50%', '50%']);
  });
});

// ── B. buildChartOptions — bar ────────────────────────────────────────────────

describe('buildChartOptions — bar chart', () => {
  it('produces xAxis with category type and series type "bar"', () => {
    const series: ChartSeries[] = [{ data: [10, 20, 30] }];
    const result = buildChartOptions('bar', series, ['Jan', 'Feb', 'Mar'], null);
    const xAxis = result['xAxis'] as { type: string; data: string[] };
    expect(xAxis.type).toBe('category');
    expect(xAxis.data).toEqual(['Jan', 'Feb', 'Mar']);

    const seriesArr = result['series'] as { type: string }[];
    expect(seriesArr[0].type).toBe('bar');
  });

  it('uses an empty array for xAxisData when null is passed', () => {
    const series: ChartSeries[] = [{ data: [1] }];
    const result = buildChartOptions('bar', series, null, null);
    const xAxis = result['xAxis'] as { data: unknown[] };
    expect(xAxis.data).toEqual([]);
  });

  it('derives category labels from {name,value} data points when xAxisData is null', () => {
    // The bar widgets emit `{ name, value }` points with no explicit xAxisData; the axis must
    // be labelled from those names so each column is identifiable (otherwise unlabelled axis).
    const series: ChartSeries[] = [
      {
        data: [
          { name: 'AUTHORIZATION_CODE', value: 129 },
          { name: 'PASSWORD', value: 1 },
        ],
      },
    ];
    const result = buildChartOptions('bar', series, null, null);
    const xAxis = result['xAxis'] as { data: string[]; axisLabel: { overflow: string } };
    expect(xAxis.data).toEqual(['AUTHORIZATION_CODE', 'PASSWORD']);
    // Long labels are truncated with an ellipsis (full name remains available via the tooltip).
    expect(xAxis.axisLabel.overflow).toBe('truncate');
  });

  it('adds an axis-triggered tooltip so hovering a column reveals its name and value', () => {
    const series: ChartSeries[] = [{ data: [{ name: 'A', value: 1 }] }];
    const result = buildChartOptions('bar', series, null, null);
    const tooltip = result['tooltip'] as { trigger: string };
    expect(tooltip.trigger).toBe('axis');
  });
});

// ── C. buildChartOptions — area ───────────────────────────────────────────────

describe('buildChartOptions — area chart', () => {
  it('produces series with type "line" and an areaStyle property', () => {
    const series: ChartSeries[] = [{ data: [1, 2, 3] }];
    const result = buildChartOptions('area', series, null, null);
    const seriesArr = result['series'] as { type: string; areaStyle: unknown }[];
    expect(seriesArr[0].type).toBe('line');
    expect(seriesArr[0].areaStyle).toBeDefined();
  });
});

// ── D. buildChartOptions — extraOptions merge ─────────────────────────────────

describe('buildChartOptions — extraOptions merge', () => {
  it('merges extra tooltip option into the output', () => {
    const series: ChartSeries[] = [{ data: [1] }];
    const extra = { tooltip: { trigger: 'axis' } };
    const result = buildChartOptions('line', series, null, extra as never);
    expect(result['tooltip']).toEqual({ trigger: 'axis' });
  });
});

// ── E. defineChartWidget — factory output shape ───────────────────────────────

describe('defineChartWidget — factory output shape', () => {
  it('returns an AuroraWidgetDef with correct id, inputs.chartType, and inputs.source', () => {
    const source: WidgetDataSource<ChartSeries[]> = { kind: 'observable', connect: () => of([]) };

    const def = defineChartWidget({
      id: 'test.chart',
      translation: 'test.chart.title',
      iconUrl: 'https://example.com/icon.svg',
      chartType: 'bar',
      source,
    });

    expect(def.id).toBe('test.chart');
    expect(def.inputs?.['chartType']).toBe('bar');
    expect(def.inputs?.['source']).toBe(source);
    expect(def.span).toBeDefined();
    expect(def.span.defaultCols).toBe(4);
    expect(def.span.defaultRows).toBe(3);
    expect(typeof def.component).toBe('function');
  });
});

// ── F. Single component serves multiple chart types ───────────────────────────

describe('defineChartWidget — single component for multiple types', () => {
  it('bar and pie definitions resolve to the same component constructor', async () => {
    const source: WidgetDataSource<ChartSeries[]> = { kind: 'observable', connect: () => of([]) };

    const barDef = defineChartWidget({
      id: 'test.bar',
      translation: 'test.bar.title',
      iconUrl: 'https://example.com/icon.svg',
      chartType: 'bar',
      source,
    });

    const pieDef = defineChartWidget({
      id: 'test.pie',
      translation: 'test.pie.title',
      iconUrl: 'https://example.com/icon.svg',
      chartType: 'pie',
      source,
    });

    const barComp = await barDef.component();
    const pieComp = await pieDef.component();
    expect(barComp).toBe(pieComp);
    expect(barComp).toBe(ChartWidgetComponent);
  });
});

// G. Type-level check: missing `chartType` or `source` must be a compile error.
// The calls below would fail TS if uncommented — both fields are required:
//   defineChartWidget({ id: 'x', translation: 'x', iconUrl: 'x', source })
//   defineChartWidget({ id: 'x', translation: 'x', iconUrl: 'x', chartType: 'bar' })

// ── H. Error state rendered ───────────────────────────────────────────────────

describe('ChartWidgetComponent — error state rendered', () => {
  it('renders [data-testid="error-state"] when the source errors', () => {
    const source: WidgetDataSource<ChartSeries[]> = {
      kind: 'observable',
      connect: () => throwError(() => new Error('chart error')),
    };

    TestBed.configureTestingModule({ imports: [ChartWidgetComponent, TRANSLOCO_TESTING] });

    const fixture = TestBed.createComponent(ChartWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('chartType', 'bar');
      fixture.componentRef.setInput('source', source);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    // If the template has no error branch, the element would be absent → FAILS.
    expect(el.querySelector('[data-testid="error-state"]')).not.toBeNull();
    // Loading skeleton must not be visible.
    expect(el.querySelector('.animate-pulse')).toBeNull();
  });
});

// ── I. Loading skeleton rendered ──────────────────────────────────────────────

describe('ChartWidgetComponent — loading skeleton rendered', () => {
  it('renders the loading skeleton while the source has not emitted', () => {
    const subject = new Subject<ChartSeries[]>();
    const source: WidgetDataSource<ChartSeries[]> = {
      kind: 'observable',
      connect: () => subject.asObservable(),
    };

    TestBed.configureTestingModule({ imports: [ChartWidgetComponent, TRANSLOCO_TESTING] });

    const fixture = TestBed.createComponent(ChartWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('chartType', 'bar');
      fixture.componentRef.setInput('source', source);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    // If loading skeleton is not rendered while pending, this would be null → FAILS.
    expect(el.querySelector('.animate-pulse')).not.toBeNull();
    expect(el.querySelector('[data-testid="error-state"]')).toBeNull();
  });
});

// ── J. Unsubscribe on refresh — primary source (_state) ──────────────────────

describe('ChartWidgetComponent — unsubscribe on refresh (primary source)', () => {
  it('tears down the previous _state subscription on refresh (unsubscribe-on-refresh)', () => {
    const subjects: Subject<ChartSeries[]>[] = [];
    const connect = vi.fn(() => {
      const s = new Subject<ChartSeries[]>();
      subjects.push(s);
      return s.asObservable();
    });
    const source: WidgetDataSource<ChartSeries[]> = { kind: 'observable', connect };

    TestBed.configureTestingModule({ imports: [ChartWidgetComponent, TRANSLOCO_TESTING] });
    const fixture = TestBed.createComponent(ChartWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('chartType', 'line');
      fixture.componentRef.setInput('source', source);
    });
    fixture.detectChanges(); // first run subscribes to subjects[0]

    expect(subjects[0].observed).toBe(true);

    (fixture.componentInstance as ChartWidgetComponent).refresh(); // should unsubscribe subjects[0], subscribe subjects[1]

    // BITE: if `this._state()?.unsubscribe()` is removed from _run(), subjects[0] stays observed.
    expect(subjects[0].observed).toBe(false);
    expect(subjects[1].observed).toBe(true);
  });
});
