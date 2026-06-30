import {
  Component,
  effect,
  inject,
  Injector,
  input,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideAlertTriangle,
  lucideFilter,
  lucideLock,
  lucideRefreshCw,
  lucideTableProperties,
  lucideXCircle,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { from, map } from 'rxjs';
import { ColumnToggle } from '../../../../../../@aurora/components/data-table/components/column-toggle.component';
import { DataTable } from '../../../../../../@aurora/components/data-table/components/data-table.component';
import { TableExport } from '../../../../../../@aurora/components/data-table/components/table-export.component';
import { TablePagination } from '../../../../../../@aurora/components/data-table/components/table-pagination.component';
import type {
  DataTableColumnDef,
  DataTableData,
  LabeledColumn,
} from '../../../../../../@aurora/components/data-table/types';
import type { DataTableResult } from '../../../../../../@aurora/composables/presets/use-data-table';
import { usePaginatedDataTable } from '../../../../../../@aurora/composables/presets/use-paginated-data-table';
import { useStaticDataTable } from '../../../../../../@aurora/composables/presets/use-static-data-table';
import { buildReportColumns } from '../../../../../../@aurora/report-viewer/build-report-columns';
import { ReportFetchAdapter } from '../../../../../../@aurora/report-viewer/report-fetch-adapter';
import { ReportFilterFormComponent } from '../../../../../../@aurora/report-viewer/report-filter-form.component';
import type {
  AppliedFilters,
  ExecuteReportResultFE,
  ReportDefinition,
  ViewerState,
} from '../../../../../../@aurora/report-viewer/report-viewer.types';
import { isTooLargeResult } from '../../../../../../@aurora/report-viewer/report-viewer.types';

/**
 * Generic report viewer component (T13).
 *
 * Six mutually exclusive states driven by fetch result:
 *   no-selection | loading | populated | too-large | error | forbidden
 *
 * Mode dispatch:
 *   - client mode  → `useStaticDataTable`  (all rows in memory, TanStack handles page/sort)
 *   - server mode  → `usePaginatedDataTable` (adapter re-fetches on page / sort change)
 *
 * `usePaginatedDataTable` (via `useTableData`) calls `inject(Injector)` at construction
 * time and therefore MUST be invoked from an injection context. Since `rebuildPaginatedTable`
 * is called after `await adapter.fetch()` (outside Angular's synchronous effect context),
 * we capture the component `Injector` at construction time and use `runInInjectionContext`
 * to re-enter the context for the composable call.
 *
 * Phase 3 seam: call `setExecuteFn(fn)` to wire a real Apollo execute function.
 * Until then the adapter returns null → viewer stays in no-selection state.
 *
 * DEFER to Phase 3:
 *   - Live Apollo wiring (setExecuteFn called from catalog with real GraphQL mutation)
 *   - Export success toast
 *   - Catalog forbidden/empty-catalog state (depends on Phase-3 catalog query)
 */
@Component({
  selector: 'app-report-viewer',
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmSkeletonImports,
    DataTable,
    ColumnToggle,
    TableExport,
    TablePagination,
    ReportFilterFormComponent,
  ],
  providers: [
    provideTranslocoScope('reporting'),
    provideIcons({
      lucideAlertTriangle,
      lucideXCircle,
      lucideLock,
      lucideFilter,
      lucideRefreshCw,
      lucideTableProperties,
    }),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      @switch (viewerKind()) {
        <!-- ── No selection ───────────────────────────────────────────── -->
        @case ('no-selection') {
          <div
            role="status"
            class="flex h-full flex-col items-center justify-center gap-4 text-center"
          >
            <ng-icon
              name="lucideTableProperties"
              aria-hidden="true"
              class="text-muted-foreground size-12"
            />
            <p class="text-muted-foreground text-sm">{{ t('reporting.SelectAReport') }}</p>
          </div>
        }

        <!-- ── Loading ───────────────────────────────────────────────── -->
        @case ('loading') {
          <div
            role="status"
            class="flex flex-col gap-2 p-4"
            [attr.aria-label]="t('reporting.Loading')"
          >
            <hlm-skeleton class="h-8 w-full rounded" />
            @for (i of skeletonRows; track i) {
              <hlm-skeleton class="h-10 w-full rounded" />
            }
          </div>
        }

        <!-- ── Forbidden ─────────────────────────────────────────────── -->
        @case ('forbidden') {
          <div
            role="alert"
            class="flex h-full flex-col items-center justify-center gap-4 text-center"
          >
            <ng-icon
              name="lucideLock"
              aria-hidden="true"
              class="text-destructive size-12"
            />
            <p class="text-muted-foreground text-sm">{{ t('reporting.Forbidden') }}</p>
          </div>
        }

        <!-- ── Too large ─────────────────────────────────────────────── -->
        @case ('too-large') {
          <div
            role="alert"
            class="flex h-full flex-col items-center justify-center gap-4 text-center"
          >
            <ng-icon
              name="lucideAlertTriangle"
              aria-hidden="true"
              class="size-12"
              style="color: #f59e0b"
            />
            <p class="text-lg font-semibold">{{ t('reporting.TooLargeTitle') }}</p>
            <p class="text-muted-foreground text-sm">{{ t('reporting.TooLargeDescription') }}</p>
            <div class="flex gap-2">
              <button
                hlmBtn
                variant="outline"
                size="sm"
              >
                <ng-icon
                  name="lucideFilter"
                  class="mr-1"
                />
                {{ t('reporting.AddFilter') }}
              </button>
              <button
                hlmBtn
                variant="outline"
                size="sm"
              >
                {{ t('reporting.GroupMore') }}
              </button>
            </div>
          </div>
        }

        <!-- ── Error ─────────────────────────────────────────────────── -->
        @case ('error') {
          <div
            role="alert"
            class="flex h-full flex-col items-center justify-center gap-4 text-center"
          >
            <ng-icon
              name="lucideXCircle"
              aria-hidden="true"
              class="text-destructive size-12"
            />
            <p class="text-lg font-semibold">{{ t('reporting.ErrorTitle') }}</p>
            @if (errorCode()) {
              <p class="text-muted-foreground font-mono text-xs">{{ errorCode() }}</p>
            }
            <button
              hlmBtn
              variant="outline"
              size="sm"
              (click)="retry()"
            >
              <ng-icon
                name="lucideRefreshCw"
                class="mr-1"
              />
              {{ t('reporting.Retry') }}
            </button>
          </div>
        }

        <!-- ── Populated ─────────────────────────────────────────────── -->
        @case ('populated') {
          <div class="flex flex-col gap-3">
            <!-- Viewer header -->
            <div class="border-border flex items-start justify-between border-b pb-3">
              <div class="flex flex-col gap-1">
                <h2 class="text-lg font-semibold">{{ report()?.name }}</h2>
                <p class="text-muted-foreground max-w-xl text-sm">{{ report()?.description }}</p>
              </div>
              <div class="flex items-center gap-2">
                @if (tableBinding()) {
                  <au-column-toggle
                    [table]="tableBinding()!.table"
                    [columns]="toggleColumns"
                  />
                  <au-table-export
                    [table]="tableBinding()!.table"
                    [columns]="exportColumns"
                    [filename]="report()?.name ?? 'report'"
                  />
                }
              </div>
            </div>

            <!-- Filter bar -->
            @if ((report()?.filterDescriptors ?? []).length > 0) {
              <div class="border-border border-b pb-3">
                <au-report-filter-form
                  [filterDescriptors]="report()?.filterDescriptors ?? []"
                  (filtersChange)="onFiltersChange($event)"
                />
              </div>
            }

            <!-- Data table -->
            @if (tableBinding()) {
              <au-data-table
                [table]="tableBinding()!.table"
                [loading]="isLoading()"
                [emptyMessage]="t('reporting.NoResults')"
                maxHeight="calc(100vh - 280px)"
              />

              <!-- Pagination -->
              <au-table-pagination [table]="tableBinding()!.table" />
            }
          </div>
        }
      }
    </ng-container>
  `,
})
export class ReportViewerComponent {
  readonly report = input<ReportDefinition | null>(null);

  private readonly transloco = inject(TranslocoService);

  /**
   * Component injector captured at construction time so `usePaginatedDataTable`
   * (which calls `inject(Injector)` internally via `useTableData`) can be invoked
   * from outside the synchronous injection context (i.e., after an async await).
   */
  private readonly injector = inject(Injector);

  /** Skeleton row placeholders (8 rows). */
  protected readonly skeletonRows = Array.from({ length: 8 }, (_, i) => i);

  // ── State machine ────────────────────────────────────────────────────────

  private readonly state = signal<ViewerState>({ kind: 'no-selection' });
  protected readonly isLoading = signal(false);

  /** Exposed kind for template @switch (avoids discriminated-union narrowing issues). */
  protected readonly viewerKind = signal<ViewerState['kind']>('no-selection');

  /** Error code when state is 'error'. */
  protected readonly errorCode = signal<string | undefined>(undefined);

  private setState(s: ViewerState): void {
    this.state.set(s);
    this.viewerKind.set(s.kind);
    this.errorCode.set(s.kind === 'error' ? s.code : undefined);
  }

  // ── Table binding ────────────────────────────────────────────────────────

  private cols: DataTableColumnDef<unknown[]>[] = [];
  private rowData: unknown[][] = [];

  /**
   * The table binding — recreated when a new report is selected.
   * - client mode: `useStaticDataTable` (all rows in memory)
   * - server mode: `usePaginatedDataTable` (adapter re-fetches on page/sort)
   */
  protected readonly tableBinding = signal<DataTableResult<unknown[]> | null>(null);

  protected toggleColumns: LabeledColumn[] = [];
  protected exportColumns: LabeledColumn[] = [];

  /**
   * Build column metadata shared between both modes.
   */
  private prepareColumns(result: ExecuteReportResultFE): void {
    this.cols = buildReportColumns(result.columns);
    this.rowData = result.rows;
    this.toggleColumns = this.cols.map((c) => ({
      key: c.id ?? '',
      label: typeof c.label === 'function' ? c.label() : (c.label ?? c.id ?? ''),
    }));
    this.exportColumns = this.cols
      .filter((c) => (c as { exportable?: boolean }).exportable)
      .map((c) => ({
        key: c.id ?? '',
        label: typeof c.label === 'function' ? c.label() : (c.label ?? c.id ?? ''),
      }));
  }

  /**
   * Rebuild the table in CLIENT mode — all rows already in memory.
   * TanStack handles pagination/sort locally. No re-fetch.
   */
  private rebuildStaticTable(result: ExecuteReportResultFE): void {
    this.prepareColumns(result);
    const rows = this.rowData;
    const cols = this.cols;
    const binding = useStaticDataTable<unknown[]>({
      columns: cols,
      rows: () => rows,
      pageSize: 50,
    });
    this.tableBinding.set(binding);
  }

  /**
   * Rebuild the table in SERVER mode — `usePaginatedDataTable` bridges the adapter
   * via a `paginate` callback.  Each page/sort change inside TanStack triggers a
   * re-fetch through the adapter.
   *
   * Called after `await adapter.fetch()`, so we are outside Angular's synchronous
   * injection context. `runInInjectionContext` re-enters the component's context so
   * that `usePaginatedDataTable` → `useTableData` → `inject(Injector)` succeeds.
   *
   * The initial result seeds the table so the first render is instant.
   */
  private rebuildPaginatedTable(result: ExecuteReportResultFE): void {
    this.prepareColumns(result);
    const cols = this.cols;
    const adapter = this.adapter;
    const totalFromMeta = result.meta.total ?? result.rows.length;

    const binding = runInInjectionContext(this.injector, () =>
      usePaginatedDataTable<unknown[]>({
        columns: cols,
        paginate: ({ query }) => {
          // Map TanStack's {offset, limit, order} back to adapter params.
          const offset = (query['offset'] as number | undefined) ?? 0;
          const limit = (query['limit'] as number | undefined) ?? 50;
          const page = Math.floor(offset / limit) + 1;

          return from(adapter.fetch({ pagination: { page, pageSize: limit } })).pipe(
            map((res) => {
              if (!res || isTooLargeResult(res)) {
                // Server-mode too-large: surface an empty page — the state machine
                // already handles this via the initial fetch path.
                return { rows: [], count: 0, total: 0 } satisfies DataTableData<unknown[]>;
              }
              return {
                rows: res.rows,
                count: res.rows.length,
                total: res.meta.total ?? res.rows.length,
              } satisfies DataTableData<unknown[]>;
            }),
          );
        },
      }),
    );

    // Seed initial data so TanStack renders immediately without a second fetch.
    binding.seed({
      rows: result.rows,
      count: result.rows.length,
      total: totalFromMeta,
    });

    this.tableBinding.set(binding);
  }

  // ── Fetch adapter ────────────────────────────────────────────────────────

  private readonly adapter = new ReportFetchAdapter();

  constructor() {
    effect(() => {
      const r = this.report();
      untracked(() => {
        // Reset column visibility on report change (spec: "Column visibility resets on report change")
        this.tableBinding.set(null);
        this.cols = [];
        this.rowData = [];
        this.toggleColumns = [];
        this.exportColumns = [];

        if (!r) {
          this.setState({ kind: 'no-selection' });
          return;
        }
        this.adapter.setReport(r);
        void this.executeReport({});
      });
    });
  }

  private async executeReport(filters: AppliedFilters): Promise<void> {
    if (!this.report()) return;
    this.isLoading.set(true);
    this.setState({ kind: 'loading' });

    try {
      const result = await this.adapter.fetch({ filters });

      if (!result) {
        // No executeFn set yet (Phase 2 mock scenario — DEFER to Phase 3)
        this.setState({ kind: 'no-selection' });
        return;
      }

      if (isTooLargeResult(result)) {
        this.setState({ kind: 'too-large' });
        return;
      }

      const mode = this.report()?.resultMode ?? 'client';
      if (mode === 'server') {
        this.rebuildPaginatedTable(result);
      } else {
        this.rebuildStaticTable(result);
      }
      this.setState({ kind: 'populated', result });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : this.transloco.translate('reporting.UnknownError');
      if ((err as { status?: number })?.status === 403) {
        this.setState({ kind: 'forbidden' });
      } else {
        const code = (err as { code?: string })?.code;
        this.setState({ kind: 'error', message, code });
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  protected onFiltersChange(filters: AppliedFilters): void {
    void this.executeReport(filters);
  }

  protected retry(): void {
    void this.executeReport({});
  }

  /** Allow parent (catalog) to inject the execute function (Phase 3 wiring point). */
  setExecuteFn(fn: Parameters<typeof this.adapter.setExecuteFn>[0]): void {
    this.adapter.setExecuteFn(fn);
  }
}
