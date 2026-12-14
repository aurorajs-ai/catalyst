/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import {
  Component,
  computed,
  inject,
  Injector,
  input,
  runInInjectionContext,
  signal,
  viewChild,
  type OnInit,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  buildSortOrder,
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
  useAggregateShell,
  useBreadcrumbs,
  useGraphqlGet,
  usePaginatedDataTable,
  useRelationFilterSource,
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMapPin, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPartnerAddress,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
  type IamTenant,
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
import { TENANT_LIST_CONFIG } from '../../../iam/tenant/data-access';
import { getTenantStandaloneColumns } from '../../../iam/tenant/tenant.columns';
import { getBusinessPartnerStandaloneColumns } from '../../business-partner/business-partner.columns';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner/data-access';
import { PARTNER_ADDRESS_DETAIL_CONFIG } from '../data-access/partner-address.detail-config';
import { PARTNER_ADDRESS_LIST_CONFIG } from '../data-access/partner-address.list-config';
import {
  getPartnerAddressEmbedColumns,
  getPartnerAddressStandaloneColumns,
} from '../partner-address.columns';
import { PartnerAddressFormEmbedComponent } from './partner-address-form-embed.component';
import { PartnerAddressFormComponent } from './partner-address-form.component';
import { PartnerAddressListActionsCell } from './partner-address-list-actions-cell.component';

@Component({
  selector: 'au-partner-address-list',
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
    HlmDialogImports,
    HlmSpinnerImports,
    PartnerAddressFormComponent,
    PartnerAddressFormEmbedComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideMapPin }),
    provideTranslocoScope('business-partner-portal'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'business-partner-portal'"
      [class]="containerClass()"
    >
      @if (mode() === 'standalone') {
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="business-partner-portal.partner-address.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideMapPin"
              class="text-[1em]"
            />
            {{ t('business-partner-portal.partner-address.Title') }}
          </h1>
        </div>
      }

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-2">
          <au-table-search
            [placeholder]="t('FilterPlaceholder')"
            [value]="paginated.search.value()"
            (search)="paginated.setSearch($event)"
          />
          @if (mode() === 'standalone') {
            <au-data-table-views
              [tableId]="tableId()"
              [workingState]="urlState"
              [columnToggle]="columnToggle"
              [columns]="filterableColumns()"
              [relationSources]="relationFilterSources"
            />
          }
        </div>
        <div class="flex items-center gap-2">
          <button
            hlmBtn
            size="sm"
            data-tour="business-partner-portal.partner-address.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('business-partner-portal.partner-address.PartnerAddress') }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.partner-address.filter"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            #columnToggle
            [tableId]="tableId()"
            [table]="paginated.table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="paginated.table"
            [columns]="exportableColumns()"
            filename="partner-addresses"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('business-partner-portal.partner-address.NoPartnerAddressesFound')"
        [surface]="surface()"
        data-tour="business-partner-portal.partner-address.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Create / edit dialog -->
      <hlm-dialog
        [state]="dialogOpen() ? 'open' : 'closed'"
        (closed)="dialogOpen.set(false)"
        closeOnOutsidePointerEvents="false"
        autoFocus="form :is(input:not([type=hidden]), textarea, select, button:not([role=tab])):enabled:not([tabindex='-1']), hlm-dialog-footer button:enabled"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] w-[min(92vw,42rem)] overflow-y-auto sm:max-w-none"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('business-partner-portal.partner-address.PartnerAddress') }}
            </h3>
            <p hlmDialogDescription>
              {{ t('business-partner-portal.partner-address.PartnerAddressDetailsDescription') }}
            </p>
          </hlm-dialog-header>
          @if (mode() === 'embed') {
            <au-partner-address-form-embed
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [parentValue]="parentFilter()?.value ?? ''"
              [parentTenantId]="parentTenantId()"
              [countryOptions]="countryOptions()"
              [administrativeAreaLevel1Options]="administrativeAreaLevel1Options()"
              [administrativeAreaLevel2Options]="administrativeAreaLevel2Options()"
              [administrativeAreaLevel3Options]="administrativeAreaLevel3Options()"
              (save)="onDialogSave($event)"
              (cancel)="ctx.close()"
            />
            <hlm-dialog-footer>
              <button
                type="button"
                hlmBtn
                variant="outline"
                (click)="ctx.close()"
              >
                {{ t('Cancel') }}
              </button>
              <button
                type="submit"
                [disabled]="
                  form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
                "
                data-tour="business-partner-portal.partner-address.save"
                form="partner-address-form-embed"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          } @else {
            <au-partner-address-form
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [countryOptions]="countryOptions()"
              [administrativeAreaLevel1Options]="administrativeAreaLevel1Options()"
              [administrativeAreaLevel2Options]="administrativeAreaLevel2Options()"
              [administrativeAreaLevel3Options]="administrativeAreaLevel3Options()"
              (save)="onDialogSave($event)"
              (cancel)="ctx.close()"
            />
            <hlm-dialog-footer>
              <button
                type="button"
                hlmBtn
                variant="outline"
                (click)="ctx.close()"
              >
                {{ t('Cancel') }}
              </button>
              <button
                type="submit"
                [disabled]="
                  form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
                "
                data-tour="business-partner-portal.partner-address.save"
                form="partner-address-form"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          }
        </hlm-dialog-content>
      </hlm-dialog>

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('business-partner-portal.partner-address.PartnerAddress') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: partnerAddressToDelete()?.label }) }}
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
export default class PartnerAddressListComponent implements OnInit {
  // inputs
  readonly mode = input<'standalone' | 'embed'>('standalone');
  readonly parentFilter = input<{ field: string; value: string } | null>(null);
  readonly surface = input<'background' | 'card' | 'popover' | 'muted'>('background');
  // #region customizations — thread parent tenantId to the embed form (D5/D6)
  // BusinessPartner's own tenantId — required by partner-address-form-embed (the address
  // is not tenant-scoped itself but `tenantId` is mandatory). Forwarded by
  // business-partner-detail.component.ts.
  readonly parentTenantId = input<string>('');
  // #endregion

  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = computed(() => listContainerClass(this.mode()));

