/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { Component, computed, inject, input, signal, viewChild, type OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  buildSortOrder,
  ColumnToggle,
  DataTable,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getRelationsNode,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelection,
  listContainerClass,
  queryGet,
  RowSelection,
  TableExport,
  TableFilters,
  TablePagination,
  TableSearch,
  useAggregateShell,
  useBreadcrumbs,
  usePaginatedDataTable,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChartCandlestick, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type GapFinderBacktestResult,
  type GapFinderBacktestRun,
  type GapFinderCompany,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getBacktestRunStandaloneColumns } from '../../backtest-run/backtest-run.columns';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getCompanyStandaloneColumns } from '../../company/company.columns';
import {
  getBacktestResultEmbedColumns,
  getBacktestResultStandaloneColumns,
} from '../backtest-result.columns';
import { BACKTEST_RESULT_DETAIL_CONFIG } from '../data-access/backtest-result.detail-config';
import { BACKTEST_RESULT_LIST_CONFIG } from '../data-access/backtest-result.list-config';
import { BacktestResultFormEmbedComponent } from './backtest-result-form-embed.component';
import { BacktestResultFormComponent } from './backtest-result-form.component';
import { BacktestResultListActionsCell } from './backtest-result-list-actions-cell.component';

@Component({
  selector: 'au-backtest-result-list',
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmSpinnerImports,
    BacktestResultFormComponent,
    BacktestResultFormEmbedComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideChartCandlestick }),
    provideTranslocoScope('gap-finder'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass()"
    >
      @if (mode() === 'standalone') {
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideChartCandlestick"
              class="text-[1em]"
            />
            {{ t('gap-finder.backtest-result.Title') }}
          </h1>
        </div>
      }

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
        />
        <div class="flex items-center gap-2">
          <button
            hlmBtn
            size="sm"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('gap-finder.backtest-result.BacktestResult') }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            [table]="paginated.table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="paginated.table"
            [columns]="exportableColumns()"
            filename="backtest-results"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('gap-finder.backtest-result.NoBacktestResultsFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Create / edit dialog -->
      <hlm-dialog
        [state]="dialogOpen() ? 'open' : 'closed'"
        (closed)="dialogOpen.set(false)"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('gap-finder.backtest-result.BacktestResult') }}
            </h3>
            <p hlmDialogDescription>
              {{ t('gap-finder.backtest-result.BacktestResultDetailsDescription') }}
            </p>
          </hlm-dialog-header>
          @if (mode() === 'embed') {
            <au-backtest-result-form-embed
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [parentValue]="parentFilter()?.value ?? ''"
              [companyOptions]="companyOptions()"
              [companyColumns]="companyColumns"
              (save)="onDialogSave($event)"
              (cancel)="ctx.close()"
            />
            <hlm-dialog-footer>
              <button
                type="button"
                hlmBtn
                variant="outline"
                (click)="ctx.close()"
              >
                {{ t('Cancel') }}
              </button>
              <button
                type="submit"
                [disabled]="
                  form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
                "
                form="backtest-result-form-embed"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          } @else {
            <au-backtest-result-form
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [backtestRunOptions]="backtestRunOptions()"
              [backtestRunColumns]="backtestRunColumns"
              [companyOptions]="companyOptions()"
              [companyColumns]="companyColumns"
              (save)="onDialogSave($event)"
              (cancel)="ctx.close()"
            />
            <hlm-dialog-footer>
              <button
                type="button"
                hlmBtn
                variant="outline"
                (click)="ctx.close()"
              >
                {{ t('Cancel') }}
              </button>
              <button
                type="submit"
                [disabled]="
                  form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
                "
                form="backtest-result-form"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          }
        </hlm-dialog-content>
      </hlm-dialog>

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('gap-finder.backtest-result.BacktestResult') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: backtestResultToDelete()?.verdict }) }}
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              hlmAlertDialogAction
              (click)="onConfirmDelete(); ctx.close()"
            >
              {{ t('Delete') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export default class BacktestResultListComponent implements OnInit {
  // inputs
  readonly mode = input<'standalone' | 'embed'>('standalone');
  readonly parentFilter = input<{ field: string; value: string } | null>(null);

  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = computed(() => listContainerClass(this.mode()));

  // state
  private readonly dataResolved =
    this.mode() === 'embed'
      ? null
      : (this.route.snapshot.data['pagination'] as {
          pagination: DataTableData<GapFinderBacktestResult>;
          backtestRunOptions: GapFinderBacktestRun[];
          companyOptions: GapFinderCompany[];
        });
  readonly backtestResultToDelete = signal<GapFinderBacktestResult | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<GapFinderBacktestResult | null>(null);
  readonly backtestRunOptions = signal<GapFinderBacktestRun[]>(
    this.dataResolved?.backtestRunOptions ?? [],
  );
  readonly backtestRunColumns: DataTableColumnDef<GapFinderBacktestRun>[] =
    getBacktestRunStandaloneColumns({ translator: this.transloco });
  readonly companyOptions = signal<GapFinderCompany[]>(this.dataResolved?.companyOptions ?? []);
  readonly companyColumns: DataTableColumnDef<GapFinderCompany>[] = getCompanyStandaloneColumns({
    translator: this.transloco,
  });

  // columns
  // Mode is read at construction time — Aurora does not switch modes dynamically.
  private readonly baseColumns =
    this.mode() === 'embed'
      ? getBacktestResultEmbedColumns({ translator: this.transloco })
      : getBacktestResultStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<GapFinderBacktestResult>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(BacktestResultListActionsCell, {
          inputs: {
            onRequestEdit: (backtestResult: GapFinderBacktestResult) => this.onEdit(backtestResult),
            onRequestDelete: (backtestResult: GapFinderBacktestResult) =>
              this.onDelete(backtestResult),
          },
        }),
    },
    {
      id: 'select',
      sticky: 'left',
      size: 40,
      enableHiding: false,
      enableSorting: false,
      header: () => flexRenderComponent(HeadSelection),
      cell: () => flexRenderComponent(RowSelection),
    },
    ...this.baseColumns,
  ];

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.BacktestResults' }]);
  readonly shell = useAggregateShell<GapFinderBacktestResult>({
    listConfig: BACKTEST_RESULT_LIST_CONFIG,
    detailConfig: BACKTEST_RESULT_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<GapFinderBacktestResult>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    constraint: () => {
      const pf = this.parentFilter();
      // Bare scalar equality is not valid DSL: the whitelist validator requires
      // the `{ eq: ... }` leaf.
      return pf ? { [pf.field]: { eq: pf.value } } : null;
    },
    relations: () => this.relations,
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  ngOnInit(): void {
    // Embed mode has no route resolver — refetch on init.
    if (this.mode() === 'embed') {
      void this.paginated.refetch();
      // manually maintained: companyId is a non-parent FK (the parent is
      // backtestRun, injected via parentValue) — its grid-select-element in the
      // embedded form needs options that no resolver provides in embed mode.
      // Same queryGet the standalone resolver uses. CLI briefing pending: the
      // embed branch of the list template never wires non-parent FK options.
      queryGet<GapFinderCompany>(
        COMPANY_LIST_CONFIG.queryGet,
        COMPANY_LIST_CONFIG.getKey,
        COMPANY_LIST_CONFIG.fields,
        { query: { order: buildSortOrder([]) } },
      ).subscribe((options) => this.companyOptions.set(options));
    }
  }

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(backtestResult: GapFinderBacktestResult) {
    const obj = await this.shell.fetchForEdit(backtestResult.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: GapFinderBacktestResult) {
    try {
      await this.shell.save(value, this.dialogMode());
      const verb = this.dialogMode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.dialogOpen.set(false);
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onDelete(backtestResult: GapFinderBacktestResult) {
    this.backtestResultToDelete.set(backtestResult);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const backtestResult = this.backtestResultToDelete();
    if (!backtestResult) return;

    try {
      await lastValueFrom(this.shell.list.deleteById(backtestResult.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.backtestResultToDelete.set(null);
    }
  }
}
