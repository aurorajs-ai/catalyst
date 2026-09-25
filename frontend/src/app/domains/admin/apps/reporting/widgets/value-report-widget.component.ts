/**
 * Value report widget (design D6/D9, tasks.md 4.4/4.5, spec: "Value widget shows
 * one row and an optional previous-period delta").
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
 * Failure-state UI (out-of-date config, classified execution errors) is OUT OF
 * SCOPE for this run (tasks 4.10/4.11): an invalid config or a rejected
 * execution both fall into the generic `'error'` state below, which 4.11
 * replaces with the classified states without needing to touch `_run()`'s
 * shape (the `ValueWidgetState` union is the seam — 4.11 adds variants to it).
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
import type { RefreshableWidget, ReportColumnMeta } from '@aurora';
import { isTooLargeResult } from '@aurora';
import { makeExecuteReportFn } from '../report-catalog/data-access';
import type { ValueWidgetConfig } from './report-widget-config.types';
import { validateValueWidgetConfig } from './report-widget-config.validators';
import {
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
  | { kind: 'error' }
  | { kind: 'data'; cells: ValueCell[] };

/**
 * Builds the display cells for the configured row, computing a delta for every
 * MEASURE column when a comparison row is available. Pure — no DI.
 */
function buildCells(
  cfg: ValueWidgetConfig,
  columns: ReportColumnMeta[],
  row: unknown[],
  compareRow: unknown[] | null,
): ValueCell[] {
  const indexByKey = new Map(columns.map((c, i) => [c.key, i]));
  const metaByKey = new Map(columns.map((c) => [c.key, c]));

  return cfg.mapping.columns.map((key) => {
    const idx = indexByKey.get(key);
    const value = idx !== undefined ? row[idx] : undefined;
    const meta = metaByKey.get(key);

    let delta: number | null = null;
    if (meta?.role === 'measure' && compareRow && idx !== undefined) {
      const current = typeof value === 'number' ? value : Number(value);
      const previous = Number(compareRow[idx]);
      if (Number.isFinite(current) && Number.isFinite(previous) && previous !== 0) {
        delta = ((current - previous) / previous) * 100;
      }
    }

    return { key, label: meta?.label ?? key, value, delta };
  });
}

@Component({
  selector: 'au-value-report-widget',
  template: `
    @switch (state().kind) {
      @case ('loading') {
        <div class="animate-pulse space-y-2">
          <div class="bg-muted h-8 w-24 rounded"></div>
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
          <span>Failed to load widget data.</span>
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
        </div>
      }
    }
  `,
})
export class ValueReportWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Contract inputs (design D5) ─────────────────────────────────────────

  readonly config = input<unknown>(null);
  /** Passed by `inputsFor` when the mounted widget declares a `config` contract (D5). */
  readonly reconfigure = input<(() => void) | undefined>(undefined);

  // ─── Private ──────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _state = signal<ValueWidgetState>({ kind: 'loading' });

  protected readonly state = this._state.asReadonly();
  protected readonly dataCells = computed(() => {
    const s = this._state();
    return s.kind === 'data' ? s.cells : [];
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

  // ─── Private ──────────────────────────────────────────────────────────────

  private _run(): void {
    const cfg = parseWidgetConfig<ValueWidgetConfig>(this.config(), validateValueWidgetConfig);
    if (!cfg) {
      this._state.set({ kind: 'error' });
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
            this._state.set({ kind: 'error' });
            return;
          }
          const row = result.rows[cfg.mapping.rowIndex];
          if (!row) {
            this._state.set({ kind: 'empty' });
            return;
          }
          if (!compare) {
            this._state.set({ kind: 'data', cells: buildCells(cfg, result.columns, row, null) });
            return;
          }

          const comparisonFilters = resolveComparisonFilters(cfg.filters, now);
          executeFn({ filters: comparisonFilters })
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
              next: (comparisonResult) => {
                const compareRow =
                  !isTooLargeResult(comparisonResult) && comparisonResult.rows[cfg.mapping.rowIndex]
                    ? comparisonResult.rows[cfg.mapping.rowIndex]
                    : null;
                this._state.set({
                  kind: 'data',
                  cells: buildCells(cfg, result.columns, row, compareRow),
                });
              },
              // The comparison run failing does not invalidate the primary value —
              // show it without a delta rather than the generic error state.
              error: () => {
                this._state.set({
                  kind: 'data',
                  cells: buildCells(cfg, result.columns, row, null),
                });
              },
            });
        },
        error: () => {
          this._state.set({ kind: 'error' });
        },
      });
  }
}
