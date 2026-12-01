/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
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
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBoxes } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type AutomationRulesEngineEntity } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { RULES_ENGINE_ENTITY_LIST_CONFIG } from '../data-access/rules-engine-entity.list-config';
import { getRulesEngineEntityStandaloneColumns } from '../rules-engine-entity.columns';
import { RulesEngineEntityListActionsCell } from './rules-engine-entity-list-actions-cell.component';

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
  providers: [provideIcons({ lucideBoxes }), provideTranslocoScope('automation')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="automation.rules-engine-entity.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideBoxes"
            class="text-[1em]"
          />
          {{ t('automation.rules-engine-entity.Title') }}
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
          />
        </div>
        <div class="flex items-center gap-2">
          <au-table-filters
            [columns]="filterableColumns()"
            [value]="paginated.filters.value()"
            data-tour="automation.rules-engine-entity.filter"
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
            filename="rules-engine-entities"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('automation.rules-engine-entity.NoRulesEngineEntitiesFound')"
        data-tour="automation.rules-engine-entity.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class RulesEngineEntityListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'automation.rulesEngineEntity.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<AutomationRulesEngineEntity> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;

  // columns
  private readonly baseColumns = getRulesEngineEntityStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<AutomationRulesEngineEntity>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(RulesEngineEntityListActionsCell, {
          inputs: {
            onRequestEdit: (rulesEngineEntity: AutomationRulesEngineEntity) =>
              this.onEdit(rulesEngineEntity),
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

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.RulesEngineEntities' }]);
  private readonly list = useGraphqlList<AutomationRulesEngineEntity>(
    RULES_ENGINE_ENTITY_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<AutomationRulesEngineEntity>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    initialState: this.dataResolved?.workingState.state,
  });

  protected readonly urlState = useUrlWorkingState({
    tableId: this.tableId,
    paginated: this.paginated,
    metadata: buildWorkingStateMetadata(this.baseColumns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
    resolved: this.dataResolved?.workingState,
    enabled: () => true,
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(rulesEngineEntity: AutomationRulesEngineEntity) {
    this.router.navigate(['/automation/rules-engine-entity/edit', rulesEngineEntity.id]);
  }
}
