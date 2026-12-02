/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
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
import { lucidePlus, lucideWorkflow } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type AutomationStateMachineState,
  type FixtureStatefulItem,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { STATE_MACHINE_STATE_LIST_CONFIG } from '../../../automation/state-machine-state/data-access';
import { getStateMachineStateStandaloneColumns } from '../../../automation/state-machine-state/state-machine-state.columns';
import { STATEFUL_ITEM_LIST_CONFIG } from '../data-access/stateful-item.list-config';
import { getStatefulItemStandaloneColumns } from '../stateful-item.columns';
import { StatefulItemListActionsCell } from './stateful-item-list-actions-cell.component';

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
  providers: [provideIcons({ lucidePlus, lucideWorkflow }), provideTranslocoScope('fixture')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'fixture'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="fixture.stateful-item.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideWorkflow"
            class="text-[1em]"
          />
          {{ t('fixture.stateful-item.Title') }}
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
            data-tour="fixture.stateful-item.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('fixture.stateful-item.StatefulItem') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="fixture.stateful-item.filter"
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
            filename="stateful-items"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('fixture.stateful-item.NoStatefulItemsFound')"
        data-tour="fixture.stateful-item.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('fixture.stateful-item.StatefulItem') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: statefulItemToDelete()?.code }) }}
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
export default class StatefulItemListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'fixture.statefulItem.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<FixtureStatefulItem> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly statefulItemToDelete = signal<FixtureStatefulItem | null>(null);

  // columns
  private readonly baseColumns = getStatefulItemStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<FixtureStatefulItem>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(StatefulItemListActionsCell, {
          inputs: {
            onRequestEdit: (statefulItem: FixtureStatefulItem) => this.onEdit(statefulItem),
            onRequestDelete: (statefulItem: FixtureStatefulItem) => this.onDelete(statefulItem),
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
  protected readonly stateFilterSource = useRelationFilterSource<AutomationStateMachineState>({
    listConfig: STATE_MACHINE_STATE_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getStateMachineStateStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{code}',
  });
  protected readonly relationFilterSources = {
    'state.code': this.stateFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.StatefulItems' }]);
  private readonly list = useGraphqlList<FixtureStatefulItem>(STATEFUL_ITEM_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<FixtureStatefulItem>({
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

  onEdit(statefulItem: FixtureStatefulItem) {
    this.router.navigate(['/fixture/stateful-item/edit', statefulItem.id]);
  }

  onDelete(statefulItem: FixtureStatefulItem) {
    this.statefulItemToDelete.set(statefulItem);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const statefulItem = this.statefulItemToDelete();
    if (!statefulItem) return;

    try {
      await lastValueFrom(this.list.deleteById!(statefulItem.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.statefulItemToDelete.set(null);
    }
  }
}