  // state
  // Embed and standalone render different columns, so each keeps its own stored layout.
  protected readonly tableId = computed(() =>
    this.mode() === 'embed'
      ? 'businessPartnerPortal.partnerAddress.embed'
      : 'businessPartnerPortal.partnerAddress.list',
  );
  private readonly dataResolved =
    this.mode() === 'embed'
      ? null
      : (this.route.snapshot.data['pagination'] as
          | {
              pagination: DataTableData<BusinessPartnerPortalPartnerAddress> | undefined;
              workingState: ResolvedWorkingState;
              countryOptions: CommonCountry[];
              administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
              administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
              administrativeAreaLevel3Options: CommonAdministrativeAreaLevel3[];
            }
          | undefined);
  readonly partnerAddressToDelete = signal<BusinessPartnerPortalPartnerAddress | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<BusinessPartnerPortalPartnerAddress | null>(null);
  readonly countryOptions = signal<CommonCountry[]>(this.dataResolved?.countryOptions ?? []);
  readonly administrativeAreaLevel1Options = signal<CommonAdministrativeAreaLevel1[]>(
    this.dataResolved?.administrativeAreaLevel1Options ?? [],
  );
  readonly administrativeAreaLevel2Options = signal<CommonAdministrativeAreaLevel2[]>(
    this.dataResolved?.administrativeAreaLevel2Options ?? [],
  );
  readonly administrativeAreaLevel3Options = signal<CommonAdministrativeAreaLevel3[]>(
    this.dataResolved?.administrativeAreaLevel3Options ?? [],
  );

  // #region AI customizations — embed option fetch
  // An embedded list has no route resolver, so it loads the select catalogs itself.
  private readonly countryFetch = useGraphqlGet<CommonCountry>(
    COUNTRY_LIST_CONFIG.queryGet,
    COUNTRY_LIST_CONFIG.getKey,
  );
  private readonly administrativeAreaLevel1Fetch = useGraphqlGet<CommonAdministrativeAreaLevel1>(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
  );
  private readonly administrativeAreaLevel2Fetch = useGraphqlGet<CommonAdministrativeAreaLevel2>(
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.getKey,
  );
  private readonly administrativeAreaLevel3Fetch = useGraphqlGet<CommonAdministrativeAreaLevel3>(
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.getKey,
  );
  // #endregion AI customizations

