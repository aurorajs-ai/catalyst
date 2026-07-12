/**
 * Company selector for the V4 evolution view (design.md Decision 1/3) — calqued 1:1 from
 * `iam/tag`'s `tag-list.component.ts` reference structure (same as `report-selector.page.ts`):
 * container div → `au-workbench-page-header` → toolbar row → `au-data-table` (loading/empty
 * handled BY the table) → `au-table-pagination`, all direct children of the page container — NO
 * `WorkbenchPageShell` wrapper. Errors are left to the global `GRAPHQL_ERROR_HANDLER`, like every
 * other list page. Reuses the GENERATED `COMPANY_LIST_CONFIG`/`getEvolutionSelectorColumns` — no
 * duplicated query — with a bespoke actions cell (`EvolutionSelectorActionsCell`) whose single menu
 * item routes to `evolution/:companyId` instead of `report/:id`.
 */
import { Component, inject } from '@angular/core';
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
import { EvolutionSelectorActionsCell } from './evolution-selector-actions-cell.component';
import { getEvolutionSelectorColumns } from './evolution-selector.columns';

@Component({
  selector: 'au-evolution-selector-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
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

      <!-- Toolbar -->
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

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('gap-finder.company.NoCompaniesFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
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

  constructor() {
    if (this.dataResolved) {
      this.paginated.seed(this.dataResolved);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onOpen(company: GapFinderCompany): void {
    void this.router.navigate(['/gap-finder/workbench/evolution', company.id]);
  }
}
