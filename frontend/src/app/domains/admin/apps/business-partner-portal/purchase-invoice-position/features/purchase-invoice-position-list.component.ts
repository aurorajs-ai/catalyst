/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ColumnToggle,
  CustomFieldCatalogService,
  DataTable,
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
  type CustomFieldFilterMeta,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideList, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type BusinessPartnerPortalPurchaseInvoicePosition } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { PURCHASE_INVOICE_POSITION_LIST_CONFIG } from '../data-access/purchase-invoice-position.list-config';
import { getPurchaseInvoicePositionStandaloneColumns } from '../purchase-invoice-position.columns';
import { PurchaseInvoicePositionListActionsCell } from './purchase-invoice-position-list-actions-cell.component';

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
    HlmAlertDialogImports,
    HlmButtonImports,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideList }),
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
            name="lucideList"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.purchase-invoice-position.Title') }}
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
              {{ t('New.M') }}
              {{ t('business-partner-portal.purchase-invoice-position.PurchaseInvoicePosition') }}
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
            filename="purchase-invoice-positions"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="
          t('business-partner-portal.purchase-invoice-position.NoPurchaseInvoicePositionsFound')
        "
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }}
              {{ t('business-partner-portal.purchase-invoice-position.PurchaseInvoicePosition') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                t('DeleteConfirmation', { name: purchaseInvoicePositionToDelete()?.positionNumber })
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
    </div>
  `,
})
export default class PurchaseInvoicePositionListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  readonly purchaseInvoicePositionToDelete =
    signal<BusinessPartnerPortalPurchaseInvoicePosition | null>(null);

  // columns
  private readonly baseColumns = getPurchaseInvoicePositionStandaloneColumns({
    translator: this.transloco,
  });

  // custom fields (complete-custom-fields-capability, group 2, task 2.4):
  // catalog fetched once, entity-scoped — every group it returns is already
  // associated with this entity type (the port itself does the scoping), so
  // associatedGroupIds is simply every group id the catalog returned.
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalPurchaseInvoicePosition'),
    {
      initialValue: { groups: [] },
    },
  );
  // ENCRYPTED is excluded HERE, once — the list never gives it a synthetic column, a search
  // target, or a filter entry, because none of those consumers ever see it in the first place
  // (mergeCustomFieldColumns keeps its own independent exclusion too: it is the @aurora library's
  // own contract for any host, not only this list).
  private readonly customFieldDefinitions = computed(() =>
    this.customFieldCatalog().groups.flatMap((group) =>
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
    this.customFieldCatalog().groups.map((group) => group.groupId),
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
    (): DataTableColumnDef<BusinessPartnerPortalPurchaseInvoicePosition>[] => [
      {
        id: 'actions',
        sticky: 'left',
        size: 50,
        enableHiding: false,
        enableSorting: false,
        header: '',
        cell: () =>
          flexRenderComponent(PurchaseInvoicePositionListActionsCell, {
            inputs: {
              onRequestEdit: (
                purchaseInvoicePosition: BusinessPartnerPortalPurchaseInvoicePosition,
              ) => this.onEdit(purchaseInvoicePosition),
              onRequestDelete: (
                purchaseInvoicePosition: BusinessPartnerPortalPurchaseInvoicePosition,
              ) => this.onDelete(purchaseInvoicePosition),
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

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.PurchaseInvoicePositions' },
  ]);
  private readonly list = useGraphqlList<BusinessPartnerPortalPurchaseInvoicePosition>(
    PURCHASE_INVOICE_POSITION_LIST_CONFIG,
  );
  protected readonly paginated =
    usePaginatedDataTable<BusinessPartnerPortalPurchaseInvoicePosition>({
      paginate: (input) => this.list.paginate(input),
      columns: this.columns,
      searchableColumnIds: this.searchColumns,
      defaultPageSize: DEFAULT_PAGE_SIZE,
      resolveFilter: (filter) => resolveCustomFieldFilter(filter, this.customFieldFilterMeta()),
      relations: () => ({ ...this.relations, customFieldValues: true }),
    });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as
      DataTableData<BusinessPartnerPortalPurchaseInvoicePosition> | undefined;
    if (seed) this.paginated.seed(seed);
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(purchaseInvoicePosition: BusinessPartnerPortalPurchaseInvoicePosition) {
    this.router.navigate([
      '/business-partner-portal/purchase-invoice-position/edit',
      purchaseInvoicePosition.id,
    ]);
  }

  onDelete(purchaseInvoicePosition: BusinessPartnerPortalPurchaseInvoicePosition) {
    this.purchaseInvoicePositionToDelete.set(purchaseInvoicePosition);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const purchaseInvoicePosition = this.purchaseInvoicePositionToDelete();
    if (!purchaseInvoicePosition) return;

    try {
      await lastValueFrom(this.list.deleteById!(purchaseInvoicePosition.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.purchaseInvoicePositionToDelete.set(null);
    }
  }
}
