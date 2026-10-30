/**
 * Component spec for the "Ocupación por hora" widget. `echarts/*` is mocked so the real
 * `AuroraChart` mounts without a canvas and the test reads the option objects `setOption`
 * receives; Apollo is a stub that records the variables of every request.
 */
import '@angular/compiler';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { QueueLoadHistoryWidgetComponent } from './queue-load-history.widget';
import type { QueueLoadHistorySeries } from './queue-load.types';

const echarts = vi.hoisted(() => ({
  MarkLineComponent: { name: 'MarkLineComponent' },
  registered: [] as unknown[],
  chart: {
    dispose: vi.fn(),
    resize: vi.fn(),
    setOption: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}));

// A plain function, not `vi.fn`: the registration happens once at import time, before any test
// could reset a spy.
vi.mock('echarts/core', () => ({
  init: vi.fn(() => echarts.chart),
  use: (modules: unknown[]) => echarts.registered.push(...modules),
}));
vi.mock('echarts/charts', () => ({
  BarChart: {},
  LineChart: {},
  PieChart: {},
  ScatterChart: {},
}));
vi.mock('echarts/components', () => ({
  DataZoomComponent: {},
  GridComponent: {},
  LegendComponent: {},
  TitleComponent: {},
  TooltipComponent: {},
  MarkLineComponent: echarts.MarkLineComponent,
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

class NoopResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
globalThis.ResizeObserver = NoopResizeObserver as unknown as typeof ResizeObserver;

const history: QueueLoadHistorySeries[] = [
  { queueName: 'queue-a', points: [{ at: '2026-10-30T09:00:00.000Z', occupancy: 0.4 }] },
  { queueName: 'queue-b', points: [{ at: '2026-10-30T09:00:00.000Z', occupancy: 0.9 }] },
];

function setup(query = vi.fn(() => of({ data: { history } }))) {
  echarts.chart.setOption.mockClear();
  TestBed.configureTestingModule({
    imports: [
      QueueLoadHistoryWidgetComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {} },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [{ provide: Apollo, useValue: { query } }],
  });
  return { query, fixture: TestBed.createComponent(QueueLoadHistoryWidgetComponent) };
}

async function render(fixture: ComponentFixture<QueueLoadHistoryWidgetComponent>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function requestedRanges(query: ReturnType<typeof vi.fn>): string[] {
  return query.mock.calls.map(
    (call) => (call[0] as { variables: { range: string } }).variables.range,
  );
}

function rangeButton(fixture: ComponentFixture<unknown>, labelKey: string): HTMLButtonElement {
  const buttons = Array.from(
    (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
  ) as HTMLButtonElement[];
  const button = buttons.find((b) => b.textContent?.trim() === labelKey);
  if (!button) {
    throw new Error(`No range button "${labelKey}"`);
  }
  return button;
}

describe('QueueLoadHistoryWidgetComponent', () => {
  it('registers the markLine component with echarts', () => {
    expect(echarts.registered).toContain(echarts.MarkLineComponent);
  });

  it('loads the last day first', async () => {
    const { fixture, query } = setup();
    await render(fixture);

    expect(requestedRanges(query)).toEqual(['DAY_1']);
  });

  it('draws one line per queue and one 70 % reference line', async () => {
    const { fixture } = setup();
    await render(fixture);

    const option = echarts.chart.setOption.mock.calls[0][0] as {
      series: { name: string; type: string; markLine?: { data: { yAxis: number }[] } }[];
    };
    expect(option.series.map((s) => [s.name, s.type])).toEqual([
      ['queue-a', 'line'],
      ['queue-b', 'line'],
    ]);
    expect(option.series.flatMap((s) => s.markLine?.data ?? [])).toEqual([{ yAxis: 70 }]);
  });

  it('offers 1 d, 7 d, 15 d and 30 d in the tile', async () => {
    const { fixture } = setup();
    await render(fixture);

    for (const key of ['Day1', 'Days7', 'Days15', 'Days30']) {
      expect(rangeButton(fixture, `queue-manager.load.range.${key}`)).toBeDefined();
    }
  });

  it('reloads the chart for the selected range', async () => {
    const { fixture, query } = setup();
    await render(fixture);

    rangeButton(fixture, 'queue-manager.load.range.Days7').click();
    await render(fixture);

    expect(requestedRanges(query)).toEqual(['DAY_1', 'DAYS_7']);
    expect(echarts.chart.setOption).toHaveBeenCalledTimes(2);
  });

  it('refreshes with the range currently selected', async () => {
    const { fixture, query } = setup();
    await render(fixture);
    rangeButton(fixture, 'queue-manager.load.range.Days15').click();
    await render(fixture);

    fixture.componentInstance.refresh();

    expect(requestedRanges(query)).toEqual(['DAY_1', 'DAYS_15', 'DAYS_15']);
  });

  it('shows an error state when the query fails', async () => {
    const { fixture } = setup(vi.fn(() => throwError(() => new Error('boom'))));
    await render(fixture);

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="error-state"]'),
    ).not.toBeNull();
    expect(echarts.chart.setOption).not.toHaveBeenCalled();
  });
});
