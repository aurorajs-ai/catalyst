/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  ColumnToggle,
  DataTable,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getSearchableColumnIds,
  getToggleableColumns,
  listContainerClass,
  TableExport,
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
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAlertCircle } from '@ng-icons/lucide';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { type SapIntegrationSapSyncError } from '@src/src/app/aurora.types';
import { SAP_SYNC_ERROR_LIST_CONFIG } from '../data-access/sap-sync-error.list-config';
import { getSapSyncErrorStandaloneColumns } from '../sap-sync-error.columns';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmIconImports,
  ],
  providers: [provideIcons({ lucideAlertCircle }), provideTranslocoScope('sap-integration')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'sap-integration'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideAlertCircle"
            class="text-[1em]"
          />
          {{ t('sap-integration.sap-sync-error.Title') }}
        </h1>
      </div>

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
        />
        <div class="flex items-center gap-2">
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
            filename="sap-sync-errors"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('sap-integration.sap-sync-error.NoSapSyncErrorsFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class SapSyncErrorListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // columns
  private readonly baseColumns = getSapSyncErrorStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<SapIntegrationSapSyncError>[] = [
    ...this.baseColumns,
  ];

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.SapSyncErrors' }]);
  private readonly list = useGraphqlList<SapIntegrationSapSyncError>(SAP_SYNC_ERROR_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<SapIntegrationSapSyncError>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as
      | DataTableData<SapIntegrationSapSyncError>
      | undefined;
    if (seed) this.paginated.seed(seed);
  }
}
