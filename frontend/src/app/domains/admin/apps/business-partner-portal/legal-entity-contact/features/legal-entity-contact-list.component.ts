/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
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
import { lucideContact, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalLegalEntityContact,
  type CommonLang,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { LANG_LIST_CONFIG } from '../../../common/lang/data-access';
import { getLangStandaloneColumns } from '../../../common/lang/lang.columns';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity/data-access';
import { getLegalEntityStandaloneColumns } from '../../legal-entity/legal-entity.columns';
import { LEGAL_ENTITY_CONTACT_DETAIL_CONFIG } from '../data-access/legal-entity-contact.detail-config';
import { LEGAL_ENTITY_CONTACT_LIST_CONFIG } from '../data-access/legal-entity-contact.list-config';
import {
  getLegalEntityContactEmbedColumns,
  getLegalEntityContactStandaloneColumns,
} from '../legal-entity-contact.columns';
import { LegalEntityContactFormEmbedComponent } from './legal-entity-contact-form-embed.component';
import { LegalEntityContactFormComponent } from './legal-entity-contact-form.component';
import { LegalEntityContactListActionsCell } from './legal-entity-contact-list-actions-cell.component';

@Component({
  selector: 'au-legal-entity-contact-list',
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
    LegalEntityContactFormComponent,
    LegalEntityContactFormEmbedComponent,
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
          data-tour="business-partner-portal.legal-entity-contact.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideContact"
              class="text-[1em]"
            />
            {{ t('business-partner-portal.legal-entity-contact.Title') }}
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
            data-tour="business-partner-portal.legal-entity-contact.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }}
              {{ t('business-partner-portal.legal-entity-contact.LegalEntityContact') }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.legal-entity-contact.filter"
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
            filename="legal-entity-contacts"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="
          t('business-partner-portal.legal-entity-contact.NoLegalEntityContactsFound')
        "
        [surface]="surface()"
        data-tour="business-partner-portal.legal-entity-contact.table"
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
              {{ t('business-partner-portal.legal-entity-contact.LegalEntityContact') }}
            </h3>
            <p hlmDialogDescription>
              {{
                t(
                  'business-partner-portal.legal-entity-contact.LegalEntityContactDetailsDescription'
                )
              }}
            </p>
          </hlm-dialog-header>
          @if (mode() === 'embed') {
            <au-legal-entity-contact-form-embed
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [parentValue]="parentFilter()?.value ?? ''"
              [langOptions]="langOptions()"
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
                data-tour="business-partner-portal.legal-entity-contact.save"
                form="legal-entity-contact-form-embed"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          } @else {
            <au-legal-entity-contact-form
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [langOptions]="langOptions()"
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
                data-tour="business-partner-portal.legal-entity-contact.save"
                form="legal-entity-contact-form"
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
              {{ t('Delete') }}
              {{ t('business-partner-portal.legal-entity-contact.LegalEntityContact') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: legalEntityContactToDelete()?.name }) }}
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
export default class LegalEntityContactListComponent implements OnInit {
  // inputs
  readonly mode = input<'standalone' | 'embed'>('standalone');
  readonly parentFilter = input<{ field: string; value: string } | null>(null);
  readonly surface = input<'background' | 'card' | 'popover' | 'muted'>('background');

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
      ? 'businessPartnerPortal.legalEntityContact.embed'
      : 'businessPartnerPortal.legalEntityContact.list',
  );
  private readonly dataResolved =
    this.mode() === 'embed'
      ? null
      : (this.route.snapshot.data['pagination'] as
          | {
              pagination: DataTableData<BusinessPartnerPortalLegalEntityContact> | undefined;
              workingState: ResolvedWorkingState;
              langOptions: CommonLang[];
            }
          | undefined);
  readonly legalEntityContactToDelete = signal<BusinessPartnerPortalLegalEntityContact | null>(
    null,
  );
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<BusinessPartnerPortalLegalEntityContact | null>(null);
  readonly langOptions = signal<CommonLang[]>(this.dataResolved?.langOptions ?? []);

  // #region AI customizations — embed option fetch
  // An embedded list has no route resolver, so it loads the language catalog itself.
  private readonly langFetch = useGraphqlGet<CommonLang>(
    LANG_LIST_CONFIG.queryGet,
    LANG_LIST_CONFIG.getKey,
  );
  // #endregion AI customizations

  // columns
  // Mode is read at construction time — Aurora does not switch modes dynamically.
  private readonly baseColumns =
    this.mode() === 'embed'
      ? getLegalEntityContactEmbedColumns({ translator: this.transloco })
      : getLegalEntityContactStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalLegalEntityContact>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(LegalEntityContactListActionsCell, {
          inputs: {
            onRequestEdit: (legalEntityContact: BusinessPartnerPortalLegalEntityContact) =>
              this.onEdit(legalEntityContact),
            onRequestDelete: (legalEntityContact: BusinessPartnerPortalLegalEntityContact) =>
              this.onDelete(legalEntityContact),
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
  protected readonly legalEntityFilterSource =
    useRelationFilterSource<BusinessPartnerPortalLegalEntity>({
      listConfig: LEGAL_ENTITY_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getLegalEntityStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly langFilterSource = useRelationFilterSource<CommonLang>({
    listConfig: LANG_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(getLangStandaloneColumns({ translator: this.transloco })),
    displayFieldTemplate: '{name}',
  });
  protected readonly relationFilterSources = {
    'legalEntity.name': this.legalEntityFilterSource,
    'lang.name': this.langFilterSource,
  };

  // composables
  readonly shell = useAggregateShell<BusinessPartnerPortalLegalEntityContact>({
    listConfig: LEGAL_ENTITY_CONTACT_LIST_CONFIG,
    detailConfig: LEGAL_ENTITY_CONTACT_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<BusinessPartnerPortalLegalEntityContact>({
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
    tableId: 'businessPartnerPortal.legalEntityContact.list',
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
      this.langFetch
        .get({ query: { order: buildSortOrder([]) } })
        .subscribe((rows) => this.langOptions.set(rows));
      // #endregion AI customizations
    } else {
      /* Embed lists must not touch the page breadcrumb; mode is bound only after construction. */
      runInInjectionContext(this.injector, () =>
        useBreadcrumbs([{ translation: 'navigation.LegalEntityContacts' }]),
      );
    }
  }

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(legalEntityContact: BusinessPartnerPortalLegalEntityContact) {
    const obj = await this.shell.fetchForEdit(legalEntityContact.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: BusinessPartnerPortalLegalEntityContact) {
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

  onDelete(legalEntityContact: BusinessPartnerPortalLegalEntityContact) {
    this.legalEntityContactToDelete.set(legalEntityContact);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const legalEntityContact = this.legalEntityContactToDelete();
    if (!legalEntityContact) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(legalEntityContact.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.legalEntityContactToDelete.set(null);
    }
  }
}
