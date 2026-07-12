/**
 * Recent-studies selector (spec `report-verdict-header`, "Recent-studies selector lists studies
 * newest-first"; design.md Decision 1). Reuses the SAME paginated `au-data-table` pattern the rest
 * of the admin uses (`study-list.component.ts` is the reference: `usePaginatedDataTable` +
 * `useGraphqlList` + `au-table-search`/`au-table-filters`/`au-table-pagination`) with a bespoke
 * column subset (`report-selector.columns.ts`: ticker, company name, verdict, studyDate — the four
 * fields an analyst picks a report by), NOT the CLI-generated `study.columns.ts` full CRUD set.
 *
 * The ONLY intentional differences from the generated `study-list.component.ts`: (1) the actions
 * cell's single menu item opens the V3 report (`report/:id`) instead of CRUD edit/delete — see
 * `ReportSelectorActionsCell`, structurally calqued from `TagListActionsCell`/
 * `StudyListActionsCell`; (2) the column subset above; (3) `WorkbenchPageHeader` as the page header
 * instead of the generated inline `<h1>`. Everything else (actions-column wiring, toolbar,
 * pagination, error handling) follows the SAME pattern as the generated list — no bespoke
 * `[rowClickable]`/`(rowClick)`, which was mouse-only and unreachable from the keyboard.
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  DataTable,
  DEFAULT_PAGE_SIZE,
  getFilterableColumns,
  getRelationsNode,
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
import { lucideFileChartColumn } from '@ng-icons/lucide';
import { type GapFinderStudy } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { STUDY_LIST_CONFIG } from '../../../study';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import { ReportSelectorActionsCell } from './report-selector-actions-cell.component';
import { getReportSelectorColumns } from './report-selector.columns';

@Component({
  selector: 'au-report-selector-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
    DataTable,
    TableFilters,
    TablePagination,
    TableSearch,
  ],
  providers: [provideIcons({ lucideFileChartColumn }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.report.SelectorTitle')"
        [subtitle]="t('gap-finder.report.SelectorSubtitle')"
        icon="lucideFileChartColumn"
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
        [emptyMessage]="t('gap-finder.study.NoStudiesFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class ReportSelectorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.Report' },
  ]);

  private readonly dataResolved = this.route.snapshot.data['studies'] as
    | DataTableData<GapFinderStudy>
    | undefined;

  // columns
  private readonly baseColumns = getReportSelectorColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<GapFinderStudy>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(ReportSelectorActionsCell, {
          inputs: {
            onRequestOpen: (study: GapFinderStudy) => this.onOpenReport(study),
          },
        }),
    },
    ...this.baseColumns,
  ];

  // composables
  private readonly list = useGraphqlList<GapFinderStudy>(STUDY_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<GapFinderStudy>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    relations: () => this.relations,
  });

  constructor() {
    if (this.dataResolved) {
      this.paginated.seed(this.dataResolved);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onOpenReport(study: GapFinderStudy): void {
    void this.router.navigate(['/gap-finder/workbench/report', study.id]);
  }
}
