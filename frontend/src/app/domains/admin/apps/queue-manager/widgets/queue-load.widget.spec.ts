/**
 * Component spec for the "Carga de las colas" widget. Same strategy as the reporting widgets:
 * `echarts/*` is mocked (absolute imports) so the real `AuroraChart` mounts without a canvas and
 * the test reads the exact option objects `setOption` receives; Apollo is a stub.
 */
import '@angular/compiler';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QUEUE_LIST_ROW_HEIGHT_PX, QUEUE_LIST_VISIBLE_HEIGHT_PX } from './queue-load.derive';
import type { QueueLoad, QueueLoadOverview } from './queue-load.types';
import { QueueLoadWidgetComponent } from './queue-load.widget';

const echarts = vi.hoisted(() => ({
  GaugeChart: { name: 'GaugeChart' },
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
  GaugeChart: echarts.GaugeChart,
}));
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

function load(overrides: Partial<QueueLoad>): QueueLoad {
  return {
    queueName: 'queue-a',
    measuredAt: '2026-10-30T10:00:00.000Z',
    occupancy: 0.5,
    state: 'RELAXED',
    pending: 0,
    isPendingGrowing: false,
    timeToDrainMs: 0,
    slots: 1,
    hasPossibleRetentionLoss: false,
    ...overrides,
  };
}

const worst = load({
  queueName: 'queue-b',
  occupancy: 0.85,
  state: 'BUSY',
  pending: 40,
  timeToDrainMs: 120_000,
});

const overview: QueueLoadOverview = {
  queues: [load({ queueName: 'queue-a' }), worst],
  worst,
};

function setup(query = vi.fn(() => of({ data: { overview } }))) {
  echarts.chart.setOption.mockClear();
  TestBed.configureTestingModule({
    imports: [
      QueueLoadWidgetComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {} },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [{ provide: Apollo, useValue: { query } }],
  });
  return { query, fixture: TestBed.createComponent(QueueLoadWidgetComponent) };
}

async function render(fixture: ComponentFixture<QueueLoadWidgetComponent>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function renderedOptions(): { series: { type: string }[] }[] {
  return echarts.chart.setOption.mock.calls.map((call) => call[0]);
}

function setHidden(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
}

afterEach(() => {
  setHidden(false);
  vi.useRealTimers();
});

describe('QueueLoadWidgetComponent', () => {
  it('registers the gauge chart type with echarts', () => {
    expect(echarts.registered).toContain(echarts.GaugeChart);
  });

  it('renders the gauge for the worst queue and one bar chart for the queues', async () => {
    const { fixture } = setup();
    await render(fixture);

    const options = renderedOptions();
    const gauge = options.find((o) => o.series[0].type === 'gauge') as unknown as {
      series: { data: { value: number }[] }[];
    };
    const bars = options.find((o) => o.series[0].type === 'bar') as unknown as {
      yAxis: { data: string[] };
    };

    expect(gauge.series[0].data[0].value).toBe(85);
    expect(bars.yAxis.data).toEqual(['queue-b', 'queue-a']);
  });

  it('separates the gauge block from the queue list with a divider', async () => {
    const { fixture } = setup();
    await render(fixture);

    const element = fixture.nativeElement as HTMLElement;
    const list = element.querySelector<HTMLElement>('[data-testid="queue-list"]')!;

    expect(list.previousElementSibling?.tagName.toLowerCase()).toBe('hlm-separator');
  });

  it('scrolls the queue list inside a five-row window and keeps one fixed-height row per queue', async () => {
    const { fixture } = setup();
    await render(fixture);

    const element = fixture.nativeElement as HTMLElement;
    const list = element.querySelector<HTMLElement>('[data-testid="queue-list"]')!;
    const bars = element.querySelector<HTMLElement>('[data-testid="queue-bars"]')!;

    expect(list.style.maxHeight).toBe(`${QUEUE_LIST_VISIBLE_HEIGHT_PX}px`);
    expect(list.classList.contains('overflow-y-auto')).toBe(true);
    expect(bars.style.height).toBe(`${overview.queues.length * QUEUE_LIST_ROW_HEIGHT_PX}px`);
  });

  it('shows the worst queue percentage as text inside the gauge', async () => {
    const { fixture } = setup();
    await render(fixture);

    const text = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="gauge-percent"]',
    );
    expect(text?.textContent?.trim()).toBe('85%');
  });

  it('shows the worst queue name, pending jobs and time to drain', async () => {
    const { fixture } = setup();
    await render(fixture);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('queue-b');
    expect(text).toContain('40');
    expect(text).toContain('120 s');
    expect(text).toContain('queue-manager.load.state.Busy');
  });

  it('shows the worst queue state as an outline tag with a dot coloured by state', async () => {
    const { fixture } = setup();
    await render(fixture);

    const tag = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '[data-testid="state-tag"]',
    )!;
    const dot = tag.querySelector<HTMLElement>('[data-testid="state-dot"]')!;

    expect(tag.getAttribute('variant')).toBe('outline');
    expect(dot.classList.contains('bg-amber-500')).toBe(true);
    expect(tag.textContent).toContain('queue-manager.load.state.Busy');
  });

  it('shows an error state when the query fails', async () => {
    const { fixture } = setup(vi.fn(() => throwError(() => new Error('boom'))));
    await render(fixture);

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[data-testid="error-state"]')).not.toBeNull();
    expect(renderedOptions()).toHaveLength(0);
  });

  it('refetches on refresh()', async () => {
    const { fixture, query } = setup();
    await render(fixture);

    fixture.componentInstance.refresh();

    expect(query).toHaveBeenCalledTimes(2);
  });

  it('refetches every 5 minutes while the document is visible', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const { fixture, query } = setup();
    fixture.detectChanges();
    expect(query).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(5 * 60_000);

    expect(query).toHaveBeenCalledTimes(2);
  });

  it('does not refetch while the document is hidden', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const { fixture, query } = setup();
    fixture.detectChanges();
    setHidden(true);

    vi.advanceTimersByTime(15 * 60_000);

    expect(query).toHaveBeenCalledTimes(1);
  });
});
