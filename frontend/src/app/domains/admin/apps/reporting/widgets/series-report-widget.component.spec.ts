/**
 * TDD spec for the Series report widget (tasks.md 4.6), happy path only.
 *
 * Same Apollo-mock escape hatch as `value-report-widget.component.spec.ts`
 * (vitest refuses `vi.mock` on the relative sub-barrel import). `echarts/core`
 * is mocked too (an ABSOLUTE import, allowed) — same strategy as
 * `chart.component.spec.ts` — so the widget can mount its real `AuroraChart`
 * without touching a canvas, and the test asserts on the EXACT option object
 * `setOption` receives.
 *
 * Every assertion fails if the corresponding logic regresses:
 *   - the X axis carries the dimension's values in ROW ORDER;
 *   - one series per chosen Y measure, with its own values;
 *   - `chartType` picks a line or a bar series.
 */
import '@angular/compiler';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { SeriesReportWidgetComponent } from './series-report-widget.component';

// ── echarts/core mock (absolute import — vi.mock is supported here) ─────────

function makeChartInstanceMock() {
  return { dispose: vi.fn(), resize: vi.fn(), setOption: vi.fn(), on: vi.fn(), off: vi.fn() };
}
const chartInstanceMock = makeChartInstanceMock();

vi.mock('echarts/core', () => ({
  init: vi.fn(() => chartInstanceMock),
  use: vi.fn(),
}));
vi.mock('echarts/charts', () => ({ BarChart: {}, LineChart: {}, PieChart: {}, ScatterChart: {} }));
vi.mock('echarts/components', () => ({
  DataZoomComponent: {},
  GridComponent: {},
  LegendComponent: {},
  TitleComponent: {},
  TooltipComponent: {},
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

class NoopResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
globalThis.ResizeObserver = NoopResizeObserver as unknown as typeof ResizeObserver;

// ── Raw wire fixture ──────────────────────────────────────────────────────────

const rawResult = {
  tooLarge: null,
  columns: [
    { key: 'month', label: 'Month', type: 'dimension', unit: null },
    { key: 'billed', label: 'Billed', type: 'measure', unit: null },
    { key: 'orders', label: 'Orders', type: 'measure', unit: null },
  ],
  rows: [
    ['Jan', 100, 5],
    ['Feb', 200, 8],
  ],
  meta: { total: null, mode: 'client' },
};

function baseConfig(chartType: 'line' | 'bar') {
  return {
    version: 1,
    reportId: 'r1',
    filters: {},
    mapping: { x: 'month', y: ['billed', 'orders'], chartType },
  };
}

// ── Harness ──────────────────────────────────────────────────────────────────

async function setup(config: unknown): Promise<ComponentFixture<SeriesReportWidgetComponent>> {
  chartInstanceMock.setOption.mockClear();
  const mutate = vi.fn(() => of({ data: { reportingExecuteReportReport: rawResult } }));

  TestBed.configureTestingModule({
    imports: [
      SeriesReportWidgetComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: { reporting: {} } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [provideRouter([]), { provide: Apollo, useValue: { mutate } }],
  });
  const fixture = TestBed.createComponent(SeriesReportWidgetComponent);
  TestBed.runInInjectionContext(() => {
    fixture.componentRef.setInput('config', config);
  });
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

interface EChartsSeriesOption {
  name: string;
  type: string;
  data: (number | null)[];
}

function lastOptions(): { xAxis: { data: string[] }; series: EChartsSeriesOption[] } {
  const calls = chartInstanceMock.setOption.mock.calls;
  return calls[calls.length - 1][0];
}

// ── Categories and series ────────────────────────────────────────────────────

describe('SeriesReportWidgetComponent — categories and series', () => {
  it('plots the X dimension categories in row order, one series per Y measure', async () => {
    await setup(baseConfig('bar'));

    const options = lastOptions();
    expect(options.xAxis.data).toEqual(['Jan', 'Feb']);
    expect(options.series).toHaveLength(2);
    expect(options.series[0].data).toEqual([100, 200]);
    expect(options.series[1].data).toEqual([5, 8]);
  });

  it('renders a bar series when chartType is "bar"', async () => {
    await setup(baseConfig('bar'));
    expect(lastOptions().series.every((s) => s.type === 'bar')).toBe(true);
  });

  it('renders a line series when chartType is "line"', async () => {
    await setup(baseConfig('line'));
    expect(lastOptions().series.every((s) => s.type === 'line')).toBe(true);
  });
});

// ── Null/non-numeric measure is a GAP, never a fake zero (SPEC CONFORMITY) ────
//
// Before this fix, a null (or otherwise non-numeric) measure value was plotted as `0` —
// indistinguishable from a real zero reading. ECharts renders `null` as a gap in the
// line/bar, which is the honest representation: "no data for this point", not "zero".

describe('SeriesReportWidgetComponent — null measure renders as a gap, not zero', () => {
  it('maps a null measure cell to null in the series data (never 0)', async () => {
    const mutate = vi.fn(() =>
      of({
        data: {
          reportingExecuteReportReport: {
            tooLarge: null,
            columns: [
              { key: 'month', label: 'Month', type: 'dimension', unit: null },
              { key: 'billed', label: 'Billed', type: 'measure', unit: null },
            ],
            rows: [
              ['Jan', 100],
              ['Feb', null],
            ],
            meta: { total: null, mode: 'client' },
          },
        },
      }),
    );
    chartInstanceMock.setOption.mockClear();
    TestBed.configureTestingModule({
      imports: [
        SeriesReportWidgetComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: { reporting: {} } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [provideRouter([]), { provide: Apollo, useValue: { mutate } }],
    });
    const fixture = TestBed.createComponent(SeriesReportWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('config', {
        version: 1,
        reportId: 'r1',
        filters: {},
        mapping: { x: 'month', y: ['billed'], chartType: 'line' },
      });
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const options = lastOptions();
    // Real value survives, missing/non-numeric one is a GAP (null), never a fabricated 0.
    expect(options.series[0].data).toEqual([100, null]);
  });
});
