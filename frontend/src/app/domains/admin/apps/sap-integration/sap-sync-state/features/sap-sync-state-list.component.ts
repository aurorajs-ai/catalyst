/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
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
import { lucideRefreshCw } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { SAP_SYNC_STATE_DETAIL_CONFIG } from '../data-access/sap-sync-state.detail-config';
import { SAP_SYNC_STATE_LIST_CONFIG } from '../data-access/sap-sync-state.list-config';
import { getSapSyncStateStandaloneColumns } from '../sap-sync-state.columns';
import { SapSyncStateFormComponent } from './sap-sync-state-form.component';
import { SapSyncStateListActionsCell } from './sap-sync-state-list-actions-cell.component';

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
    SapSyncStateFormComponent,
  ],
  providers: [provideIcons({ lucideRefreshCw }), provideTranslocoScope('sap-integration')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'sap-integration'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="sap-integration.sap-sync-state.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideRefreshCw"
            class="text-[1em]"
          />
          {{ t('sap-integration.sap-sync-state.Title') }}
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
            data-tour="sap-integration.sap-sync-state.filter"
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
            filename="sap-sync-states"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('sap-integration.sap-sync-state.NoSapSyncStatesFound')"
        data-tour="sap-integration.sap-sync-state.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('sap-integration.sap-sync-state.SapSyncState') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: sapSyncStateToDelete()?.id }) }}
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
            <h3 hlmDialogTitle>{{ t('sap-integration.sap-sync-state.SapSyncStateDetails') }}</h3>
          </hlm-dialog-header>
          <au-sap-sync-state-form [initial]="dialogInitial()" />
          <hlm-dialog-footer>
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('Close') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </div>
  `,
})
export default class SapSyncStateListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'sapIntegration.sapSyncState.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<SapIntegrationSapSyncState> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly sapSyncStateToDelete = signal<SapIntegrationSapSyncState | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogInitial = signal<SapIntegrationSapSyncState | null>(null);

  // columns
  private readonly baseColumns = getSapSyncStateStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<SapIntegrationSapSyncState>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(SapSyncStateListActionsCell, {
          inputs: {
            onRequestView: (sapSyncState: SapIntegrationSapSyncState) => this.onView(sapSyncState),
            onRequestDelete: (sapSyncState: SapIntegrationSapSyncState) =>
              this.onDelete(sapSyncState),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.SapSyncStates' }]);
  readonly shell = useAggregateShell<SapIntegrationSapSyncState>({
    listConfig: SAP_SYNC_STATE_LIST_CONFIG,
    detailConfig: SAP_SYNC_STATE_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<SapIntegrationSapSyncState>({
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

  async onView(sapSyncState: SapIntegrationSapSyncState) {
    const obj = await this.shell.fetchForEdit(sapSyncState.id);
    this.dialogInitial.set(obj);
    this.dialogOpen.set(true);
  }

  onDelete(sapSyncState: SapIntegrationSapSyncState) {
    this.sapSyncStateToDelete.set(sapSyncState);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const sapSyncState = this.sapSyncStateToDelete();
    if (!sapSyncState) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(sapSyncState.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.sapSyncStateToDelete.set(null);
    }
  }
}
