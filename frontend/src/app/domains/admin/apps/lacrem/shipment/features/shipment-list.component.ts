/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 *
 * MANUALLY MAINTAINED — codegen drift fix.
 * Se ha eliminado a mano la UI/handlers de borrado: el template generado usa
 * `shipmentToDelete()?.name`, pero LacremShipment NO tiene campo `name` (rompía el build), y
 * además `delete` está excluido en backend (log write-once). El generador asume que todo
 * agregado tiene `name`. ⚠️ Un `catalyst generate front --force` RE-ROMPE esto.
 * Detalle: `blueprint/lacrem/CONTEXT.md` (bullet "Drift de codegen (frontend)").
 *
 * MANUALLY MAINTAINED — creación deshabilitada (log write-once). Acción "Ver" en lugar de
 * "Editar". Diálogo de detalle read-only: sin botón Guardar, sin submit.
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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
  useAggregateShell,
  useBreadcrumbs,
  usePaginatedDataTable,
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAlarmCheck } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { type LacremShipment } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { SHIPMENT_DETAIL_CONFIG } from '../data-access/shipment.detail-config';
import { SHIPMENT_LIST_CONFIG } from '../data-access/shipment.list-config';
import { getShipmentStandaloneColumns } from '../shipment.columns';
import { ShipmentFormComponent } from './shipment-form.component';
import { ShipmentListActionsCell } from './shipment-list-actions-cell.component';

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
    HlmDialogImports,
    ShipmentFormComponent,
  ],
  providers: [provideIcons({ lucideAlarmCheck }), provideTranslocoScope('lacrem')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'lacrem'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="lacrem.shipment.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideAlarmCheck"
            class="text-[1em]"
          />
          {{ t('lacrem.shipment.Title') }}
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
            data-tour="lacrem.shipment.filter"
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
            filename="shipments"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('lacrem.shipment.NoShipmentsFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Detail dialog (read-only) -->
      <hlm-dialog
        [state]="dialogOpen() ? 'open' : 'closed'"
        (closed)="dialogOpen.set(false)"
        closeOnOutsidePointerEvents="false"
        autoFocus="form :is(input:not([type=hidden]), textarea, select, button:not([role=tab])):enabled:not([tabindex='-1']), hlm-dialog-footer button:enabled"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('lacrem.shipment.DetailTitle') }}</h3>
          </hlm-dialog-header>
          <au-shipment-form [initial]="dialogInitial()" />
          <hlm-dialog-footer>
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('lacrem.shipment.ActionClose') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </div>
  `,
})
export default class ShipmentListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'lacrem.shipment.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<LacremShipment> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly dialogOpen = signal(false);
  readonly dialogInitial = signal<LacremShipment | null>(null);

  // columns
  private readonly baseColumns = getShipmentStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<LacremShipment>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(ShipmentListActionsCell, {
          inputs: {
            onRequestView: (shipment: LacremShipment) => this.onView(shipment),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Shipments' }]);
  readonly shell = useAggregateShell<LacremShipment>({
    listConfig: SHIPMENT_LIST_CONFIG,
    detailConfig: SHIPMENT_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<LacremShipment>({
    paginate: (input) => this.shell.list.paginate(input),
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

  async onView(shipment: LacremShipment) {
    const obj = await this.shell.fetchForEdit(shipment.id);
    this.dialogInitial.set(obj);
    this.dialogOpen.set(true);
  }
}
