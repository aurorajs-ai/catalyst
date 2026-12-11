/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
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
  queryGet,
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
import { lucideListChecks, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalExtractionField,
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalLegalEntityExtractionField,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { EXTRACTION_FIELD_LIST_CONFIG } from '../../extraction-field/data-access';
import { getExtractionFieldStandaloneColumns } from '../../extraction-field/extraction-field.columns';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity/data-access';
import { getLegalEntityStandaloneColumns } from '../../legal-entity/legal-entity.columns';
import { LEGAL_ENTITY_EXTRACTION_FIELD_DETAIL_CONFIG } from '../data-access/legal-entity-extraction-field.detail-config';
import { LEGAL_ENTITY_EXTRACTION_FIELD_LIST_CONFIG } from '../data-access/legal-entity-extraction-field.list-config';
import {
  getLegalEntityExtractionFieldEmbedColumns,
  getLegalEntityExtractionFieldStandaloneColumns,
} from '../legal-entity-extraction-field.columns';
import { LegalEntityExtractionFieldFormEmbedComponent } from './legal-entity-extraction-field-form-embed.component';
import { LegalEntityExtractionFieldFormComponent } from './legal-entity-extraction-field-form.component';
import { LegalEntityExtractionFieldListActionsCell } from './legal-entity-extraction-field-list-actions-cell.component';

@Component({
  selector: 'au-legal-entity-extraction-field-list',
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
    LegalEntityExtractionFieldFormComponent,
    LegalEntityExtractionFieldFormEmbedComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideListChecks }),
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
          data-tour="business-partner-portal.legal-entity-extraction-field.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideListChecks"
              class="text-[1em]"
            />
            {{ t('business-partner-portal.legal-entity-extraction-field.Title') }}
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
            data-tour="business-partner-portal.legal-entity-extraction-field.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }}
              {{
                t(
                  'business-partner-portal.legal-entity-extraction-field.LegalEntityExtractionField'
                )
              }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.legal-entity-extraction-field.filter"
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
            filename="legal-entity-extraction-fields"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="
          t(
            'business-partner-portal.legal-entity-extraction-field.NoLegalEntityExtractionFieldsFound'
          )
        "
        [surface]="surface()"
        data-tour="business-partner-portal.legal-entity-extraction-field.table"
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
              {{
                t(
                  'business-partner-portal.legal-entity-extraction-field.LegalEntityExtractionField'
                )
              }}
            </h3>
            <p hlmDialogDescription>
              {{
                t(
                  'business-partner-portal.legal-entity-extraction-field.LegalEntityExtractionFieldDetailsDescription'
                )
              }}
            </p>
          </hlm-dialog-header>
          @if (mode() === 'embed') {
            <au-legal-entity-extraction-field-form-embed
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [parentValue]="parentFilter()?.value ?? ''"
              [extractionFieldOptions]="extractionFieldOptions()"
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
                data-tour="business-partner-portal.legal-entity-extraction-field.save"
                form="legal-entity-extraction-field-form-embed"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          } @else {
            <au-legal-entity-extraction-field-form
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [extractionFieldOptions]="extractionFieldOptions()"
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
                data-tour="business-partner-portal.legal-entity-extraction-field.save"
                form="legal-entity-extraction-field-form"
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
              {{
                t(
                  'business-partner-portal.legal-entity-extraction-field.LegalEntityExtractionField'
                )
              }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: legalEntityExtractionFieldToDelete()?.id }) }}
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
export default class LegalEntityExtractionFieldListComponent implements OnInit {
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
      ? 'businessPartnerPortal.legalEntityExtractionField.embed'
      : 'businessPartnerPortal.legalEntityExtractionField.list',
  );
  private readonly dataResolved =
    this.mode() === 'embed'
      ? null
      : (this.route.snapshot.data['pagination'] as
          | {
              pagination:
                DataTableData<BusinessPartnerPortalLegalEntityExtractionField> | undefined;
              workingState: ResolvedWorkingState;
              extractionFieldOptions: BusinessPartnerPortalExtractionField[];
            }
          | undefined);
  readonly legalEntityExtractionFieldToDelete =
    signal<BusinessPartnerPortalLegalEntityExtractionField | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<BusinessPartnerPortalLegalEntityExtractionField | null>(null);
  readonly extractionFieldOptions = signal<BusinessPartnerPortalExtractionField[]>(
    this.dataResolved?.extractionFieldOptions ?? [],
  );

  // columns
  // Mode is read at construction time — Aurora does not switch modes dynamically.
  private readonly baseColumns =
    this.mode() === 'embed'
      ? getLegalEntityExtractionFieldEmbedColumns({ translator: this.transloco })
      : getLegalEntityExtractionFieldStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalLegalEntityExtractionField>[] =
    [
      {
        id: 'actions',
        sticky: 'left',
        size: 50,
        enableHiding: false,
        enableSorting: false,
        header: '',
        cell: () =>
          flexRenderComponent(LegalEntityExtractionFieldListActionsCell, {
            inputs: {
              onRequestEdit: (
                legalEntityExtractionField: BusinessPartnerPortalLegalEntityExtractionField,
              ) => this.onEdit(legalEntityExtractionField),
              onRequestDelete: (
                legalEntityExtractionField: BusinessPartnerPortalLegalEntityExtractionField,
              ) => this.onDelete(legalEntityExtractionField),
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
  protected readonly extractionFieldFilterSource =
    useRelationFilterSource<BusinessPartnerPortalExtractionField>({
      listConfig: EXTRACTION_FIELD_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getExtractionFieldStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{code} ({scope}, {origin})',
    });
  protected readonly relationFilterSources = {
    'legalEntity.name': this.legalEntityFilterSource,
    'extractionField.code': this.extractionFieldFilterSource,
  };

  // composables
  readonly shell = useAggregateShell<BusinessPartnerPortalLegalEntityExtractionField>({
    listConfig: LEGAL_ENTITY_EXTRACTION_FIELD_LIST_CONFIG,
    detailConfig: LEGAL_ENTITY_EXTRACTION_FIELD_DETAIL_CONFIG,
  });
  protected readonly paginated =
    usePaginatedDataTable<BusinessPartnerPortalLegalEntityExtractionField>({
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
    tableId: 'businessPartnerPortal.legalEntityExtractionField.list',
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
      runInInjectionContext(this.injector, () =>
        queryGet(EXTRACTION_FIELD_LIST_CONFIG.queryGet, EXTRACTION_FIELD_LIST_CONFIG.getKey, {
          query: { order: buildSortOrder([]) },
        }),
      ).subscribe((rows) =>
        this.extractionFieldOptions.set(rows as BusinessPartnerPortalExtractionField[]),
      );
    } else {
      /* Embed lists must not touch the page breadcrumb; mode is bound only after construction. */
      runInInjectionContext(this.injector, () =>
        useBreadcrumbs([{ translation: 'navigation.LegalEntityExtractionFields' }]),
      );
    }
  }

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(legalEntityExtractionField: BusinessPartnerPortalLegalEntityExtractionField) {
    const obj = await this.shell.fetchForEdit(legalEntityExtractionField.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: BusinessPartnerPortalLegalEntityExtractionField) {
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

  onDelete(legalEntityExtractionField: BusinessPartnerPortalLegalEntityExtractionField) {
    this.legalEntityExtractionFieldToDelete.set(legalEntityExtractionField);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const legalEntityExtractionField = this.legalEntityExtractionFieldToDelete();
    if (!legalEntityExtractionField) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(legalEntityExtractionField.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.legalEntityExtractionFieldToDelete.set(null);
    }
  }
}
