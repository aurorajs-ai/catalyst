/**
 * Value report widget (design D6/D9, tasks.md 4.4/4.5/4.10/4.11, spec: "Value
 * widget shows one row and an optional previous-period delta").
 *
 * Shows the chosen columns of ONE row of the executed report, picked by
 * `mapping.rowIndex` (default 0). When `mapping.compare` is enabled and at
 * least one period is configured, runs a SECOND execution with every period
 * shifted one step further back (D8) and shows each measure column's change
 * as a percentage — never shown for a zero previous value (no Infinity).
 *
 * Bespoke component (D6: report widgets are not archetypes — their data source
 * depends on per-instance configuration, which the archetype factories cannot
 * express). Implements `RefreshableWidget` so the tile chrome's refresh button
 * re-resolves the periods and re-executes (spec: "never stored resolved").
 *
 * Failure states (spec: "An invalid configuration renders no data", "Execution
 * failures are shown, never hidden"): a structural validation failure never
 * executes; a column validation failure (mapped column no longer present)
 * shows AFTER a successful execution; a classified execution rejection maps to
 * its own named state (`classifyReportExecutionError`, `report-widget-runtime.ts`)
 * — never by matching message text. The catalog link (spec: "A report widget
 * links to the report in the catalog") reads `reportId` straight off the
 * config (`extractReportId`), independent of the config's overall validity, so
 * it still works while the widget shows "configuration out of date".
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
import type { RefreshableWidget, ReportColumnMeta } from '@aurora';
import { isTooLargeResult } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { makeExecuteReportFn } from '../report-catalog/data-access';
import type { ValueWidgetConfig } from './report-widget-config.types';
import { validateValueWidgetConfig } from './report-widget-config.validators';
import {
  classifyReportExecutionError,
  extractReportId,
  parseWidgetConfig,
  resolveComparisonFilters,
  resolvePrimaryFilters,
} from './report-widget-runtime';

interface ValueCell {
  key: string;
  label: string;
  value: unknown;
  /** Percentage change vs the comparison execution; `null` when not applicable. */
  delta: number | null;
}

type ValueWidgetState =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'out-of-date' }
  | { kind: 'not-found' }
  | { kind: 'forbidden' }
  | { kind: 'too-large' }
  | { kind: 'error' }
  /**
   * `comparisonUnavailable` is true when the comparison was CONFIGURED (`compare` on, a period
   * set) but its execution failed or returned the too-large sentinel — the primary value stays
   * (a comparison failure never invalidates the row itself), but the widget renders a small,
   * visible indicator instead of silently showing the value with no delta, indistinguishable
   * from "no comparison was configured".
   */
  | { kind: 'data'; cells: ValueCell[]; comparisonUnavailable: boolean };

/**
 * Builds the display cells for the configured row, computing a delta for every
 * MEASURE column when a comparison row is available. The comparison row's
 * value is looked up by column KEY in `compareColumns` — never by the primary
 * row's index — so a comparison result with a different column order still
 * yields the correct previous value. Pure — no DI.
 */
function buildCells(
  cfg: ValueWidgetConfig,
  columns: ReportColumnMeta[],
  row: unknown[],
  compareRow: unknown[] | null,
  compareColumns: ReportColumnMeta[] | null,
): ValueCell[] {
  const indexByKey = new Map(columns.map((c, i) => [c.key, i]));
  const metaByKey = new Map(columns.map((c) => [c.key, c]));
  const compareIndexByKey = new Map((compareColumns ?? []).map((c, i) => [c.key, i]));

  return cfg.mapping.columns.map((key) => {
    const idx = indexByKey.get(key);
    const value = idx !== undefined ? row[idx] : undefined;
    const meta = metaByKey.get(key);

    let delta: number | null = null;
    if (meta?.role === 'measure' && compareRow) {
      const compareIdx = compareIndexByKey.get(key);
      if (compareIdx !== undefined) {
        const current = typeof value === 'number' ? value : Number(value);
        const previous = Number(compareRow[compareIdx]);
        if (Number.isFinite(current) && Number.isFinite(previous) && previous !== 0) {
          delta = ((current - previous) / previous) * 100;
        }
      }
    }

    return { key, label: meta?.label ?? key, value, delta };
  });
}