  // columns
  // Mode is read at construction time — Aurora does not switch modes dynamically.
  private readonly baseColumns =
    this.mode() === 'embed'
      ? getPartnerAddressEmbedColumns({ translator: this.transloco })
      : getPartnerAddressStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalPartnerAddress>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(PartnerAddressListActionsCell, {
          inputs: {
            onRequestEdit: (partnerAddress: BusinessPartnerPortalPartnerAddress) =>
              this.onEdit(partnerAddress),
            onRequestDelete: (partnerAddress: BusinessPartnerPortalPartnerAddress) =>
              this.onDelete(partnerAddress),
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
  protected readonly tenantFilterSource = useRelationFilterSource<IamTenant>({
    listConfig: TENANT_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getTenantStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name}',
  });
  protected readonly businessPartnerFilterSource =
    useRelationFilterSource<BusinessPartnerPortalBusinessPartner>({
      listConfig: BUSINESS_PARTNER_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getBusinessPartnerStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{tin}',
    });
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
  protected readonly relationFilterSources = {
    'tenant.name': this.tenantFilterSource,
    'businessPartner.tin': this.businessPartnerFilterSource,
    'country.name': this.countryFilterSource,
    'administrativeAreaLevel1.name': this.administrativeAreaLevel1FilterSource,
    'administrativeAreaLevel2.name': this.administrativeAreaLevel2FilterSource,
    'administrativeAreaLevel3.name': this.administrativeAreaLevel3FilterSource,
  };

  // composables
  readonly shell = useAggregateShell<BusinessPartnerPortalPartnerAddress>({
    listConfig: PARTNER_ADDRESS_LIST_CONFIG,
    detailConfig: PARTNER_ADDRESS_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<BusinessPartnerPortalPartnerAddress>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    initialState: this.dataResolved?.workingState.state,
    constraint: () => {
      const pf = this.parentFilter();
      // Bare scalar equality is not valid DSL: the whitelist validator requires
      // the `{ eq: ... }` leaf.
      return pf ? { [pf.field]: { eq: pf.value } } : null;
    },
    relations: () => this.relations,
  });

  // The route owns the URL only in standalone mode: signal inputs are not set yet in a field
  // initializer, so the gate is evaluated inside the binding effects.
  protected readonly urlState = useUrlWorkingState({
    tableId: 'businessPartnerPortal.partnerAddress.list',
    paginated: this.paginated,
    metadata: buildWorkingStateMetadata(this.baseColumns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
    relationSources: this.relationFilterSources,
    resolved: this.dataResolved?.workingState,
    enabled: () => this.mode() === 'standalone',
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  ngOnInit(): void {
    // Embed mode has no route resolver — refetch on init.
    if (this.mode() === 'embed') {
      void this.paginated.refetch();
      // #region AI customizations — embed option fetch
      const query = { query: { order: buildSortOrder([]) } };
      this.countryFetch.get(query).subscribe((rows) => this.countryOptions.set(rows));
      this.administrativeAreaLevel1Fetch
        .get(query)
        .subscribe((rows) => this.administrativeAreaLevel1Options.set(rows));
      this.administrativeAreaLevel2Fetch
        .get(query)
        .subscribe((rows) => this.administrativeAreaLevel2Options.set(rows));
      this.administrativeAreaLevel3Fetch
        .get(query)
        .subscribe((rows) => this.administrativeAreaLevel3Options.set(rows));
      // #endregion AI customizations
    } else {
      /* Embed lists must not touch the page breadcrumb; mode is bound only after construction. */
      runInInjectionContext(this.injector, () =>
        useBreadcrumbs([{ translation: 'navigation.PartnerAddresses' }]),
      );
    }
  }

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(partnerAddress: BusinessPartnerPortalPartnerAddress) {
    const obj = await this.shell.fetchForEdit(partnerAddress.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: BusinessPartnerPortalPartnerAddress) {
    try {
      await this.shell.save(value, this.dialogMode());
      const verb = this.dialogMode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.dialogOpen.set(false);
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onDelete(partnerAddress: BusinessPartnerPortalPartnerAddress) {
    this.partnerAddressToDelete.set(partnerAddress);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const partnerAddress = this.partnerAddressToDelete();
    if (!partnerAddress) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(partnerAddress.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.partnerAddressToDelete.set(null);
    }
  }
}
