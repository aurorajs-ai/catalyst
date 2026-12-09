/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  buildWorkingStateMetadata,
  ColumnToggle,
  DataTable,
  DataTableViews,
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
  useRelationFilterSource,
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePercent } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
  type FiscalTax,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { TAX_LIST_CONFIG } from '../../../fiscal/tax/data-access';
import { getTaxStandaloneColumns } from '../../../fiscal/tax/tax.columns';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from '../../purchase-invoice-header/data-access';
import { getPurchaseInvoiceHeaderStandaloneColumns } from '../../purchase-invoice-header/purchase-invoice-header.columns';
import { PURCHASE_INVOICE_TAX_BREAKDOWN_LIST_CONFIG } from '../data-access/purchase-invoice-tax-breakdown.list-config';
import { getPurchaseInvoiceTaxBreakdownStandaloneColumns } from '../purchase-invoice-tax-breakdown.columns';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    DataTableViews,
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
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="business-partner-portal.purchase-invoice-tax-breakdown.header"
      >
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
        <div class="flex items-center gap-2">
          <au-table-search
            [placeholder]="t('FilterPlaceholder')"
            [value]="paginated.search.value()"
            (search)="paginated.setSearch($event)"
          />
          <au-data-table-views
            [tableId]="tableId"
            [workingState]="urlState"
            [columnToggle]="columnToggle"
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
          />
        </div>
        <div class="flex items-center gap-2">
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.purchase-invoice-tax-breakdown.filter"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            #columnToggle
            [tableId]="tableId"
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
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="
          t(
            'business-partner-portal.purchase-invoice-tax-breakdown.NoPurchaseInvoiceTaxBreakdownsFound'
          )
        "
        data-tour="business-partner-portal.purchase-invoice-tax-breakdown.table"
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
  protected readonly tableId = 'businessPartnerPortal.purchaseInvoiceTaxBreakdown.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> | undefined;
        workingState: ResolvedWorkingState;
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

  // relation filter sources
  protected readonly purchaseInvoiceHeaderFilterSource =
    useRelationFilterSource<BusinessPartnerPortalPurchaseInvoiceHeader>({
      listConfig: PURCHASE_INVOICE_HEADER_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getPurchaseInvoiceHeaderStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{invoiceNumber}',
    });
  protected readonly taxFilterSource = useRelationFilterSource<FiscalTax>({
    listConfig: TAX_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(getTaxStandaloneColumns({ translator: this.transloco })),
    displayFieldTemplate: '{name}',
  });
  protected readonly relationFilterSources = {
    'purchaseInvoiceHeader.invoiceNumber': this.purchaseInvoiceHeaderFilterSource,
    'tax.name': this.taxFilterSource,
  };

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
      initialState: this.dataResolved?.workingState.state,
      relations: () => this.relations,
    });

  protected readonly urlState = useUrlWorkingState({
    tableId: this.tableId,
    paginated: this.paginated,
    metadata: buildWorkingStateMetadata(this.baseColumns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
    relationSources: this.relationFilterSources,
    resolved: this.dataResolved?.workingState,
    enabled: () => true,
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────
}
