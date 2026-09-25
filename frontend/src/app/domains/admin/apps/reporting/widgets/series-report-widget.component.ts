/**
 * Series report widget (design D6/D9, tasks.md 4.6/4.7/4.10/4.11, spec: "Series
 * widget plots measures over a dimension").
 *
 * Plots, over the chosen dimension column (X), one series per chosen measure
 * column (Y), as a line or bar chart per `mapping.chartType`, in the order of
 * the returned rows (spec: "Row order MUST be the report's own default order").
 *
 * Renders through the existing `AuroraChart` facade (design D6) — reached via
 * the `@aurora/components/chart` path alias (declared in `tsconfig.json`
 * alongside every other `@aurora/components/*` sub-barrel entry), because the
 * root `@aurora/components` barrel deliberately excludes it to avoid pulling
 * echarts (~186 KB) into every eager consumer (HR-BARRELS-004 case 2:
 * importing a sub-barrel — a folder with its own `index.ts` — is not a
 * deep-path violation, alias-declared or not).
 *
 * Failure states (spec: "An invalid configuration renders no data", "Execution
 * failures are shown, never hidden"): a structural validation failure never
 * executes; a column-role failure (X not a dimension, Y not a measure, or
 * either no longer returned) shows AFTER a successful execution, no chart
 * rendered; a classified execution rejection maps to its own named state
 * (`classifyReportExecutionError`) — never by matching message text. The
 * catalog link reads `reportId` off the raw config (`extractReportId`),
 * independent of the config's overall validity.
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
import { RouterLink } from '@angular/router';
import type { RefreshableWidget } from '@aurora';
import { isTooLargeResult } from '@aurora';
import { AuroraChart } from '@aurora/components/chart';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import type { EChartsCoreOption } from 'echarts/core';
import { makeExecuteReportFn } from '../report-catalog/data-access';
import type { SeriesWidgetConfig } from './report-widget-config.types';
import { validateSeriesWidgetConfig } from './report-widget-config.validators';
import {
  classifyReportExecutionError,
  extractReportId,
  parseWidgetConfig,
  resolvePrimaryFilters,
} from './report-widget-runtime';

type SeriesWidgetState =
  | { kind: 'loading' }
  | { kind: 'out-of-date' }
  | { kind: 'not-found' }
  | { kind: 'forbidden' }
  | { kind: 'too-large' }
  | { kind: 'error' }
  | { kind: 'data'; options: EChartsCoreOption };

/**
 * Builds the ECharts option for a category axis with one series per Y measure
 * (pure — no DI, testable via the mocked `echarts/core.setOption` call).
 */
export function buildSeriesChartOptions(
  categories: string[],
  series: { name: string; data: (number | null)[] }[],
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
  imports: [AuroraChart, RouterLink, TranslocoDirective],
  providers: [provideTranslocoScope('reporting')],
  host: { class: 'block h-full' },
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      @switch (state().kind) {
        @case ('loading') {
          <div class="bg-muted h-full w-full animate-pulse rounded"></div>
        }
        @case ('out-of-date') {
          <div
            data-testid="out-of-date-state"
            aria-live="polite"
            role="alert"
            class="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 text-center text-sm"
          >
            <span>{{ t('reporting.widgetState.OutOfDate') }}</span>
            @if (reconfigure()) {
              <button
                data-testid="reconfigure-button"
                type="button"
                class="text-primary underline"
                (click)="onReconfigure()"
              >
                {{ t('reporting.widgetState.Reconfigure') }}
              </button>
            }
          </div>
        }
        @case ('not-found') {
          <div
            data-testid="not-found-state"
            aria-live="polite"
            role="alert"
            class="text-destructive flex items-center gap-2 text-sm"
          >
            <span aria-hidden="true">⚠</span>
            <span>{{ t('reporting.widgetState.ReportUnavailable') }}</span>
          </div>
        }
        @case ('forbidden') {
          <div
            data-testid="forbidden-state"
            aria-live="polite"
            role="alert"
            class="text-destructive flex items-center gap-2 text-sm"
          >
            <span aria-hidden="true">⚠</span>
            <span>{{ t('reporting.widgetState.NotAllowed') }}</span>
          </div>
        }
        @case ('too-large') {
          <div
            data-testid="too-large-state"
            aria-live="polite"
            role="alert"
            class="text-destructive flex items-center gap-2 text-sm"
          >
            <span aria-hidden="true">⚠</span>
            <span>{{ t('reporting.widgetState.ResultTooLarge') }}</span>
          </div>
        }
        @case ('error') {
          <div
            data-testid="error-state"
            aria-live="polite"
            role="alert"
            class="text-destructive flex items-center gap-2 text-sm"
          >
            <span aria-hidden="true">⚠</span>
            <span>{{ t('reporting.widgetState.Error') }}</span>
          </div>
        }
        @case ('data') {
          <aurora-chart
            data-testid="chart-data"
            class="block h-full"
            [options]="chartOptions()"
          />
        }
      }
      @if (reportId(); as id) {
        <a
          data-testid="report-link"
          class="text-muted-foreground mt-2 inline-block text-xs underline"
          [queryParams]="{ reportId: id }"
          routerLink="/reporting"
        >
          {{ t('reporting.widgetState.OpenReport') }}
        </a>
      }
    </ng-container>
  `,
})
export class SeriesReportWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Contract inputs (design D5) ─────────────────────────────────────────

  readonly config = input<unknown>(null);
  readonly reconfigure = input<(() => void) | undefined>(undefined);

  /** Read with NO validation (D9) — survives an otherwise out-of-date config. */
  protected readonly reportId = computed(() => extractReportId(this.config()));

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

  protected onReconfigure(): void {
    this.reconfigure()?.();
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  private _run(): void {
    const cfg = parseWidgetConfig<SeriesWidgetConfig>(this.config(), validateSeriesWidgetConfig);
    if (!cfg) {
      this._state.set({ kind: 'out-of-date' });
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
            this._state.set({ kind: 'too-large' });
            return;
          }
          // D7 phase 3 — X must still be a dimension, every Y a measure, and all
          // of them present in the result; the SAME validator the editor uses.
          if (!validateSeriesWidgetConfig(cfg, { resultColumns: result.columns }).valid) {
            this._state.set({ kind: 'out-of-date' });
            return;
          }
          const indexByKey = new Map(result.columns.map((c, i) => [c.key, i]));
          const labelByKey = new Map(result.columns.map((c) => [c.key, c.label ?? c.key]));
          const xIndex = indexByKey.get(cfg.mapping.x)!;

          const categories = result.rows.map((row) => String(row[xIndex]));
          const series = cfg.mapping.y.map((key) => {
            const yIndex = indexByKey.get(key);
            return {
              name: labelByKey.get(key) ?? key,
              // A missing/non-numeric measure cell is a GAP, never a fabricated 0 (ECharts
              // renders `null` as a break in the line/bar) — silently substituting 0 would
              // draw a real reading where the report returned none.
              data: result.rows.map((row) => {
                const raw = yIndex !== undefined ? row[yIndex] : undefined;
                if (typeof raw === 'number') {
                  return raw;
                }
                const num = Number(raw);
                return raw != null && Number.isFinite(num) ? num : null;
              }),
            };
          });

          this._state.set({
            kind: 'data',
            options: buildSeriesChartOptions(categories, series, cfg.mapping.chartType),
          });
        },
        error: (err: unknown) => {
          this._state.set({ kind: classifyReportExecutionError(err) });
        },
      });
  }
}
