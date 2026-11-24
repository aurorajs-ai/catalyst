/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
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
  RowSelection,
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
import { lucidePercent } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
  type FiscalTax,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { PURCHASE_INVOICE_TAX_BREAKDOWN_LIST_CONFIG } from '../data-access/purchase-invoice-tax-breakdown.list-config';
import { getPurchaseInvoiceTaxBreakdownStandaloneColumns } from '../purchase-invoice-tax-breakdown.columns';
import { PurchaseInvoiceTaxBreakdownListActionsCell } from './purchase-invoice-tax-breakdown-list-actions-cell.component';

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
    HlmButtonImports,
  ],
  providers: [provideIcons({ lucidePercent }), provideTranslocoScope('business-partner-portal')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'business-partner-portal'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucidePercent"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.purchase-invoice-tax-breakdown.Title') }}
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
            filename="purchase-invoice-tax-breakdowns"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="
          t(
            'business-partner-portal.purchase-invoice-tax-breakdown.NoPurchaseInvoiceTaxBreakdownsFound'
          )
        "
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class PurchaseInvoiceTaxBreakdownListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>;
        taxOptions: FiscalTax[];
      }
    | undefined;

  // columns
  private readonly baseColumns = getPurchaseInvoiceTaxBreakdownStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>[] =
    [
      {
        id: 'actions',
        sticky: 'left',
        size: 50,
        enableHiding: false,
        enableSorting: false,
        header: '',
        cell: () =>
          flexRenderComponent(PurchaseInvoiceTaxBreakdownListActionsCell, {
            inputs: {},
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
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.PurchaseInvoiceTaxBreakdowns' },
  ]);
  private readonly list = useGraphqlList<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>(
    PURCHASE_INVOICE_TAX_BREAKDOWN_LIST_CONFIG,
  );
  protected readonly paginated =
    usePaginatedDataTable<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>({
      paginate: (input) => this.list.paginate(input),
      columns: this.columns,
      searchableColumnIds: this.searchColumns,
      defaultPageSize: DEFAULT_PAGE_SIZE,
      relations: () => this.relations,
    });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────
}
