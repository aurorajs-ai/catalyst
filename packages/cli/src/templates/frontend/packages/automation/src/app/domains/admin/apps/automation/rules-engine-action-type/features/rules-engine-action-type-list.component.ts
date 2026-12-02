/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
import { lucideZap } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type AutomationRulesEngineActionType,
  type AutomationRulesEngineEntity,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { RULES_ENGINE_ENTITY_LIST_CONFIG } from '../../rules-engine-entity/data-access';
import { getRulesEngineEntityStandaloneColumns } from '../../rules-engine-entity/rules-engine-entity.columns';
import { RULES_ENGINE_ACTION_TYPE_LIST_CONFIG } from '../data-access/rules-engine-action-type.list-config';
import { getRulesEngineActionTypeStandaloneColumns } from '../rules-engine-action-type.columns';
import { RulesEngineActionTypeListActionsCell } from './rules-engine-action-type-list-actions-cell.component';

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
  providers: [provideIcons({ lucideZap }), provideTranslocoScope('automation')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="automation.rules-engine-action-type.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideZap"
            class="text-[1em]"
          />
          {{ t('automation.rules-engine-action-type.Title') }}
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
            data-tour="automation.rules-engine-action-type.filter"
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
            filename="rules-engine-action-types"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('automation.rules-engine-action-type.NoRulesEngineActionTypesFound')"
        data-tour="automation.rules-engine-action-type.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class RulesEngineActionTypeListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'automation.rulesEngineActionType.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<AutomationRulesEngineActionType> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;

  // columns
  private readonly baseColumns = getRulesEngineActionTypeStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<AutomationRulesEngineActionType>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(RulesEngineActionTypeListActionsCell, {
          inputs: {
            onRequestEdit: (rulesEngineActionType: AutomationRulesEngineActionType) =>
              this.onEdit(rulesEngineActionType),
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
  protected readonly entityFilterSource = useRelationFilterSource<AutomationRulesEngineEntity>({
    listConfig: RULES_ENGINE_ENTITY_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getRulesEngineEntityStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{label}',
  });
  protected readonly relationFilterSources = {
    'entity.label': this.entityFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.RulesEngineActionTypes' },
  ]);
  private readonly list = useGraphqlList<AutomationRulesEngineActionType>(
    RULES_ENGINE_ACTION_TYPE_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<AutomationRulesEngineActionType>({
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

  onEdit(rulesEngineActionType: AutomationRulesEngineActionType) {
    this.router.navigate(['/automation/rules-engine-action-type/edit', rulesEngineActionType.id]);
  }
}