/**
 * Finds the comparison result's row that represents the SAME entity as the
 * primary `row`, matched by every DIMENSION column of the primary result
 * (looked up by key in the comparison result's own columns — never by
 * position, since the previous period can return rows in a different order
 * or omit an entity entirely). When the primary result has no dimension
 * columns (an ungrouped report), there is nothing to match on: fall back to
 * `rowIndex`, the same row picked from the primary result. Returns `null`
 * when no matching row exists (comparison unavailable). Pure — no DI.
 */
function findComparisonRow(
  primaryColumns: ReportColumnMeta[],
  primaryRow: unknown[],
  comparisonResult: { columns: ReportColumnMeta[]; rows: unknown[][] },
  rowIndex: number,
): unknown[] | null {
  const dimensionKeys = primaryColumns.filter((c) => c.role === 'dimension').map((c) => c.key);
  if (dimensionKeys.length === 0) {
    return comparisonResult.rows[rowIndex] ?? null;
  }

  const primaryIndexByKey = new Map(primaryColumns.map((c, i) => [c.key, i]));
  const comparisonIndexByKey = new Map(comparisonResult.columns.map((c, i) => [c.key, i]));
  const dimensionMatchers = dimensionKeys.map((key) => ({
    primaryIdx: primaryIndexByKey.get(key),
    comparisonIdx: comparisonIndexByKey.get(key),
  }));

  const match = comparisonResult.rows.find((candidateRow) =>
    dimensionMatchers.every(
      ({ primaryIdx, comparisonIdx }) =>
        primaryIdx !== undefined &&
        comparisonIdx !== undefined &&
        candidateRow[comparisonIdx] === primaryRow[primaryIdx],
    ),
  );
  return match ?? null;
}

