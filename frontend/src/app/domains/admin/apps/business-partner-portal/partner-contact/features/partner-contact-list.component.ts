/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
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
  usePaginatedDataTable,
  useRelationFilterSource,
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideContact, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPartnerContact,
  type IamAccount,
  type IamTenant,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getAccountStandaloneColumns } from '../../../iam/account/account.columns';
import { ACCOUNT_LIST_CONFIG } from '../../../iam/account/data-access';
import { TENANT_LIST_CONFIG } from '../../../iam/tenant/data-access';
import { getTenantStandaloneColumns } from '../../../iam/tenant/tenant.columns';
import { getBusinessPartnerStandaloneColumns } from '../../business-partner/business-partner.columns';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner/data-access';
import { PARTNER_CONTACT_DETAIL_CONFIG } from '../data-access/partner-contact.detail-config';
import { PARTNER_CONTACT_LIST_CONFIG } from '../data-access/partner-contact.list-config';
import {
  getPartnerContactEmbedColumns,
  getPartnerContactStandaloneColumns,
} from '../partner-contact.columns';
import { PartnerContactFormEmbedComponent } from './partner-contact-form-embed.component';
import { PartnerContactFormComponent } from './partner-contact-form.component';
import { PartnerContactListActionsCell } from './partner-contact-list-actions-cell.component';

@Component({
  selector: 'au-partner-contact-list',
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
    PartnerContactFormComponent,
    PartnerContactFormEmbedComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideContact }),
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
          data-tour="business-partner-portal.partner-contact.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideContact"
              class="text-[1em]"
            />
            {{ t('business-partner-portal.partner-contact.Title') }}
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
            data-tour="business-partner-portal.partner-contact.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('business-partner-portal.partner-contact.PartnerContact') }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.partner-contact.filter"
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
            filename="partner-contacts"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('business-partner-portal.partner-contact.NoPartnerContactsFound')"
        [surface]="surface()"
        data-tour="business-partner-portal.partner-contact.table"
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
              {{ t('business-partner-portal.partner-contact.PartnerContact') }}
            </h3>
            <p hlmDialogDescription>
              {{ t('business-partner-portal.partner-contact.PartnerContactDetailsDescription') }}
            </p>
          </hlm-dialog-header>
          @if (mode() === 'embed') {
            <au-partner-contact-form-embed
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [parentValue]="parentFilter()?.value ?? ''"
              [parentTenantId]="parentTenantId()"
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
                data-tour="business-partner-portal.partner-contact.save"
                form="partner-contact-form-embed"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          } @else {
            <au-partner-contact-form
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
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
                data-tour="business-partner-portal.partner-contact.save"
                form="partner-contact-form"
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
              {{ t('Delete') }} {{ t('business-partner-portal.partner-contact.PartnerContact') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: partnerContactToDelete()?.firstName }) }}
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
export default class PartnerContactListComponent implements OnInit {
  // inputs
  readonly mode = input<'standalone' | 'embed'>('standalone');
  readonly parentFilter = input<{ field: string; value: string } | null>(null);
  readonly surface = input<'background' | 'card' | 'popover' | 'muted'>('background');
  // #region customizations — thread parent tenantId to the embed form (D5/D6)
  // BusinessPartner's own tenantId — required by partner-contact-form-embed's
  // isUser/tenantId provisioning logic (see that component's header). Forwarded
  // by business-partner-detail.component.ts.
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
      ? 'businessPartnerPortal.partnerContact.embed'
      : 'businessPartnerPortal.partnerContact.list',
  );
  private readonly dataResolved =
    this.mode() === 'embed'
      ? null
      : (this.route.snapshot.data['pagination'] as
          | {
              pagination: DataTableData<BusinessPartnerPortalPartnerContact> | undefined;
              workingState: ResolvedWorkingState;
            }
          | undefined);
  readonly partnerContactToDelete = signal<BusinessPartnerPortalPartnerContact | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<BusinessPartnerPortalPartnerContact | null>(null);

  // columns
  // Mode is read at construction time — Aurora does not switch modes dynamically.
  private readonly baseColumns =
    this.mode() === 'embed'
      ? getPartnerContactEmbedColumns({ translator: this.transloco })
      : getPartnerContactStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalPartnerContact>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(PartnerContactListActionsCell, {
          inputs: {
            onRequestEdit: (partnerContact: BusinessPartnerPortalPartnerContact) =>
              this.onEdit(partnerContact),
            onRequestDelete: (partnerContact: BusinessPartnerPortalPartnerContact) =>
              this.onDelete(partnerContact),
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
  protected readonly accountFilterSource = useRelationFilterSource<IamAccount>({
    listConfig: ACCOUNT_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getAccountStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{email}',
  });
  protected readonly relationFilterSources = {
    'tenant.name': this.tenantFilterSource,
    'businessPartner.tin': this.businessPartnerFilterSource,
    'account.email': this.accountFilterSource,
  };

  // composables
  readonly shell = useAggregateShell<BusinessPartnerPortalPartnerContact>({
    listConfig: PARTNER_CONTACT_LIST_CONFIG,
    detailConfig: PARTNER_CONTACT_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<BusinessPartnerPortalPartnerContact>({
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
    tableId: 'businessPartnerPortal.partnerContact.list',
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
    } else {
      /* Embed lists must not touch the page breadcrumb; mode is bound only after construction. */
      runInInjectionContext(this.injector, () =>
        useBreadcrumbs([{ translation: 'navigation.PartnerContacts' }]),
      );
    }
  }

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(partnerContact: BusinessPartnerPortalPartnerContact) {
    const obj = await this.shell.fetchForEdit(partnerContact.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: BusinessPartnerPortalPartnerContact) {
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

  onDelete(partnerContact: BusinessPartnerPortalPartnerContact) {
    this.partnerContactToDelete.set(partnerContact);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const partnerContact = this.partnerContactToDelete();
    if (!partnerContact) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(partnerContact.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.partnerContactToDelete.set(null);
    }
  }
}
