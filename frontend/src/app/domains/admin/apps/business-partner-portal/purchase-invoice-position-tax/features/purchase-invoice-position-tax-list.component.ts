/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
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
  type BusinessPartnerPortalPurchaseInvoicePosition,
  type BusinessPartnerPortalPurchaseInvoicePositionTax,
  type FiscalTax,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { TAX_LIST_CONFIG } from '../../../fiscal/tax/data-access';
import { getTaxStandaloneColumns } from '../../../fiscal/tax/tax.columns';
import { PURCHASE_INVOICE_POSITION_LIST_CONFIG } from '../../purchase-invoice-position/data-access';
import { getPurchaseInvoicePositionStandaloneColumns } from '../../purchase-invoice-position/purchase-invoice-position.columns';
import { PURCHASE_INVOICE_POSITION_TAX_LIST_CONFIG } from '../data-access/purchase-invoice-position-tax.list-config';
import { getPurchaseInvoicePositionTaxStandaloneColumns } from '../purchase-invoice-position-tax.columns';
import { PurchaseInvoicePositionTaxListActionsCell } from './purchase-invoice-position-tax-list-actions-cell.component';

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
        data-tour="business-partner-portal.purchase-invoice-position-tax.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucidePercent"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.purchase-invoice-position-tax.Title') }}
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
            data-tour="business-partner-portal.purchase-invoice-position-tax.filter"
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
            filename="purchase-invoice-position-taxes"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="
          t(
            'business-partner-portal.purchase-invoice-position-tax.NoPurchaseInvoicePositionTaxesFound'
          )
        "
        data-tour="business-partner-portal.purchase-invoice-position-tax.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class PurchaseInvoicePositionTaxListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'businessPartnerPortal.purchaseInvoicePositionTax.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalPurchaseInvoicePositionTax> | undefined;
        workingState: ResolvedWorkingState;
        taxOptions: FiscalTax[];
      }
    | undefined;

  // columns
  private readonly baseColumns = getPurchaseInvoicePositionTaxStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalPurchaseInvoicePositionTax>[] =
    [
      {
        id: 'actions',
        sticky: 'left',
        size: 50,
        enableHiding: false,
        enableSorting: false,
        header: '',
        cell: () =>
          flexRenderComponent(PurchaseInvoicePositionTaxListActionsCell, {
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

  // relation filter sources
  protected readonly purchaseInvoicePositionFilterSource =
    useRelationFilterSource<BusinessPartnerPortalPurchaseInvoicePosition>({
      listConfig: PURCHASE_INVOICE_POSITION_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getPurchaseInvoicePositionStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{positionNumber} - {description}',
    });
  protected readonly taxFilterSource = useRelationFilterSource<FiscalTax>({
    listConfig: TAX_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(getTaxStandaloneColumns({ translator: this.transloco })),
    displayFieldTemplate: '{name}',
  });
  protected readonly relationFilterSources = {
    'purchaseInvoicePosition.positionNumber': this.purchaseInvoicePositionFilterSource,
    'tax.name': this.taxFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.PurchaseInvoicePositionTaxes' },
  ]);
  private readonly list = useGraphqlList<BusinessPartnerPortalPurchaseInvoicePositionTax>(
    PURCHASE_INVOICE_POSITION_TAX_LIST_CONFIG,
  );
  protected readonly paginated =
    usePaginatedDataTable<BusinessPartnerPortalPurchaseInvoicePositionTax>({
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
