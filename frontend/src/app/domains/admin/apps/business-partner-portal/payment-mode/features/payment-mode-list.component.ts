/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ColumnToggle,
  DataTable,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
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
import { lucideCreditCard, lucidePlus } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type BusinessPartnerPortalPaymentMode } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { PAYMENT_MODE_LIST_CONFIG } from '../data-access/payment-mode.list-config';
import { getPaymentModeStandaloneColumns } from '../payment-mode.columns';
import { PaymentModeListActionsCell } from './payment-mode-list-actions-cell.component';

@Component({
  imports: [
    RouterLink,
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
  providers: [
    provideIcons({ lucidePlus, lucideCreditCard }),
    provideTranslocoScope('business-partner-portal'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'business-partner-portal'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideCreditCard"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.payment-mode.Title') }}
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
          <a
            hlmBtn
            size="sm"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('business-partner-portal.payment-mode.PaymentMode') }}
            </span>
          </a>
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
            filename="payment-modes"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('business-partner-portal.payment-mode.NoPaymentModesFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class PaymentModeListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state

  // columns
  private readonly baseColumns = getPaymentModeStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalPaymentMode>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(PaymentModeListActionsCell, {
          inputs: {
            onRequestEdit: (paymentMode: BusinessPartnerPortalPaymentMode) =>
              this.onEdit(paymentMode),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.PaymentModes' }]);
  private readonly list =
    useGraphqlList<BusinessPartnerPortalPaymentMode>(PAYMENT_MODE_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<BusinessPartnerPortalPaymentMode>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as
      | DataTableData<BusinessPartnerPortalPaymentMode>
      | undefined;
    if (seed) this.paginated.seed(seed);
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(paymentMode: BusinessPartnerPortalPaymentMode) {
    this.router.navigate(['/business-partner-portal/payment-mode/edit', paymentMode.id]);
  }
}
