/**
 * Series report widget (design D6/D9, tasks.md 4.6/4.7, spec: "Series widget
 * plots measures over a dimension").
 *
 * Plots, over the chosen dimension column (X), one series per chosen measure
 * column (Y), as a line or bar chart per `mapping.chartType`, in the order of
 * the returned rows (spec: "Row order MUST be the report's own default order").
 *
 * Renders through the existing `AuroraChart` facade (design D6) — reached by a
 * relative import into its sub-barrel (`@aurora/components/chart/index.ts`),
 * the same path `chart-widget.component.ts` uses, because the root
 * `@aurora/components` barrel deliberately excludes it to avoid pulling echarts
 * (~186 KB) into every eager consumer (HR-BARRELS-004 case 2: importing a
 * sub-barrel — a folder with its own `index.ts` — is not a deep-path
 * violation, alias-declared or not).
 *
 * Failure-state UI is OUT OF SCOPE for this run (tasks 4.10/4.11): an invalid
 * config or a rejected/malformed execution both fall into the generic
 * `'error'` state, the seam 4.11 extends with the classified states.
 */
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
import type { RefreshableWidget } from '@aurora';
import { isTooLargeResult } from '@aurora';
import type { EChartsCoreOption } from 'echarts/core';
import { AuroraChart } from '../../../../../../@aurora/components/chart';
import { makeExecuteReportFn } from '../report-catalog/data-access';
import type { SeriesWidgetConfig } from './report-widget-config.types';
import { validateSeriesWidgetConfig } from './report-widget-config.validators';
import { parseWidgetConfig, resolvePrimaryFilters } from './report-widget-runtime';

type SeriesWidgetState =
  { kind: 'loading' } | { kind: 'error' } | { kind: 'data'; options: EChartsCoreOption };

/**
 * Builds the ECharts option for a category axis with one series per Y measure
 * (pure — no DI, testable via the mocked `echarts/core.setOption` call).
 */
export function buildSeriesChartOptions(
  categories: string[],
  series: { name: string; data: number[] }[],
  chartType: 'line' | 'bar',
): EChartsCoreOption {
  return {
    tooltip: { trigger: 'axis' },
    legend: {},
    grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: categories },
    yAxis: { type: 'value' },
    series: series.map((s) => ({ name: s.name, type: chartType, data: s.data })),
  } as EChartsCoreOption;
}

@Component({
  selector: 'au-series-report-widget',
  imports: [AuroraChart],
  host: { class: 'block h-full' },
  template: `
    @switch (state().kind) {
      @case ('loading') {
        <div class="bg-muted h-full w-full animate-pulse rounded"></div>
      }
      @case ('error') {
        <div
          data-testid="error-state"
          aria-live="polite"
          role="alert"
          class="text-destructive flex items-center gap-2 text-sm"
        >
          <span aria-hidden="true">⚠</span>
          <span>Failed to load widget data.</span>
        </div>
      }
      @case ('data') {
        <aurora-chart
          class="block h-full"
          [options]="chartOptions()"
        />
      }
    }
  `,
})
export class SeriesReportWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Contract inputs (design D5) ─────────────────────────────────────────

  readonly config = input<unknown>(null);
  readonly reconfigure = input<(() => void) | undefined>(undefined);

  // ─── Private ──────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _state = signal<SeriesWidgetState>({ kind: 'loading' });

  protected readonly state = this._state.asReadonly();
  protected readonly chartOptions = computed<EChartsCoreOption | null>(() => {
    const s = this._state();
    return s.kind === 'data' ? s.options : null;
  });

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._run();
  }

  // ─── RefreshableWidget ────────────────────────────────────────────────────

  refresh(): void {
    this._run();
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  private _run(): void {
    const cfg = parseWidgetConfig<SeriesWidgetConfig>(this.config(), validateSeriesWidgetConfig);
    if (!cfg) {
      this._state.set({ kind: 'error' });
      return;
    }

    this._state.set({ kind: 'loading' });

    const executeFn = runInInjectionContext(this._injector, () =>
      makeExecuteReportFn({ id: cfg.reportId }),
    );
    const filters = resolvePrimaryFilters(cfg.filters, new Date());

    executeFn({ filters })
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (result) => {
          if (isTooLargeResult(result)) {
            this._state.set({ kind: 'error' });
            return;
          }
          const indexByKey = new Map(result.columns.map((c, i) => [c.key, i]));
          const labelByKey = new Map(result.columns.map((c) => [c.key, c.label ?? c.key]));
          const xIndex = indexByKey.get(cfg.mapping.x);
          if (xIndex === undefined) {
            this._state.set({ kind: 'error' });
            return;
          }

          const categories = result.rows.map((row) => String(row[xIndex]));
          const series = cfg.mapping.y.map((key) => {
            const yIndex = indexByKey.get(key);
            return {
              name: labelByKey.get(key) ?? key,
              data: result.rows.map((row) => {
                const raw = yIndex !== undefined ? row[yIndex] : undefined;
                const num = typeof raw === 'number' ? raw : Number(raw);
                return Number.isFinite(num) ? num : 0;
              }),
            };
          });

          this._state.set({
            kind: 'data',
            options: buildSeriesChartOptions(categories, series, cfg.mapping.chartType),
          });
        },
        error: () => {
          this._state.set({ kind: 'error' });
        },
      });
  }
}
