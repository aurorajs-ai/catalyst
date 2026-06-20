import type { Type } from '@angular/core';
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
import type { AuroraWidgetDef, AuroraWidgetLink, AuroraWidgetSpan } from '../aurora-widget-def';
import type { RefreshableWidget } from '../refreshable-widget';
import type { WidgetCategory } from '../widget-category';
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
      this._state.set(runWidgetDataSource(this.source()));
    });
  }
}

// ─── ChartWidgetConfig ────────────────────────────────────────────────────────

interface ChartWidgetConfig {
  chartType: ChartType;
  source: WidgetDataSource<ChartSeries[]>;
  xAxisData?: string[];
  options?: EChartsCoreOption;
}

// ─── defineChartWidget ────────────────────────────────────────────────────────

/** Default span for chart widgets: medium-large tile. */
const CHART_DEFAULT_SPAN: AuroraWidgetSpan = {
  minCols: 3,
  maxCols: 6,
  minRows: 3,
  maxRows: 6,
  defaultCols: 4,
  defaultRows: 3,
};

export interface DefineChartWidgetConfig extends ChartWidgetConfig {
  id: string;
  translation: string;
  iconUrl: string;
  description?: string;
  permission?: string | string[];
  category?: WidgetCategory;
  span?: AuroraWidgetSpan;
  link?: AuroraWidgetLink;
}

/**
 * Factory that converts a typed `DefineChartWidgetConfig` into an
 * `AuroraWidgetDef`. The archetype config fields are placed in `inputs`
 * for forwarding via `[ngComponentOutletInputs]`.
 */
export function defineChartWidget(config: DefineChartWidgetConfig): AuroraWidgetDef {
  const { id, translation, iconUrl, description, permission, category, span, link } = config;
  const { chartType, source, xAxisData, options } = config;

  return {
    id,
    translation,
    iconUrl,
    description,
    permission,
    category,
    link,
    span: span ?? CHART_DEFAULT_SPAN,
    inputs: {
      chartType,
      source,
      ...(xAxisData !== undefined && { xAxisData }),
      ...(options !== undefined && { options }),
    },
    component: (): Promise<Type<unknown>> => Promise.resolve(ChartWidgetComponent as Type<unknown>),
  };
}
