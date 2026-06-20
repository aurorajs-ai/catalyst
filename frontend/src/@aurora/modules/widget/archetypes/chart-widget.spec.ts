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
import { of } from 'rxjs';
import type { WidgetDataSource } from '../widget-data-source';
import { defineChartWidget } from './chart-widget';
import {
  buildChartOptions,
  ChartWidgetComponent,
  type ChartSeries,
} from './chart-widget.component';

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
