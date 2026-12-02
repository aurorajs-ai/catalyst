/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  buildWorkingStateMetadata,
  ColumnToggle,
  CUSTOM_FIELD_COLUMN_PREFIX,
  CustomFieldCatalogService,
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
  mergeCustomFieldColumns,
  resolveCustomFieldFilter,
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
  type CustomFieldFilterMeta,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideReceipt } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { POSITION_LIST_CONFIG } from '../../../fiscal/position/data-access';
import { getPositionStandaloneColumns } from '../../../fiscal/position/position.columns';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity/data-access';
import { getLegalEntityStandaloneColumns } from '../../legal-entity/legal-entity.columns';
import { PAYMENT_METHOD_LIST_CONFIG } from '../../payment-method/data-access';
import { getPaymentMethodStandaloneColumns } from '../../payment-method/payment-method.columns';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from '../data-access/purchase-invoice-header.list-config';
import { reprocessPurchaseInvoice } from '../data-access/purchase-invoice-review.fetcher';
import { getPurchaseInvoiceHeaderStandaloneColumns } from '../purchase-invoice-header.columns';
import { PurchaseInvoiceHeaderListActionsCell } from './purchase-invoice-header-list-actions-cell.component';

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
    HlmAlertDialogImports,
    HlmButtonImports,
  ],
  providers: [provideIcons({ lucideReceipt }), provideTranslocoScope('business-partner-portal')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'business-partner-portal'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="business-partner-portal.purchase-invoice-header.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideReceipt"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.purchase-invoice-header.Title') }}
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
            data-tour="business-partner-portal.purchase-invoice-header.filter"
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
            filename="purchase-invoice-headers"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="
          t('business-partner-portal.purchase-invoice-header.NoPurchaseInvoiceHeadersFound')
        "
        data-tour="business-partner-portal.purchase-invoice-header.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }}
              {{ t('business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeader') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                t('DeleteConfirmation', { name: purchaseInvoiceHeaderToDelete()?.invoiceNumber })
              }}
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

      <!-- #region customizations -->
      <!-- Reprocess confirmation dialog: keep it after the delete dialog, which viewChild(HlmAlertDialog) resolves to -->
      <hlm-alert-dialog #reprocessDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('business-partner-portal.purchase-invoice-header.ReprocessConfirmTitle') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                t('business-partner-portal.purchase-invoice-header.ReprocessConfirmDescription', {
                  name: purchaseInvoiceHeaderToReprocess()?.invoiceNumber,
                })
              }}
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
              (click)="onConfirmReprocess(); ctx.close()"
            >
              {{ t('business-partner-portal.purchase-invoice-header.Reprocess') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
      <!-- #endregion -->
    </div>
  `,
})
export default class PurchaseInvoiceHeaderListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);
  // #region customizations
  private readonly injector = inject(Injector);
  private readonly reprocessDialog = viewChild('reprocessDialog', { read: HlmAlertDialog });
  // #endregion

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'businessPartnerPortal.purchaseInvoiceHeader.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalPurchaseInvoiceHeader> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly purchaseInvoiceHeaderToDelete =
    signal<BusinessPartnerPortalPurchaseInvoiceHeader | null>(null);
  // #region customizations
  protected readonly purchaseInvoiceHeaderToReprocess =
    signal<BusinessPartnerPortalPurchaseInvoiceHeader | null>(null);
  // #endregion

  // columns
  private readonly baseColumns = getPurchaseInvoiceHeaderStandaloneColumns({
    translator: this.transloco,
  });

  // custom fields (complete-custom-fields-capability, group 2, task 2.4):
  // catalog fetched once, entity-scoped — every group it returns is already
  // associated with this entity type (the port itself does the scoping), so
  // associatedGroupIds is simply every group id the catalog returned.
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  // No initialValue: undefined means "not loaded yet", which a deferred URL filter waits for.
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalPurchaseInvoiceHeader'),
  );
  // ENCRYPTED is excluded HERE, once — the list never gives it a synthetic column, a search
  // target, or a filter entry, because none of those consumers ever see it in the first place
  // (mergeCustomFieldColumns keeps its own independent exclusion too: it is the @aurora library's
  // own contract for any host, not only this list).
  private readonly customFieldDefinitions = computed(() =>
    (this.customFieldCatalog()?.groups ?? []).flatMap((group) =>
      group.definitions.flatMap((definition) => {
        if (definition.type === 'encrypted') return [];
        return [
          {
            definitionId: definition.definitionId,
            groupId: group.groupId,
            key: definition.key,
            type: definition.type,
            label: definition.label,
            searchable: definition.searchable,
            filterable: definition.filterable,
            resolveOptionIds:
              definition.type === 'select' || definition.type === 'multiselect'
                ? (term: string) =>
                    (definition.options ?? [])
                      .filter((option) => option.label.toLowerCase().includes(term.toLowerCase()))
                      .map((option) => option.id)
                : undefined,
            resolveOptionLabel:
              definition.type === 'select' || definition.type === 'multiselect'
                ? (optionId: string) =>
                    (definition.options ?? []).find((option) => option.id === optionId)?.label ??
                    optionId
                : undefined,
          },
        ];
      }),
    ),
  );
  private readonly customFieldAssociatedGroupIds = computed(() =>
    (this.customFieldCatalog()?.groups ?? []).map((group) => group.groupId),
  );
  // baseColumns + one synthetic column per associated definition (never sortable — mergeCustomFieldColumns' own contract).
  private readonly customFieldColumns = computed(() =>
    mergeCustomFieldColumns(
      this.baseColumns,
      this.customFieldDefinitions(),
      this.customFieldAssociatedGroupIds(),
    ),
  );
  private readonly customFieldFilterMeta = computed(
    () =>
      new Map<string, CustomFieldFilterMeta>(
        this.customFieldDefinitions().map((definition) => [
          definition.definitionId,
          { type: definition.type, resolveOptionIds: definition.resolveOptionIds },
        ]),
      ),
  );
  private readonly customFieldSearchColumns = computed(() =>
    this.customFieldDefinitions()
      .filter(
        (definition) =>
          definition.searchable &&
          (definition.type === 'text' ||
            definition.type === 'select' ||
            definition.type === 'multiselect'),
      )
      .map((definition) =>
        definition.type === 'text'
          ? {
              kind: 'customField' as const,
              definitionId: definition.definitionId,
              type: 'text' as const,
            }
          : {
              kind: 'customField' as const,
              definitionId: definition.definitionId,
              type: definition.type as 'select' | 'multiselect',
              resolveOptionIds: definition.resolveOptionIds!,
            },
      ),
  );
  protected readonly filterableColumns = () => getFilterableColumns(this.customFieldColumns());
  protected readonly exportableColumns = () => getExportableColumns(this.customFieldColumns());
  protected readonly toggleableColumns = () => getToggleableColumns(this.customFieldColumns());
  private readonly searchColumns = () => [
    ...getSearchableColumnIds(this.baseColumns),
    ...this.customFieldSearchColumns(),
  ];
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns =
    (): DataTableColumnDef<BusinessPartnerPortalPurchaseInvoiceHeader>[] => [
      {
        id: 'actions',
        sticky: 'left',
        size: 50,
        enableHiding: false,
        enableSorting: false,
        header: '',
        cell: () =>
          flexRenderComponent(PurchaseInvoiceHeaderListActionsCell, {
            inputs: {
              onRequestEdit: (purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader) =>
                this.onEdit(purchaseInvoiceHeader),
              onRequestDelete: (
                purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader,
              ) => this.onDelete(purchaseInvoiceHeader),
              // #region customizations
              onRequestReprocess: (
                purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader,
              ) => this.onReprocess(purchaseInvoiceHeader),
              // #endregion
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
      ...this.customFieldColumns(),
    ];

  // relation filter sources
  protected readonly legalEntityFilterSource =
    useRelationFilterSource<BusinessPartnerPortalLegalEntity>({
      listConfig: LEGAL_ENTITY_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getLegalEntityStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly fiscalPositionFilterSource = useRelationFilterSource<FiscalPosition>({
    listConfig: POSITION_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getPositionStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name}',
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
    'legalEntity.name': this.legalEntityFilterSource,
    'fiscalPosition.name': this.fiscalPositionFilterSource,
    'paymentMethod.name': this.paymentMethodFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.PurchaseInvoiceHeaders' },
  ]);
  private readonly list = useGraphqlList<BusinessPartnerPortalPurchaseInvoiceHeader>(
    PURCHASE_INVOICE_HEADER_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<BusinessPartnerPortalPurchaseInvoiceHeader>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    initialState: this.dataResolved?.workingState.state,
    resolveFilter: (filter) => resolveCustomFieldFilter(filter, this.customFieldFilterMeta()),
    relations: () => ({ ...this.relations, customFieldValues: true }),
  });

  protected readonly urlState = useUrlWorkingState({
    tableId: this.tableId,
    paginated: this.paginated,
    metadata: buildWorkingStateMetadata(this.baseColumns, {
      defaultPageSize: DEFAULT_PAGE_SIZE,
      deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX],
      deferSearch: true,
    }),
    deferredMetadata: () =>
      this.customFieldCatalog() === undefined
        ? undefined
        : buildWorkingStateMetadata(this.customFieldColumns(), {
            defaultPageSize: DEFAULT_PAGE_SIZE,
          }),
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

  onEdit(purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader) {
    this.router.navigate([
      '/business-partner-portal/purchase-invoice-header/edit',
      purchaseInvoiceHeader.id,
    ]);
  }

  onDelete(purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader) {
    this.purchaseInvoiceHeaderToDelete.set(purchaseInvoiceHeader);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const purchaseInvoiceHeader = this.purchaseInvoiceHeaderToDelete();
    if (!purchaseInvoiceHeader) return;

    try {
      await lastValueFrom(this.list.deleteById!(purchaseInvoiceHeader.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.purchaseInvoiceHeaderToDelete.set(null);
    }
  }

  // #region customizations
  onReprocess(purchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeader) {
    this.purchaseInvoiceHeaderToReprocess.set(purchaseInvoiceHeader);
    this.reprocessDialog()?.open();
  }

  async onConfirmReprocess() {
    const purchaseInvoiceHeader = this.purchaseInvoiceHeaderToReprocess();
    if (!purchaseInvoiceHeader) return;

    try {
      await lastValueFrom(
        runInInjectionContext(this.injector, () =>
          reprocessPurchaseInvoice(purchaseInvoiceHeader.id),
        ),
      );
      toast.success(
        this.transloco.translate(
          'business-partner-portal.purchase-invoice-header.ReprocessSuccess',
        ),
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      // A second invoice chosen while this one was in flight must keep its pending selection.
      if (this.purchaseInvoiceHeaderToReprocess() === purchaseInvoiceHeader) {
        this.purchaseInvoiceHeaderToReprocess.set(null);
      }
    }
  }
  // #endregion
}
