import {
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  input,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import type { EChartsCoreOption } from 'echarts/core';
import { merge } from 'rxjs';
import { AuroraChart } from '../../../components/chart';
import type { RefreshableWidget } from '../refreshable-widget';
import type { WidgetDataSource } from '../widget-data-source';
import { runWidgetDataSource, type WidgetDataSourceState } from '../widget-data-source-runner';
import { deriveScopes } from '../widget-scope-deriver';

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

// ─── translateSeriesLabels — exported pure helper for opt-in i18n ─────────────

/**
 * Translates the `name` of each data-point in a `ChartSeries[]` array using
 * the provided Transloco key prefix. Returns the original array reference when
 * `prefix` is `null` (i18nLabels is off), so the caller can detect the no-op case.
 *
 * Resolution: `transloco.translate(prefix + name)`.
 * If the composed key has no translation, Transloco's missing handler returns the
 * key itself (`prefix + name`). In that case we fall back to the raw `name` — this
 * prevents the user from seeing an ugly full-key string in the chart.
 *
 * Only `{ name, value }` data-point shapes carry a translatable name; bare
 * number data-points (time-series values) are left untouched.
 *
 * @param series  The original chart series (never mutated).
 * @param prefix  Full-key prefix including trailing dot, e.g. `'o-auth.client.GrantType.'`.
 *                Pass `null` to signal "no translation" — the original series is returned.
 * @param transloco `TranslocoService` instance used for synchronous key lookup.
 * @returns A new series array with translated names, or the original array when `prefix` is null.
 */
export function translateSeriesLabels(
  series: ChartSeries[],
  prefix: string | null,
  transloco: TranslocoService,
): ChartSeries[] {
  if (prefix === null) {
    return series;
  }

  return series.map((s) => ({
    ...s,
    data: s.data.map((point) => {
      if (typeof point === 'object' && point !== null && 'name' in point) {
        const composedKey = `${prefix}${point.name}`;
        const translated = transloco.translate(composedKey);
        // If translation is missing, Transloco returns the key itself.
        // Fall back to the raw name so no ugly key string appears in the chart.
        const label = translated === composedKey ? point.name : translated;
        return { ...point, name: label };
      }
      return point;
    }),
  }));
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

    // Category-axis labels: explicit `xAxisData` wins; otherwise derive them from the first
    // series' data-point names (the `{ name, value }` shape the widgets emit). Without this,
    // named bar/line data renders on an UNLABELLED axis — the columns plot by index with no
    // way to tell which category each one is. Values still come from each point's `value`,
    // so index alignment with the derived labels is preserved.
    const categories =
      xAxisData ??
      (series[0]?.data ?? [])
        .map((point) => (typeof point === 'object' && point !== null ? point.name : null))
        .filter((name): name is string => name !== null);

    base = {
      // Hover tooltip: `trigger: 'axis'` shows the category label (e.g. AUTHORIZATION_CODE)
      // plus each series' value at that column — the bar-chart equivalent of the pie's
      // per-item tooltip, so hovering a column reveals its name and value.
      tooltip: { trigger: 'axis' },
      // `containLabel: true` reserves room for BOTH the y-axis value labels (left) and the
      // rotated/truncated category labels (bottom), adapting to whatever the values and labels
      // need — so a widget with large y-values doesn't clip its scale.
      grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
      xAxis: {
        type: 'category',
        data: categories,
        // `interval: 0` forces EVERY category label to render (ECharts otherwise hides
        // overlapping ones); `rotate: 30` tilts them. Long labels are capped at `width` px and
        // ECharts adds the ellipsis automatically via `overflow: 'truncate'` (no manual
        // measuring needed) — the full name is still available on hover via the tooltip.
        axisLabel: { interval: 0, rotate: 30, fontSize: 10, width: 64, overflow: 'truncate' },
      },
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
 * When `i18nLabels` is `true`, each data-point name is translated by composing
 * `i18nLabelKeyPrefix + name` as a full Transloco key (fallback: raw name).
 * The translation re-runs on every language change via `selectTranslation`.
 * Data mappers remain pure — they emit raw enum codes; translation lives here.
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
  /**
   * When `true`, each data-point name is translated using `i18nLabelKeyPrefix + name`
   * as the full Transloco key, with fallback to the raw name. Default: `false`.
   */
  readonly i18nLabels = input<boolean>(false);
  /**
   * Scope-qualified prefix for the label keys (e.g. `'o-auth.client.GrantType.'`).
   * Required when `i18nLabels` is `true`.
   */
  readonly i18nLabelKeyPrefix = input<string | null>(null);

  // ─── Private ─────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _transloco = inject(TranslocoService);
  private readonly _state = signal<WidgetDataSourceState<ChartSeries[]> | null>(null);

  /**
   * Incremented each time a new language's translations become available.
   * Reading it in `echartsOptions` makes the computed re-evaluate on language change.
   */
  private readonly _langTick = signal(0);

  // ─── Derived signals ─────────────────────────────────────────────────────

  readonly loading = computed(() => this._state()?.loading() ?? true);
  readonly value = computed(() => this._state()?.value() ?? null);
  readonly error = computed(() => this._state()?.error() ?? null);

  readonly echartsOptions = computed((): EChartsCoreOption | null => {
    // Establish reactive dependency on language changes.
    this._langTick();

    const series = this.value();
    if (series === null) return null;

    // Apply opt-in i18n label translation (D5).
    const prefix = this.i18nLabels() ? (this.i18nLabelKeyPrefix() ?? null) : null;
    const translatedSeries = translateSeriesLabels(series, prefix, this._transloco);

    return buildChartOptions(this.chartType(), translatedSeries, this.xAxisData(), this.options());
  });

  // ─── Lifecycle ───────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._run();
    this._subscribeToLangChanges();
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

  /**
   * Subscribes to translation-ready events. Merges the global `selectTranslation()`
   * stream with a `selectTranslation(scope)` stream for the BC scope the chart's
   * label key prefix belongs to (e.g. `'o-auth'` from `'o-auth.client.GrantType.'`).
   *
   * The global stream fires on every lang change (after base translations load),
   * which is correct when `i18nLabels` is off or no prefix is set. The per-scope
   * stream fires when the BC scope file for the new language is loaded — making the
   * archetype more targeted to its own scope while still reacting to global changes.
   *
   * Uses `selectTranslation` (not bare `langChanges$`) so we react only AFTER the
   * new-language JSON is fully loaded (RULE 3). Bumps `_langTick` on each emission
   * so `echartsOptions` recomputes with updated translations.
   */
  private _subscribeToLangChanges(): void {
    const prefix = this.i18nLabelKeyPrefix();
    const bcScopes = prefix !== null ? deriveScopes([prefix]) : [];

    const streams = [
      this._transloco.selectTranslation(),
      ...bcScopes.map((scope) => this._transloco.selectTranslation(scope)),
    ];

    merge(...streams)
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        this._langTick.update((tick) => tick + 1);
      });
  }
}
