/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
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
import { lucideListChecks, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type ToolsCustomFieldDefinition,
  type ToolsCustomFieldGroup,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getCustomFieldGroupStandaloneColumns } from '../../custom-field-group/custom-field-group.columns';
import { CUSTOM_FIELD_GROUP_LIST_CONFIG } from '../../custom-field-group/data-access';
import { getCustomFieldDefinitionStandaloneColumns } from '../custom-field-definition.columns';
import { CUSTOM_FIELD_DEFINITION_LIST_CONFIG } from '../data-access/custom-field-definition.list-config';
import { CustomFieldDefinitionListActionsCell } from './custom-field-definition-list-actions-cell.component';
import { CustomFieldDefinitionListTranslationsCell } from './custom-field-definition-list-translations-cell.component';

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
  providers: [provideIcons({ lucidePlus, lucideListChecks }), provideTranslocoScope('tools')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="tools.custom-field-definition.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideListChecks"
            class="text-[1em]"
          />
          {{ t('tools.custom-field-definition.Title') }}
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
            data-tour="tools.custom-field-definition.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.F') }} {{ t('tools.custom-field-definition.CustomFieldDefinition') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="tools.custom-field-definition.filter"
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
            filename="custom-field-definitions"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('tools.custom-field-definition.NoCustomFieldDefinitionsFound')"
        data-tour="tools.custom-field-definition.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('tools.custom-field-definition.CustomFieldDefinition') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: customFieldDefinitionToDelete()?.key }) }}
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
export default class CustomFieldDefinitionListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'tools.customFieldDefinition.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ToolsCustomFieldDefinition> | undefined;
        workingState: ResolvedWorkingState;
        groupOptions: ToolsCustomFieldGroup[];
      }
    | undefined;
  readonly customFieldDefinitionToDelete = signal<ToolsCustomFieldDefinition | null>(null);

  // columns
  private readonly baseColumns = getCustomFieldDefinitionStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ToolsCustomFieldDefinition>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(CustomFieldDefinitionListActionsCell, {
          inputs: {
            onRequestEdit: (customFieldDefinition: ToolsCustomFieldDefinition) =>
              this.onEdit(customFieldDefinition),
            onRequestDelete: (customFieldDefinition: ToolsCustomFieldDefinition) =>
              this.onDelete(customFieldDefinition),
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
    {
      id: 'translations',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () => flexRenderComponent(CustomFieldDefinitionListTranslationsCell),
    },
    ...this.baseColumns,
  ];

  // relation filter sources
  protected readonly groupFilterSource = useRelationFilterSource<ToolsCustomFieldGroup>({
    listConfig: CUSTOM_FIELD_GROUP_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getCustomFieldGroupStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{code}',
  });
  protected readonly relationFilterSources = {
    'group.code': this.groupFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.CustomFieldDefinitions' },
  ]);
  private readonly list = useGraphqlList<ToolsCustomFieldDefinition>(
    CUSTOM_FIELD_DEFINITION_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<ToolsCustomFieldDefinition>({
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

  onEdit(customFieldDefinition: ToolsCustomFieldDefinition) {
    this.router.navigate(['/tools/custom-field-definition/edit', customFieldDefinition.id]);
  }

  onDelete(customFieldDefinition: ToolsCustomFieldDefinition) {
    this.customFieldDefinitionToDelete.set(customFieldDefinition);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const customFieldDefinition = this.customFieldDefinitionToDelete();
    if (!customFieldDefinition) return;

    try {
      await lastValueFrom(this.list.deleteById!(customFieldDefinition.id));
      toast.success(
        `${this.transloco.translate('Deleted.F')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.customFieldDefinitionToDelete.set(null);
    }
  }
}
