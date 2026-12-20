import {
  Component,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  effect,
  EnvironmentInjector,
  inject,
  input,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core';
import type {
  DataTableColumnDef,
  DataTableData,
  DataTableResult,
  ExecuteReportResultFE,
  LabeledColumn,
  ReportDefinition,
  ReportFilter,
  ReportSort,
  ViewerState,
} from '@aurora';
import {
  buildReportColumns,
  ColumnToggle,
  DataTable,
  getExportableColumns,
  isTooLargeResult,
  REPORT_DEFAULT_PAGE_SIZE,
  REPORT_PAGE_SIZES,
  ReportFetchAdapter,
  ReportFilterFormComponent,
  TableExport,
  TablePagination,
  usePaginatedDataTable,
  useStaticDataTable,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideAlertTriangle,
  lucideClock,
  lucideFilter,
  lucideLock,
  lucideRefreshCw,
  lucideTableProperties,
  lucideXCircle,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { from, map } from 'rxjs';
import { reportViewerTableId } from './report-viewer-table-id';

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
      lucideClock,
      lucideTableProperties,
    }),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <!-- Filter bar — floats, no divider (reference §3.2). Lives OUTSIDE the state
           switch below: Apply sets state 'loading', and a form nested inside
           @case('populated') would be destroyed and recreated empty when the
           result comes back, dropping the values the user just applied. Hidden in
           'forbidden' — there is nothing to filter when the account cannot access
           the report at all. -->
      @if ((report()?.filterDescriptors ?? []).length > 0 && viewerKind() !== 'forbidden') {
        <div class="pb-3">
          <au-report-filter-form
            [filterDescriptors]="report()?.filterDescriptors ?? []"
            (filtersChange)="onFiltersChange($event)"
          />
        </div>
      }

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
            <!-- Viewer header — floats on the page background (no box, no divider) -->
            <div class="flex items-start justify-between gap-4">
              <div class="flex min-w-0 flex-col gap-1">
                <h2 class="text-xl font-bold tracking-tight">{{ report()?.name }}</h2>
                <p class="text-muted-foreground max-w-2xl text-sm">{{ report()?.description }}</p>
                <!-- Meta badges: category pill · frequency · last updated -->
                <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  @if (report()?.category; as cat) {
                    <span
                      class="inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-semibold"
                      [style.background-color]="cat.color + '21'"
                      [style.color]="cat.color"
                    >
                      {{ cat.name }}
                    </span>
                  }
                  @if (report()?.updateFrequency) {
                    <span class="text-muted-foreground flex items-center gap-1.5 text-[12.5px]">
                      <ng-icon
                        name="lucideRefreshCw"
                        aria-hidden="true"
                        class="size-[13px]"
                      />
                      {{ report()?.updateFrequency }}
                    </span>
                  }
                  @if (report()?.lastRunAt) {
                    <span class="text-muted-foreground flex items-center gap-1.5 text-[12.5px]">
                      <ng-icon
                        name="lucideClock"
                        aria-hidden="true"
                        class="size-[13px]"
                      />
                      {{ t('reporting.HeaderUpdated') }} {{ relativeTime(report()?.lastRunAt, t) }}
                    </span>
                  }
                </div>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                @if (tableBinding()) {
                  @if (viewerTableId(); as tableId) {
                    <au-column-toggle
                      [tableId]="tableId"
                      [table]="tableBinding()!.table"
                      [columns]="toggleColumns"
                    />
                  }
                  <au-table-export
                    [table]="tableBinding()!.table"
                    [columns]="exportColumns"
                    [filename]="report()?.name ?? 'report'"
                  />
                }
              </div>
            </div>

            <!-- Data table -->
            @if (tableBinding()) {
              <au-data-table
                [table]="tableBinding()!.table"
                [loading]="isLoading()"
                [emptyMessage]="t('reporting.NoResults')"
                maxHeight="calc(100vh - 280px)"
              />

              <!-- Pagination — read-only: no row selection in report viewer -->
              <au-table-pagination
                [table]="tableBinding()!.table"
                [readOnly]="true"
                [pageSizes]="pageSizes"
              />
            }
          </div>
        }
      }
    </ng-container>
  `,
})
export class ReportViewerComponent {
  readonly report = input<ReportDefinition | null>(null);

  protected readonly viewerTableId = computed(() => reportViewerTableId(this.report()?.id));

  private readonly transloco = inject(TranslocoService);

  /**
   * Parent of the per-table injectors. Captured at construction time so the table composables
   * (`injectTable`, and `inject(Injector)` inside `useTableData`) can run after an async await,
   * outside the synchronous injection context.
   */
  private readonly environmentInjector = inject(EnvironmentInjector);

  /**
   * Injector of the CURRENT table. `injectTable` registers an effect and a cleanup on the injector
   * it runs in; giving each table its own lets a rebuild release the previous one instead of
   * keeping its effect, options closure, rows and columns alive until the component dies.
   */
  private tableInjector: EnvironmentInjector | null = null;

  private releaseTable(): void {
    this.tableInjector?.destroy();
    this.tableInjector = null;
  }

  private newTableInjector(): EnvironmentInjector {
    this.releaseTable();
    this.tableInjector = createEnvironmentInjector([], this.environmentInjector);
    return this.tableInjector;
  }

  /** Skeleton row placeholders (8 rows). */
  protected readonly skeletonRows = Array.from({ length: 8 }, (_, i) => i);

  /** Page size options for `au-table-pagination` — REPORT_DEFAULT_PAGE_SIZE is one of these. */
  protected readonly pageSizes = REPORT_PAGE_SIZES;

  /**
   * Relative time for the header "Actualizado hace X" badge.
   * `t` is the transloco translate function from the template context.
   */
  protected relativeTime(
    isoDate: string | undefined,
    t: (key: string, params?: object) => string,
  ): string {
    if (!isoDate) return '';
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 60) return t('reporting.RelativeMinutes', { count: diffMin });
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return t('reporting.RelativeHours', { count: diffH });
    const diffD = Math.floor(diffH / 24);
    return t('reporting.RelativeDays', { count: diffD });
  }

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
    // buildReportColumns always sets `id` and `label` unconditionally on every column,
    // so getExportableColumns' extra !!id/!!label checks never exclude a report column —
    // its filter behaves identically to the old `.filter(c => c.exportable)` here, and its
    // mapping (including the `numeric` propagation) is the same one used by ordinary list
    // screens, kept in one place instead of duplicated by hand.
    this.exportColumns = getExportableColumns(this.cols);
  }

  /**
   * Rebuild the table in CLIENT mode — all rows already in memory.
   * TanStack handles pagination/sort locally. No re-fetch.
   */
  private rebuildStaticTable(result: ExecuteReportResultFE): void {
    this.prepareColumns(result);
    const rows = this.rowData;
    const cols = this.cols;
    // Called after `await adapter.fetch()`: outside the synchronous injection context that
    // `injectTable` requires.
    const binding = runInInjectionContext(this.newTableInjector(), () =>
      useStaticDataTable<unknown[]>({
        columns: cols,
        rows: () => rows,
        pageSize: 50,
      }),
    );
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

    // `binding` is read INSIDE the `paginate` closure below, but assigned only
    // after `usePaginatedDataTable` returns. This is safe: `paginate` never runs
    // synchronously during construction (the initial render is seeded via
    // `binding.seed(...)`) — it only runs later, on a real TanStack page/sort
    // change, by which time `binding` is already assigned.
    let binding!: ReturnType<typeof usePaginatedDataTable<unknown[]>>;

    binding = runInInjectionContext(this.newTableInjector(), () =>
      usePaginatedDataTable<unknown[]>({
        columns: cols,
        // MUST equal the pageSize the initial/Apply fetch uses (ReportFetchAdapter's
        // default) — otherwise the table starts on a different page size than the
        // data it was seeded with, and page 2 re-requests rows already shown.
        defaultPageSize: REPORT_DEFAULT_PAGE_SIZE,
        paginate: ({ query }) => {
          // Pagination still comes from the DSL query (offset/limit) — that part
          // of query IS correct to read from TanStack's own pagination state.
          const offset = (query['offset'] as number | undefined) ?? 0;
          const limit = (query['limit'] as number | undefined) ?? 50;
          const page = Math.floor(offset / limit) + 1;

          // Sort: read the RAW TanStack SortingState from the binding's own
          // state — NEVER query.order, whose deterministic `rowId` fallback
          // column is not a cube key and would fail the engine's whitelist
          // validation (design D8).
          const sort: ReportSort[] = binding
            .state()
            .sorting.map((s) => ({ id: s.id, desc: s.desc }));

          // Filters: the currently APPLIED report filters (from the filter bar),
          // forwarded on every page/sort change too (spec: "Server mode keeps
          // applied filters across page changes").
          const filters = this.appliedFilters();

          return from(adapter.fetch({ pagination: { page, pageSize: limit }, sort, filters })).pipe(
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

  /**
   * Currently applied report filters (from the filter bar). Kept as its OWN
   * signal — the table binding's `state().filter` is a DIFFERENT,
   * generic data-table concept (the `FilterTree` of the table filters),
   * not the cube-driven `ReportFilter[]` the engine expects.
   */
  private readonly appliedFilters = signal<ReportFilter[]>([]);

  /**
   * Latest-request-wins sequence counter. `executeReport` increments it and
   * captures its OWN value; a response (success or error) is applied only when
   * that captured value still equals `requestSeq` at the time it arrives — any
   * request superseded by a newer one (a second Apply/retry/report change fired
   * before the first settled) is silently dropped instead of racing to overwrite
   * state with a stale result. The report-change effect also bumps it directly
   * on the `no-selection` branch (no `executeReport` call there) so an in-flight
   * fetch from the PREVIOUS report is invalidated too.
   */
  private requestSeq = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      // Invalidate an in-flight fetch: its result must not build a table nobody will release.
      this.requestSeq++;
      this.releaseTable();
    });
    effect(() => {
      const r = this.report();
      untracked(() => {
        // Reset column visibility on report change (spec: "Column visibility resets on report change")
        this.tableBinding.set(null);
        this.releaseTable();
        this.cols = [];
        this.rowData = [];
        this.toggleColumns = [];
        this.exportColumns = [];
        this.appliedFilters.set([]);

        if (!r) {
          this.requestSeq++; // invalidate any in-flight request from the previous report
          this.setState({ kind: 'no-selection' });
          return;
        }
        this.adapter.setReport(r);
        void this.executeReport([]);
      });
    });
  }

  private async executeReport(filters: ReportFilter[]): Promise<void> {
    if (!this.report()) return;
    const seq = ++this.requestSeq;
    this.isLoading.set(true);
    this.setState({ kind: 'loading' });

    try {
      const result = await this.adapter.fetch({ filters });
      if (seq !== this.requestSeq) return; // superseded by a newer request — ignore

      if (!result) {
        // No executeFn set yet (Phase 2 mock scenario — DEFER to Phase 3)
        this.setState({ kind: 'no-selection' });
        return;
      }

      if (isTooLargeResult(result)) {
        this.setState({ kind: 'too-large' });
        return;
      }

      // No `?? 'client'` net — resultMode is required on ReportDefinition, so a
      // report that still exists always carries one. If the report was deselected
      // during the await, bail out instead of guessing a mode.
      const report = this.report();
      if (!report) return;

      if (report.resultMode === 'server') {
        this.rebuildPaginatedTable(result);
      } else {
        this.rebuildStaticTable(result);
      }
      this.setState({ kind: 'populated', result });
    } catch (err: unknown) {
      if (seq !== this.requestSeq) return; // superseded — ignore this error too

      const message =
        err instanceof Error ? err.message : this.transloco.translate('reporting.UnknownError');
      if ((err as { status?: number })?.status === 403) {
        this.setState({ kind: 'forbidden' });
      } else {
        const code = (err as { code?: string })?.code;
        this.setState({ kind: 'error', message, code });
      }
    } finally {
      if (seq === this.requestSeq) {
        this.isLoading.set(false);
      }
    }
  }

  protected onFiltersChange(filters: ReportFilter[]): void {
    // Applying filters re-executes in BOTH result modes and resets the page to 1
    // (a fresh executeReport call always starts a fresh table binding).
    this.appliedFilters.set(filters);
    void this.executeReport(filters);
  }

  protected retry(): void {
    void this.executeReport(this.appliedFilters());
  }

  /** Allow parent (catalog) to inject the execute function (Phase 3 wiring point). */
  setExecuteFn(fn: Parameters<typeof this.adapter.setExecuteFn>[0]): void {
    this.adapter.setExecuteFn(fn);
  }
}
