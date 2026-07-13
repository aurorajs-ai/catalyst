/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
import { lucideActivity, lucidePlus } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningIssueType,
  type ProductionPlanningProcess,
  type ProductionPlanningProductionOrderPositionEvent,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG } from '../data-access/production-order-position-event.list-config';
import { getProductionOrderPositionEventStandaloneColumns } from '../production-order-position-event.columns';
import { ProductionOrderPositionEventListActionsCell } from './production-order-position-event-list-actions-cell.component';

@Component({
  imports: [
    RouterLink,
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
  providers: [
    provideIcons({ lucidePlus, lucideActivity }),
    provideTranslocoScope('production-planning'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideActivity"
            class="text-[1em]"
          />
          {{ t('production-planning.production-order-position-event.Title') }}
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
          <a
            hlmBtn
            size="sm"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }}
              {{
                t(
                  'production-planning.production-order-position-event.ProductionOrderPositionEvent'
                )
              }}
            </span>
          </a>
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
            filename="production-order-position-events"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="
          t(
            'production-planning.production-order-position-event.NoProductionOrderPositionEventsFound'
          )
        "
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class ProductionOrderPositionEventListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ProductionPlanningProductionOrderPositionEvent>;
        processOptions: ProductionPlanningProcess[];
        roomOptions: ProductionPlanningRoom[];
        equipmentOptions: ProductionPlanningEquipment[];
        issueTypeOptions: ProductionPlanningIssueType[];
      }
    | undefined;

  // columns
  private readonly baseColumns = getProductionOrderPositionEventStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ProductionPlanningProductionOrderPositionEvent>[] =
    [
      {
        id: 'actions',
        sticky: 'left',
        size: 50,
        enableHiding: false,
        enableSorting: false,
        header: '',
        cell: () =>
          flexRenderComponent(ProductionOrderPositionEventListActionsCell, {
            inputs: {
              onRequestEdit: (
                productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent,
              ) => this.onEdit(productionOrderPositionEvent),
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
    { translation: 'navigation.ProductionOrderPositionEvents' },
  ]);
  private readonly list = useGraphqlList<ProductionPlanningProductionOrderPositionEvent>(
    PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG,
  );
  protected readonly paginated =
    usePaginatedDataTable<ProductionPlanningProductionOrderPositionEvent>({
      paginate: (input) => this.list.paginate(input),
      columns: this.columns,
      searchableColumnIds: this.searchColumns,
      defaultPageSize: DEFAULT_PAGE_SIZE,
      relations: () => this.relations,
    });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent) {
    this.router.navigate([
      '/production-planning/production-order-position-event/edit',
      productionOrderPositionEvent.id,
    ]);
  }
}
