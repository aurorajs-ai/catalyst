/**
 * Company selector for the V4 evolution view (design.md Decision 1/3) — calqued 1:1 from
 * `report-selector.page.ts`: the SAME paginated `au-data-table` pattern (`usePaginatedDataTable` +
 * `au-table-search`/`au-table-pagination`) with a bespoke actions cell
 * (`EvolutionSelectorActionsCell`) whose single menu item routes to `evolution/:companyId` instead
 * of `report/:id`. Reuses the GENERATED `COMPANY_LIST_CONFIG`/`getEvolutionSelectorColumns` — no
 * duplicated query.
 *
 * Unlike `report-selector.page.ts`, this page wraps the table in `WorkbenchPageShell` (spec
 * `evolution-view`, "No companies yet shows the empty state"): zero companies must render the
 * shell's `empty` state, never an empty table. `usePaginatedDataTable` exposes no built-in error
 * signal (verified against `use-paginated-data-table.ts`), so `hasFetchError` is hand-tracked the
 * same way `backtesting.page.ts` does.
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  DataTable,
  DEFAULT_PAGE_SIZE,
  getFilterableColumns,
  getSearchableColumnIds,
  listContainerClass,
  TableFilters,
  TablePagination,
  TableSearch,
  useBreadcrumbs,
  useGraphqlList,
  usePaginatedDataTable,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideChartLine } from '@ng-icons/lucide';
import { type GapFinderCompany } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { COMPANY_LIST_CONFIG } from '../../../company';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import {
  WorkbenchPageShell,
  type WorkbenchState,
} from '../../ui/workbench-page-shell/workbench-page-shell.component';
import { EvolutionSelectorActionsCell } from './evolution-selector-actions-cell.component';
import { getEvolutionSelectorColumns } from './evolution-selector.columns';

@Component({
  selector: 'au-evolution-selector-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
    WorkbenchPageShell,
    DataTable,
    TableFilters,
    TablePagination,
    TableSearch,
  ],
  providers: [provideIcons({ lucideChartLine }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.evolution.SelectorTitle')"
        [subtitle]="t('gap-finder.evolution.SelectorSubtitle')"
        icon="lucideChartLine"
      />

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [emptyTitle]="t('gap-finder.evolution.SelectorEmptyTitle')"
        [emptyDescription]="t('gap-finder.evolution.SelectorEmptyDescription')"
        [emptyActionLabel]="t('gap-finder.workbench.Retry')"
        (retry)="retry()"
        (emptyAction)="retry()"
      >
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <au-table-search
            [placeholder]="t('FilterPlaceholder')"
            [value]="paginated.search.value()"
            (search)="paginated.setSearch($event)"
          />
          <au-table-filters
            [columns]="filterableColumns()"
            (filtersChange)="paginated.setFilters($event)"
          />
        </div>

        <au-data-table
          [table]="paginated.table"
          [loading]="paginated.loading()"
          [emptyMessage]="t('gap-finder.company.NoCompaniesFound')"
        />

        <au-table-pagination [table]="paginated.table" />
      </au-workbench-page-shell>
    </div>
  `,
})
export default class EvolutionSelectorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.Evolution' },
  ]);

  private readonly dataResolved = this.route.snapshot.data['companies'] as
    | DataTableData<GapFinderCompany>
    | undefined;

  private readonly baseColumns = getEvolutionSelectorColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<GapFinderCompany>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(EvolutionSelectorActionsCell, {
          inputs: {
            onRequestOpen: (company: GapFinderCompany) => this.onOpen(company),
          },
        }),
    },
    ...this.baseColumns,
  ];

  private readonly list = useGraphqlList<GapFinderCompany>(COMPANY_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<GapFinderCompany>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
  });

  private readonly hasFetchError = signal(false);

  readonly state = computed<WorkbenchState>(() => {
    if (this.paginated.loading()) return 'loading';
    if (this.hasFetchError()) return 'error';
    if (this.paginated.data().total === 0) return 'empty';
    return 'normal';
  });

  constructor() {
    if (this.dataResolved) {
      this.paginated.seed(this.dataResolved);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onOpen(company: GapFinderCompany): void {
    void this.router.navigate(['/gap-finder/workbench/evolution', company.id]);
  }

  retry(): void {
    this.hasFetchError.set(false);
    this.paginated.refetch().catch(() => this.hasFetchError.set(true));
  }
}