@Component({
  selector: 'au-value-report-widget',
  imports: [RouterLink, TranslocoDirective],
  providers: [provideTranslocoScope('reporting')],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      @switch (state().kind) {
        @case ('loading') {
          <div class="animate-pulse space-y-2">
            <div class="bg-muted h-8 w-24 rounded"></div>
          </div>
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
        @case ('empty') {
          <div
            data-testid="empty-state"
            class="text-muted-foreground flex h-full items-center text-2xl"
          >
            —
          </div>
        }
        @case ('data') {
          <div class="flex flex-col gap-3">
            @for (cell of dataCells(); track cell.key) {
              <div
                data-testid="value-cell"
                [attr.data-column-key]="cell.key"
              >
                <div class="text-muted-foreground text-xs">{{ cell.label }}</div>
                <div class="text-2xl font-bold tabular-nums">{{ cell.value }}</div>
                @if (cell.delta !== null) {
                  <div
                    data-testid="delta"
                    class="text-sm"
                    [attr.data-delta]="cell.delta"
                    [class.text-emerald-600]="cell.delta >= 0"
                    [class.text-destructive]="cell.delta < 0"
                  >
                    {{ formattedDelta(cell.delta) }}
                  </div>
                }
              </div>
            }
            @if (comparisonUnavailable()) {
              <div
                data-testid="comparison-unavailable"
                class="text-muted-foreground text-xs"
              >
                {{ t('reporting.widgetState.ComparisonUnavailable') }}
              </div>
            }
          </div>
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
export class ValueReportWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Contract inputs (design D5) ─────────────────────────────────────────

  readonly config = input<unknown>(null);
  /** Passed by `inputsFor` when the mounted widget declares a `config` contract (D5). */
  readonly reconfigure = input<(() => void) | undefined>(undefined);

  /** Read with NO validation (D9) — survives an otherwise out-of-date config. */
  protected readonly reportId = computed(() => extractReportId(this.config()));

  // ─── Private ──────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _state = signal<ValueWidgetState>({ kind: 'loading' });

  protected readonly state = this._state.asReadonly();
  protected readonly dataCells = computed(() => {
    const s = this._state();
    return s.kind === 'data' ? s.cells : [];
  });
  protected readonly comparisonUnavailable = computed(() => {
    const s = this._state();
    return s.kind === 'data' && s.comparisonUnavailable;
  });

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._run();
  }

  // ─── RefreshableWidget ────────────────────────────────────────────────────

  refresh(): void {
    this._run();
  }

  // ─── Template helpers ─────────────────────────────────────────────────────

  protected formattedDelta(delta: number): string {
    const sign = delta >= 0 ? '+' : '';
    return `${sign}${delta.toFixed(1)}%`;
  }

  protected onReconfigure(): void {
    this.reconfigure()?.();
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  private _run(): void {
    const cfg = parseWidgetConfig<ValueWidgetConfig>(this.config(), validateValueWidgetConfig);
    if (!cfg) {
      this._state.set({ kind: 'out-of-date' });
      return;
    }

    this._state.set({ kind: 'loading' });

    const now = new Date();
    const executeFn = runInInjectionContext(this._injector, () =>
      makeExecuteReportFn({ id: cfg.reportId }),
    );
    const hasPeriod = Object.keys(cfg.filters).length > 0;
    const compare = cfg.mapping.compare && hasPeriod;
    const filters = resolvePrimaryFilters(cfg.filters, now);

    executeFn({ filters })
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (result) => {
          if (isTooLargeResult(result)) {
            this._state.set({ kind: 'too-large' });
            return;
          }
          // D7 phase 3 — every mapped column must still be present in the result;
          // reuses the SAME validator the editor/structural check use, scoped to
          // the columns context only.
          if (!validateValueWidgetConfig(cfg, { resultColumns: result.columns }).valid) {
            this._state.set({ kind: 'out-of-date' });
            return;
          }
          const row = result.rows[cfg.mapping.rowIndex];
          if (!row) {
            this._state.set({ kind: 'empty' });
            return;
          }
          if (!compare) {
            this._state.set({
              kind: 'data',
              cells: buildCells(cfg, result.columns, row, null, null),
              comparisonUnavailable: false,
            });
            return;
          }

          const comparisonFilters = resolveComparisonFilters(cfg.filters, now);
          executeFn({ filters: comparisonFilters })
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
              next: (comparisonResult) => {
                // A too-large comparison result carries no rows — it is a FAILURE of the
                // comparison, not "no previous data": the primary value still renders, but
                // with the visible comparisonUnavailable indicator (never a silent no-delta).
                if (isTooLargeResult(comparisonResult)) {
                  this._state.set({
                    kind: 'data',
                    cells: buildCells(cfg, result.columns, row, null, null),
                    comparisonUnavailable: true,
                  });
                  return;
                }
                const compareRow = findComparisonRow(
                  result.columns,
                  row,
                  comparisonResult,
                  cfg.mapping.rowIndex,
                );
                this._state.set({
                  kind: 'data',
                  cells: buildCells(
                    cfg,
                    result.columns,
                    row,
                    compareRow,
                    compareRow ? comparisonResult.columns : null,
                  ),
                  comparisonUnavailable: compareRow === null,
                });
              },
              // The comparison run failing does not invalidate the primary value — show it
              // WITH a visible "comparison unavailable" indicator rather than silently
              // rendering as if no comparison had been configured at all.
              error: () => {
                this._state.set({
                  kind: 'data',
                  cells: buildCells(cfg, result.columns, row, null, null),
                  comparisonUnavailable: true,
                });
              },
            });
        },
        error: (err: unknown) => {
          this._state.set({ kind: classifyReportExecutionError(err) });
        },
      });
  }
}
