/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { Component, inject, signal, viewChild } from '@angular/core';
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
import { lucideListChecks, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalExtractionField,
  type BusinessPartnerPortalExtractionTemplateField,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { EXTRACTION_FIELD_LIST_CONFIG } from '../../extraction-field/data-access';
import { getExtractionFieldStandaloneColumns } from '../../extraction-field/extraction-field.columns';
import { EXTRACTION_TEMPLATE_FIELD_DETAIL_CONFIG } from '../data-access/extraction-template-field.detail-config';
import { EXTRACTION_TEMPLATE_FIELD_LIST_CONFIG } from '../data-access/extraction-template-field.list-config';
import { getExtractionTemplateFieldStandaloneColumns } from '../extraction-template-field.columns';
import { ExtractionTemplateFieldFormComponent } from './extraction-template-field-form.component';
import { ExtractionTemplateFieldListActionsCell } from './extraction-template-field-list-actions-cell.component';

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
    HlmDialogImports,
    HlmSpinnerImports,
    ExtractionTemplateFieldFormComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideListChecks }),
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
        data-tour="business-partner-portal.extraction-template-field.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideListChecks"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.extraction-template-field.Title') }}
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
          <button
            hlmBtn
            size="sm"
            data-tour="business-partner-portal.extraction-template-field.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }}
              {{ t('business-partner-portal.extraction-template-field.ExtractionTemplateField') }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.extraction-template-field.filter"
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
            filename="extraction-template-fields"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="
          t('business-partner-portal.extraction-template-field.NoExtractionTemplateFieldsFound')
        "
        data-tour="business-partner-portal.extraction-template-field.table"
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
              {{ t('business-partner-portal.extraction-template-field.ExtractionTemplateField') }}
            </h3>
            <p hlmDialogDescription>
              {{
                t(
                  'business-partner-portal.extraction-template-field.ExtractionTemplateFieldDetailsDescription'
                )
              }}
            </p>
          </hlm-dialog-header>
          <au-extraction-template-field-form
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
              data-tour="business-partner-portal.extraction-template-field.save"
              form="extraction-template-field-form"
              hlmBtn
            >
              @if (shell.loading()) {
                <hlm-spinner class="text-sm" />
              }
              {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }}
              {{ t('business-partner-portal.extraction-template-field.ExtractionTemplateField') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: extractionTemplateFieldToDelete()?.id }) }}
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
export default class ExtractionTemplateFieldListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'businessPartnerPortal.extractionTemplateField.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalExtractionTemplateField> | undefined;
        workingState: ResolvedWorkingState;
        extractionFieldOptions: BusinessPartnerPortalExtractionField[];
      }
    | undefined;
  readonly extractionTemplateFieldToDelete =
    signal<BusinessPartnerPortalExtractionTemplateField | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<BusinessPartnerPortalExtractionTemplateField | null>(null);
  readonly extractionFieldOptions = signal<BusinessPartnerPortalExtractionField[]>(
    this.dataResolved?.extractionFieldOptions ?? [],
  );

  // columns
  private readonly baseColumns = getExtractionTemplateFieldStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalExtractionTemplateField>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(ExtractionTemplateFieldListActionsCell, {
          inputs: {
            onRequestEdit: (
              extractionTemplateField: BusinessPartnerPortalExtractionTemplateField,
            ) => this.onEdit(extractionTemplateField),
            onRequestDelete: (
              extractionTemplateField: BusinessPartnerPortalExtractionTemplateField,
            ) => this.onDelete(extractionTemplateField),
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
  protected readonly extractionFieldFilterSource =
    useRelationFilterSource<BusinessPartnerPortalExtractionField>({
      listConfig: EXTRACTION_FIELD_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getExtractionFieldStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{code} ({scope}, {origin})',
    });
  protected readonly relationFilterSources = {
    'extractionField.code': this.extractionFieldFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ExtractionTemplateFields' },
  ]);
  readonly shell = useAggregateShell<BusinessPartnerPortalExtractionTemplateField>({
    listConfig: EXTRACTION_TEMPLATE_FIELD_LIST_CONFIG,
    detailConfig: EXTRACTION_TEMPLATE_FIELD_DETAIL_CONFIG,
  });
  protected readonly paginated =
    usePaginatedDataTable<BusinessPartnerPortalExtractionTemplateField>({
      paginate: (input) => this.shell.list.paginate(input),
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

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(extractionTemplateField: BusinessPartnerPortalExtractionTemplateField) {
    const obj = await this.shell.fetchForEdit(extractionTemplateField.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: BusinessPartnerPortalExtractionTemplateField) {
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

  onDelete(extractionTemplateField: BusinessPartnerPortalExtractionTemplateField) {
    this.extractionTemplateFieldToDelete.set(extractionTemplateField);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const extractionTemplateField = this.extractionTemplateFieldToDelete();
    if (!extractionTemplateField) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(extractionTemplateField.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.extractionTemplateFieldToDelete.set(null);
    }
  }
}
