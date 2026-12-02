/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
import { lucideLandmark, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type BusinessPartnerPortalLegalEntity,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
  type ToolsFileStorage,
  type ToolsMailbox,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getAdministrativeAreaLevel1StandaloneColumns } from '../../../common/administrative-area-level-1/administrative-area-level-1.columns';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../../common/administrative-area-level-1/data-access';
import { getAdministrativeAreaLevel2StandaloneColumns } from '../../../common/administrative-area-level-2/administrative-area-level-2.columns';
import { ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG } from '../../../common/administrative-area-level-2/data-access';
import { getAdministrativeAreaLevel3StandaloneColumns } from '../../../common/administrative-area-level-3/administrative-area-level-3.columns';
import { ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG } from '../../../common/administrative-area-level-3/data-access';
import { getCountryStandaloneColumns } from '../../../common/country/country.columns';
import { COUNTRY_LIST_CONFIG } from '../../../common/country/data-access';
import { FILE_STORAGE_LIST_CONFIG } from '../../../tools/file-storage/data-access';
import { getFileStorageStandaloneColumns } from '../../../tools/file-storage/file-storage.columns';
import { MAILBOX_LIST_CONFIG } from '../../../tools/mailbox/data-access';
import { getMailboxStandaloneColumns } from '../../../tools/mailbox/mailbox.columns';
import { LEGAL_ENTITY_LIST_CONFIG } from '../data-access/legal-entity.list-config';
import { getLegalEntityStandaloneColumns } from '../legal-entity.columns';
import { LegalEntityListActionsCell } from './legal-entity-list-actions-cell.component';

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
        data-tour="business-partner-portal.legal-entity.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideLandmark"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.legal-entity.Title') }}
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
            data-tour="business-partner-portal.legal-entity.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.F') }} {{ t('business-partner-portal.legal-entity.LegalEntity') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.legal-entity.filter"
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
            filename="legal-entities"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('business-partner-portal.legal-entity.NoLegalEntitiesFound')"
        data-tour="business-partner-portal.legal-entity.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('business-partner-portal.legal-entity.LegalEntity') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: legalEntityToDelete()?.name }) }}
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
export default class LegalEntityListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'businessPartnerPortal.legalEntity.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalLegalEntity> | undefined;
        workingState: ResolvedWorkingState;
        countryOptions: CommonCountry[];
        administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
        administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
        administrativeAreaLevel3Options: CommonAdministrativeAreaLevel3[];
        mailboxOptions: ToolsMailbox[];
        archiveFileStorageOptions: ToolsFileStorage[];
      }
    | undefined;
  readonly legalEntityToDelete = signal<BusinessPartnerPortalLegalEntity | null>(null);

  // columns
  private readonly baseColumns = getLegalEntityStandaloneColumns({ translator: this.transloco });

  // custom fields (complete-custom-fields-capability, group 2, task 2.4):
  // catalog fetched once, entity-scoped — every group it returns is already
  // associated with this entity type (the port itself does the scoping), so
  // associatedGroupIds is simply every group id the catalog returned.
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  // No initialValue: undefined means "not loaded yet", which a deferred URL filter waits for.
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalLegalEntity'),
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
  protected readonly columns = (): DataTableColumnDef<BusinessPartnerPortalLegalEntity>[] => [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(LegalEntityListActionsCell, {
          inputs: {
            onRequestEdit: (legalEntity: BusinessPartnerPortalLegalEntity) =>
              this.onEdit(legalEntity),
            onRequestDelete: (legalEntity: BusinessPartnerPortalLegalEntity) =>
              this.onDelete(legalEntity),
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
  protected readonly countryFilterSource = useRelationFilterSource<CommonCountry>({
    listConfig: COUNTRY_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getCountryStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name}',
  });
  protected readonly administrativeAreaLevel1FilterSource =
    useRelationFilterSource<CommonAdministrativeAreaLevel1>({
      listConfig: ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getAdministrativeAreaLevel1StandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly administrativeAreaLevel2FilterSource =
    useRelationFilterSource<CommonAdministrativeAreaLevel2>({
      listConfig: ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getAdministrativeAreaLevel2StandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly administrativeAreaLevel3FilterSource =
    useRelationFilterSource<CommonAdministrativeAreaLevel3>({
      listConfig: ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getAdministrativeAreaLevel3StandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly mailboxFilterSource = useRelationFilterSource<ToolsMailbox>({
    listConfig: MAILBOX_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getMailboxStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name} - {address}',
  });
  protected readonly archiveFileStorageFilterSource = useRelationFilterSource<ToolsFileStorage>({
    listConfig: FILE_STORAGE_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getFileStorageStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name}',
  });
  protected readonly relationFilterSources = {
    'country.name': this.countryFilterSource,
    'administrativeAreaLevel1.name': this.administrativeAreaLevel1FilterSource,
    'administrativeAreaLevel2.name': this.administrativeAreaLevel2FilterSource,
    'administrativeAreaLevel3.name': this.administrativeAreaLevel3FilterSource,
    'mailbox.name': this.mailboxFilterSource,
    'archiveFileStorage.name': this.archiveFileStorageFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.LegalEntities' }]);
  private readonly list =
    useGraphqlList<BusinessPartnerPortalLegalEntity>(LEGAL_ENTITY_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<BusinessPartnerPortalLegalEntity>({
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

  onEdit(legalEntity: BusinessPartnerPortalLegalEntity) {
    this.router.navigate(['/business-partner-portal/legal-entity/edit', legalEntity.id]);
  }

  onDelete(legalEntity: BusinessPartnerPortalLegalEntity) {
    this.legalEntityToDelete.set(legalEntity);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const legalEntity = this.legalEntityToDelete();
    if (!legalEntity) return;

    try {
      await lastValueFrom(this.list.deleteById!(legalEntity.id));
      toast.success(
        `${this.transloco.translate('Deleted.F')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.legalEntityToDelete.set(null);
    }
  }
}
