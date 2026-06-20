import {
  Component,
  computed,
  inject,
  Injector,
  input,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import type { EChartsCoreOption } from 'echarts/core';
import { AuroraChart } from '../../../components/chart';
import type { RefreshableWidget } from '../refreshable-widget';
import type { WidgetDataSource } from '../widget-data-source';
import { runWidgetDataSource, type WidgetDataSourceState } from '../widget-data-source-runner';

// ─── ChartType ────────────────────────────────────────────────────────────────

export const CHART_TYPE = {
  AREA: 'area',
  BAR: 'bar',
  LINE: 'line',
  PIE: 'pie',
} as const;

export type ChartType = (typeof CHART_TYPE)[keyof typeof CHART_TYPE];

// ─── ChartSeries ──────────────────────────────────────────────────────────────

export interface ChartSeries {
  name?: string;
  data: (number | { name: string; value: number })[];
}

// ─── buildChartOptions — pure, exported for testing ──────────────────────────

/**
 * Converts archetype config (chartType + series + optional axes + optional
 * extra options) into an ECharts `EChartsCoreOption` object.
 *
 * - `pie`: no axes; passes first series' data directly.
 * - `area`: renders as `line` series with `areaStyle: {}` (ECharts convention).
 * - `bar` / `line`: cartesian chart with category xAxis and value yAxis.
 * - `extraOptions` is spread on top so callers can override any field.
 */
export function buildChartOptions(
  chartType: ChartType,
  series: ChartSeries[],
  xAxisData: string[] | null,
  extraOptions: EChartsCoreOption | null,
): EChartsCoreOption {
  let base: Record<string, unknown>;

  if (chartType === 'pie') {
    base = {
      tooltip: { trigger: 'item' },
      series: [
        {
          type: 'pie',
          // ECharts centers the pie over the WHOLE canvas by default (center 50%/50%,
          // box top:0 bottom:0), so the bottom legend "fills" the lower half while the
          // upper half is left empty — a dead band above the slices. We reserve room at
          // the bottom for the legend and let the pie center in the remaining area, so
          // the slices grow to fill the tile and the whitespace stays balanced. `radius`
          // is a percentage, so this adapts as the widget is resized.
          top: 8,
          bottom: 48,
          radius: '72%',
          center: ['50%', '50%'],
          data: series[0]?.data ?? [],
        },
      ],
    };
  } else {
    const seriesType = chartType === 'area' ? 'line' : chartType;
    const areaStyle = chartType === 'area' ? { areaStyle: {} } : {};

    base = {
      xAxis: { type: 'category', data: xAxisData ?? [] },
      yAxis: { type: 'value' },
      series: series.map((s) => ({
        name: s.name,
        type: seriesType,
        data: s.data,
        ...areaStyle,
      })),
    };
  }

  if (extraOptions !== null) {
    return { ...base, ...extraOptions } as EChartsCoreOption;
  }

  return base as EChartsCoreOption;
}

// ─── ChartWidgetComponent ─────────────────────────────────────────────────────

/**
 * Archetype component for chart widgets.
 *
 * A single component handles all four chart types (area / bar / line / pie)
 * by forwarding `chartType` into `buildChartOptions`. The ECharts `options`
 * object is derived reactively from the runner state so the chart updates
 * whenever new data arrives.
 *
 * Implements `RefreshableWidget` to support the tile chrome's refresh button.
 */
@Component({
  selector: 'aurora-chart-widget',
  imports: [AuroraChart],
  template: `
    @if (loading()) {
      <div class="bg-muted h-full w-full animate-pulse rounded"></div>
    } @else if (error()) {
      <div
        data-testid="error-state"
        aria-live="polite"
        role="alert"
        class="text-destructive flex items-center gap-2 text-sm"
      >
        <span aria-hidden="true">⚠</span>
        <span>Failed to load widget data.</span>
      </div>
    } @else {
      <aurora-chart
        class="block h-full"
        [options]="echartsOptions()"
      />
    }
  `,
})
export class ChartWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Inputs ──────────────────────────────────────────────────────────────

  readonly chartType = input.required<ChartType>();
  readonly source = input.required<WidgetDataSource<ChartSeries[]>>();
  readonly xAxisData = input<string[] | null>(null);
  readonly options = input<EChartsCoreOption | null>(null);

  // ─── Private ─────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _state = signal<WidgetDataSourceState<ChartSeries[]> | null>(null);

  // ─── Derived signals ─────────────────────────────────────────────────────

  readonly loading = computed(() => this._state()?.loading() ?? true);
  readonly value = computed(() => this._state()?.value() ?? null);
  readonly error = computed(() => this._state()?.error() ?? null);

  readonly echartsOptions = computed((): EChartsCoreOption | null => {
    const series = this.value();
    if (series === null) return null;
    return buildChartOptions(this.chartType(), series, this.xAxisData(), this.options());
  });

  // ─── Lifecycle ───────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._run();
  }

  // ─── RefreshableWidget ───────────────────────────────────────────────────

  refresh(): void {
    this._run();
  }

  // ─── Private ─────────────────────────────────────────────────────────────

  private _run(): void {
    runInInjectionContext(this._injector, () => {
      this._state()?.unsubscribe();
      this._state.set(runWidgetDataSource(this.source()));
    });
  }
}
