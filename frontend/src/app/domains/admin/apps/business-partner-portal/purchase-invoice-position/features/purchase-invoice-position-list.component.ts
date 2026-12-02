/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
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
import { lucideList } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalPurchaseInvoicePosition,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from '../../purchase-invoice-header/data-access';
import { getPurchaseInvoiceHeaderStandaloneColumns } from '../../purchase-invoice-header/purchase-invoice-header.columns';
import { PURCHASE_INVOICE_POSITION_LIST_CONFIG } from '../data-access/purchase-invoice-position.list-config';
import { getPurchaseInvoicePositionStandaloneColumns } from '../purchase-invoice-position.columns';
import { PurchaseInvoicePositionListActionsCell } from './purchase-invoice-position-list-actions-cell.component';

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
  providers: [provideIcons({ lucideList }), provideTranslocoScope('business-partner-portal')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'business-partner-portal'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="business-partner-portal.purchase-invoice-position.header"
      >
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
            data-tour="business-partner-portal.purchase-invoice-position.filter"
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
            filename="purchase-invoice-positions"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="
          t('business-partner-portal.purchase-invoice-position.NoPurchaseInvoicePositionsFound')
        "
        data-tour="business-partner-portal.purchase-invoice-position.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class PurchaseInvoicePositionListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'businessPartnerPortal.purchaseInvoicePosition.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalPurchaseInvoicePosition> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;

  // columns
  private readonly baseColumns = getPurchaseInvoicePositionStandaloneColumns({
    translator: this.transloco,
  });

  // custom fields (complete-custom-fields-capability, group 2, task 2.4):
  // catalog fetched once, entity-scoped — every group it returns is already
  // associated with this entity type (the port itself does the scoping), so
  // associatedGroupIds is simply every group id the catalog returned.
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  // No initialValue: undefined means "not loaded yet", which a deferred URL filter waits for.
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalPurchaseInvoicePosition'),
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
      ...this.customFieldColumns(),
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
  protected readonly relationFilterSources = {
    'purchaseInvoiceHeader.invoiceNumber': this.purchaseInvoiceHeaderFilterSource,
  };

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
}
