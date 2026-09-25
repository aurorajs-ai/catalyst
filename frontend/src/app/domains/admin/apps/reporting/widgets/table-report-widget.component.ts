/**
 * Table report widget (design D6/D9, tasks.md 4.8/4.9, spec: "Table widget shows
 * the top N rows of chosen columns").
 *
 * Shows the chosen subset of the report's columns for at most the first N
 * returned rows, reusing `buildReportColumns` (`@aurora`, the same mapper the
 * report viewer uses) and the `DataTable` presentational component — no in-tile
 * sort, filter, or pagination control, so only `<au-data-table>` is mounted:
 * the toolbar pieces (`au-column-toggle`, `au-table-export`, `au-table-pagination`)
 * the report viewer composes around it are simply never rendered here, and
 * every column is built with `sortable: false` so its header renders as plain
 * text instead of a clickable `SortButton` (`applySortHeaders` in
 * `column-helpers.ts` only adds one when `col.sortable` is true).
 *
 * `useStaticDataTable` needs no injection context (its atoms are plain signal
 * state, unlike `usePaginatedDataTable`'s `useTableData` which injects
 * `Injector`) — only `makeExecuteReportFn` does (it injects `Apollo`).
 *
 * Failure-state UI is OUT OF SCOPE for this run (tasks 4.10/4.11): an invalid
 * config or a rejected execution both fall into the generic `'error'` state,
 * the seam 4.11 extends with the classified states.
 */
import {
  Component,
  DestroyRef,
  inject,
  Injector,
  input,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { DataTableColumnDef, DataTableResult, RefreshableWidget } from '@aurora';
import {
  buildReportColumns,
  DataTable,
  isTooLargeResult,
  resolveLabel,
  useStaticDataTable,
} from '@aurora';
import { makeExecuteReportFn } from '../report-catalog/data-access';
import type { TableWidgetConfig } from './report-widget-config.types';
import { validateTableWidgetConfig } from './report-widget-config.validators';
import { parseWidgetConfig, resolvePrimaryFilters } from './report-widget-runtime';

type TableWidgetState = 'loading' | 'error' | 'data';

@Component({
  selector: 'au-table-report-widget',
  imports: [DataTable],
  host: { class: 'block h-full' },
  template: `
    @switch (state()) {
      @case ('loading') {
        <div class="animate-pulse space-y-1">
          @for (_ of skeletonRows; track $index) {
            <div class="bg-muted h-6 w-full rounded"></div>
          }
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
      @case ('data') {
        @if (tableBinding(); as binding) {
          <au-data-table
            [table]="binding.table"
            maxHeight="100%"
          />
        }
      }
    }
  `,
})
export class TableReportWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Contract inputs (design D5) ─────────────────────────────────────────

  readonly config = input<unknown>(null);
  readonly reconfigure = input<(() => void) | undefined>(undefined);

  // ─── Private ──────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _state = signal<TableWidgetState>('loading');

  protected readonly state = this._state.asReadonly();
  protected readonly tableBinding = signal<DataTableResult<unknown[]> | null>(null);
  protected readonly skeletonRows = Array.from({ length: 5 });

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
    const cfg = parseWidgetConfig<TableWidgetConfig>(this.config(), validateTableWidgetConfig);
    if (!cfg) {
      this._state.set('error');
      return;
    }

    this._state.set('loading');

    const executeFn = runInInjectionContext(this._injector, () =>
      makeExecuteReportFn({ id: cfg.reportId }),
    );
    const filters = resolvePrimaryFilters(cfg.filters, new Date());

    executeFn({ filters })
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (result) => {
          if (isTooLargeResult(result)) {
            this._state.set('error');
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

          // `sortable: false` alone would leave the header BLANK: with no `sortable`
          // header, `applySortHeaders` skips wrapping it in a `SortButton`, but
          // `buildReportColumns` never sets a plain `header` either (only `label`,
          // consumed BY `applySortHeaders`) — so a sortable-false column needs its
          // own plain-text header here, or TanStack falls back to the column id.
          const columns: DataTableColumnDef<unknown[]>[] = buildReportColumns(selectedColumns).map(
            (col) =>
              Object.assign({}, col, {
                sortable: false,
                header: () => resolveLabel(col.label ?? col.id ?? ''),
              }),
          );

          this.tableBinding.set(
            useStaticDataTable<unknown[]>({
              columns,
              rows: () => rows,
              pageSize: Math.max(cfg.mapping.limit, 1),
            }),
          );
          this._state.set('data');
        },
        error: () => {
          this._state.set('error');
        },
      });
  }
}
