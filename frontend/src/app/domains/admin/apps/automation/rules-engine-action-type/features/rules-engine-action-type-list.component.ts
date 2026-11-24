/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ColumnToggle,
  DataTable,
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
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideZap } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type AutomationRulesEngineActionType } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { RULES_ENGINE_ACTION_TYPE_LIST_CONFIG } from '../data-access/rules-engine-action-type.list-config';
import { getRulesEngineActionTypeStandaloneColumns } from '../rules-engine-action-type.columns';
import { RulesEngineActionTypeListActionsCell } from './rules-engine-action-type-list-actions-cell.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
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
      <div class="mb-2 flex items-center justify-between">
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
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
        />
        <div class="flex items-center gap-2">
          <au-table-filters
            [columns]="filterableColumns()"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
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
        [loading]="paginated.loading()"
        [emptyMessage]="t('automation.rules-engine-action-type.NoRulesEngineActionTypesFound')"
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
    relations: () => this.relations,
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as
      DataTableData<AutomationRulesEngineActionType> | undefined;
    if (seed) this.paginated.seed(seed);
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(rulesEngineActionType: AutomationRulesEngineActionType) {
    this.router.navigate(['/automation/rules-engine-action-type/edit', rulesEngineActionType.id]);
  }
}
