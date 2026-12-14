/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
import { lucideLandmark, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPartnerPaymentMethod,
  type BusinessPartnerPortalPaymentMethod,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getBusinessPartnerStandaloneColumns } from '../../business-partner/business-partner.columns';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner/data-access';
import { PAYMENT_METHOD_LIST_CONFIG } from '../../payment-method/data-access';
import { getPaymentMethodStandaloneColumns } from '../../payment-method/payment-method.columns';
import { PARTNER_PAYMENT_METHOD_LIST_CONFIG } from '../data-access/partner-payment-method.list-config';
import { getPartnerPaymentMethodStandaloneColumns } from '../partner-payment-method.columns';
import { PartnerPaymentMethodListActionsCell } from './partner-payment-method-list-actions-cell.component';

@Component({
  imports: [
    RouterLink,
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    DataTableViews,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmAlertDialogImports,
    HlmButtonImports,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideLandmark }),
    provideTranslocoScope('business-partner-portal'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'business-partner-portal'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="business-partner-portal.partner-payment-method.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideLandmark"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.partner-payment-method.Title') }}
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
          <a
            hlmBtn
            size="sm"
            data-tour="business-partner-portal.partner-payment-method.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }}
              {{ t('business-partner-portal.partner-payment-method.PartnerPaymentMethod') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.partner-payment-method.filter"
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
            filename="partner-payment-methods"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="
          t('business-partner-portal.partner-payment-method.NoPartnerPaymentMethodsFound')
        "
        data-tour="business-partner-portal.partner-payment-method.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }}
              {{ t('business-partner-portal.partner-payment-method.PartnerPaymentMethod') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: partnerPaymentMethodToDelete()?.label }) }}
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
export default class PartnerPaymentMethodListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'businessPartnerPortal.partnerPaymentMethod.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalPartnerPaymentMethod> | undefined;
        workingState: ResolvedWorkingState;
        businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
        paymentMethodOptions: BusinessPartnerPortalPaymentMethod[];
      }
    | undefined;
  readonly partnerPaymentMethodToDelete = signal<BusinessPartnerPortalPartnerPaymentMethod | null>(
    null,
  );

  // columns
  private readonly baseColumns = getPartnerPaymentMethodStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalPartnerPaymentMethod>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(PartnerPaymentMethodListActionsCell, {
          inputs: {
            onRequestEdit: (partnerPaymentMethod: BusinessPartnerPortalPartnerPaymentMethod) =>
              this.onEdit(partnerPaymentMethod),
            onRequestDelete: (partnerPaymentMethod: BusinessPartnerPortalPartnerPaymentMethod) =>
              this.onDelete(partnerPaymentMethod),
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

  // relation filter sources
  protected readonly businessPartnerFilterSource =
    useRelationFilterSource<BusinessPartnerPortalBusinessPartner>({
      listConfig: BUSINESS_PARTNER_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getBusinessPartnerStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{tenant.name} ({tin})',
      relations: { tenant: true },
    });
  protected readonly paymentMethodFilterSource =
    useRelationFilterSource<BusinessPartnerPortalPaymentMethod>({
      listConfig: PAYMENT_METHOD_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getPaymentMethodStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly relationFilterSources = {
    'businessPartner.tin': this.businessPartnerFilterSource,
    'paymentMethod.name': this.paymentMethodFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.PartnerPaymentMethods' },
  ]);
  private readonly list = useGraphqlList<BusinessPartnerPortalPartnerPaymentMethod>(
    PARTNER_PAYMENT_METHOD_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<BusinessPartnerPortalPartnerPaymentMethod>({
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

  onEdit(partnerPaymentMethod: BusinessPartnerPortalPartnerPaymentMethod) {
    this.router.navigate([
      '/business-partner-portal/partner-payment-method/edit',
      partnerPaymentMethod.id,
    ]);
  }

  onDelete(partnerPaymentMethod: BusinessPartnerPortalPartnerPaymentMethod) {
    this.partnerPaymentMethodToDelete.set(partnerPaymentMethod);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const partnerPaymentMethod = this.partnerPaymentMethodToDelete();
    if (!partnerPaymentMethod) return;

    try {
      await lastValueFrom(this.list.deleteById!(partnerPaymentMethod.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.partnerPaymentMethodToDelete.set(null);
    }
  }
}
