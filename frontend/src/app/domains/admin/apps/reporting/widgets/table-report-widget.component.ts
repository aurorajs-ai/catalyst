/**
 * Table report widget (design D6/D9, tasks.md 4.8/4.9/4.10/4.11, spec: "Table
 * widget shows the top N rows of chosen columns").
 *
 * Shows the chosen subset of the report's columns for at most the first N
 * returned rows, reusing `buildReportColumns` (`@aurora`, the same mapper the
 * report viewer uses) and the `DataTable` presentational component — no in-tile
 * sort, filter, or pagination control, so only `<au-data-table>` is mounted:
 * the toolbar pieces (`au-column-toggle`, `au-table-export`, `au-table-pagination`)
 * the report viewer composes around it are simply never rendered here, and
 * every column is built with `sortable: false` so `applySortHeaders` in
 * `column-helpers.ts` renders its header as plain text instead of a clickable
 * `SortButton`.
 *
 * `useStaticDataTable` needs no injection context (its atoms are plain signal
 * state, unlike `usePaginatedDataTable`'s `useTableData` which injects
 * `Injector`) — only `makeExecuteReportFn` does (it injects `Apollo`).
 *
 * Failure states (spec: "An invalid configuration renders no data", "Execution
 * failures are shown, never hidden"): a structural validation failure never
 * executes; a column validation failure (a chosen column no longer returned)
 * shows AFTER a successful execution, no table rendered; a classified execution
 * rejection maps to its own named state (`classifyReportExecutionError`) —
 * never by matching message text. The catalog link reads `reportId` off the
 * raw config (`extractReportId`), independent of the config's overall validity.
 */
import {
  Component,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  inject,
  Injector,
  input,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import type { DataTableColumnDef, DataTableResult, RefreshableWidget } from '@aurora';
import { buildReportColumns, DataTable, isTooLargeResult, useStaticDataTable } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import type { Subscription } from 'rxjs';
import { makeExecuteReportFn } from '../report-catalog/data-access';
import type { TableWidgetConfig } from './report-widget-config.types';
import { validateTableWidgetConfig } from './report-widget-config.validators';
import {
  classifyReportExecutionError,
  extractReportId,
  parseWidgetConfig,
  resolvePrimaryFilters,
} from './report-widget-runtime';

type TableWidgetState =
  'loading' | 'out-of-date' | 'not-found' | 'forbidden' | 'too-large' | 'error' | 'data';

@Component({
  selector: 'au-table-report-widget',
  imports: [DataTable, RouterLink, TranslocoDirective],
  providers: [provideTranslocoScope('reporting')],
  host: { class: 'block h-full' },
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      @switch (state()) {
        @case ('loading') {
          <div class="animate-pulse space-y-1">
            @for (_ of skeletonRows; track $index) {
              <div class="bg-muted h-6 w-full rounded"></div>
            }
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
        @case ('data') {
          @if (tableBinding(); as binding) {
            <au-data-table
              data-testid="au-data-table"
              [table]="binding.table"
              maxHeight="100%"
            />
          }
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
export class TableReportWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Contract inputs (design D5) ─────────────────────────────────────────

  readonly config = input<unknown>(null);
  readonly reconfigure = input<(() => void) | undefined>(undefined);

  /** Read with NO validation (D9) — survives an otherwise out-of-date config. */
  protected readonly reportId = computed(() => extractReportId(this.config()));

  // ─── Private ──────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _environmentInjector = inject(EnvironmentInjector);

  /**
   * Injector of the CURRENT table. `injectTable` registers an effect and a cleanup on the injector
   * it runs in; one per table lets a refresh release the previous table instead of keeping it
   * alive until the widget is destroyed.
   */
  private _tableInjector: EnvironmentInjector | null = null;
  private _runSubscription: Subscription | null = null;
  private readonly _state = signal<TableWidgetState>('loading');

  protected readonly state = this._state.asReadonly();
  protected readonly tableBinding = signal<DataTableResult<unknown[]> | null>(null);
  protected readonly skeletonRows = Array.from({ length: 5 });

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  constructor() {
    this._destroyRef.onDestroy(() => this._tableInjector?.destroy());
  }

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
    // A newer run supersedes the previous one: its late response must not replace the newer table.
    this._runSubscription?.unsubscribe();
    const cfg = parseWidgetConfig<TableWidgetConfig>(this.config(), validateTableWidgetConfig);
    if (!cfg) {
      this._state.set('out-of-date');
      return;
    }

    this._state.set('loading');

    const executeFn = runInInjectionContext(this._injector, () =>
      makeExecuteReportFn({ id: cfg.reportId }),
    );
    const filters = resolvePrimaryFilters(cfg.filters, new Date());

    this._runSubscription = executeFn({ filters })
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (result) => {
          if (isTooLargeResult(result)) {
            this._state.set('too-large');
            return;
          }

          // D7 phase 3 — every mapped column must still be present in the result;
          // the SAME validator the editor uses.
          if (!validateTableWidgetConfig(cfg, { resultColumns: result.columns }).valid) {
            this._state.set('out-of-date');
            return;
          }

          // Preserve the REPORT's own column order (buildReportColumns re-orders
          // dimensions before measures on top of that); reshape every row to match,
          // since buildReportColumns' accessorFn indexes into the array it was
          // given, not into the original, unfiltered row.
          const selectedColumns = result.columns.filter((c) => cfg.mapping.columns.includes(c.key));
          const originalIndexByKey = new Map(result.columns.map((c, i) => [c.key, i]));
          const rows = result.rows
            .slice(0, cfg.mapping.limit)
            .map((row) => selectedColumns.map((col) => row[originalIndexByKey.get(col.key)!]));

          const columns: DataTableColumnDef<unknown[]>[] = buildReportColumns(selectedColumns).map(
            (col) => Object.assign({}, col, { sortable: false }),
          );

          // The subscription callback runs outside the injection context `injectTable` needs.
          this._tableInjector?.destroy();
          this._tableInjector = createEnvironmentInjector([], this._environmentInjector);
          this.tableBinding.set(
            runInInjectionContext(this._tableInjector, () =>
              useStaticDataTable<unknown[]>({
                columns,
                rows: () => rows,
                pageSize: Math.max(cfg.mapping.limit, 1),
              }),
            ),
          );
          this._state.set('data');
        },
        error: (err: unknown) => {
          this._state.set(classifyReportExecutionError(err));
        },
      });
  }
}
