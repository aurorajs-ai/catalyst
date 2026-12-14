/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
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
import { lucideCircleDot, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type AutomationStateMachineCategory,
  type AutomationStateMachineMachine,
  type AutomationStateMachineState,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { STATE_MACHINE_CATEGORY_LIST_CONFIG } from '../../state-machine-category/data-access';
import { getStateMachineCategoryStandaloneColumns } from '../../state-machine-category/state-machine-category.columns';
import { STATE_MACHINE_MACHINE_LIST_CONFIG } from '../../state-machine-machine/data-access';
import { getStateMachineMachineStandaloneColumns } from '../../state-machine-machine/state-machine-machine.columns';
import { STATE_MACHINE_STATE_LIST_CONFIG } from '../data-access/state-machine-state.list-config';
import { getStateMachineStateStandaloneColumns } from '../state-machine-state.columns';
import { StateMachineStateListActionsCell } from './state-machine-state-list-actions-cell.component';
import { StateMachineStateListTranslationsCell } from './state-machine-state-list-translations-cell.component';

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
  providers: [provideIcons({ lucidePlus, lucideCircleDot }), provideTranslocoScope('automation')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="automation.state-machine-state.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideCircleDot"
            class="text-[1em]"
          />
          {{ t('automation.state-machine-state.Title') }}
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
            data-tour="automation.state-machine-state.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('automation.state-machine-state.StateMachineState') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="automation.state-machine-state.filter"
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
            filename="state-machine-states"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('automation.state-machine-state.NoStateMachineStatesFound')"
        data-tour="automation.state-machine-state.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('automation.state-machine-state.StateMachineState') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: stateMachineStateToDelete()?.code }) }}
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
export default class StateMachineStateListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'automation.stateMachineState.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<AutomationStateMachineState> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly stateMachineStateToDelete = signal<AutomationStateMachineState | null>(null);

  // columns
  private readonly baseColumns = getStateMachineStateStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<AutomationStateMachineState>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(StateMachineStateListActionsCell, {
          inputs: {
            onRequestEdit: (stateMachineState: AutomationStateMachineState) =>
              this.onEdit(stateMachineState),
            onRequestDelete: (stateMachineState: AutomationStateMachineState) =>
              this.onDelete(stateMachineState),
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
      cell: () => flexRenderComponent(StateMachineStateListTranslationsCell),
    },
    ...this.baseColumns,
  ];

  // relation filter sources
  protected readonly machineFilterSource = useRelationFilterSource<AutomationStateMachineMachine>({
    listConfig: STATE_MACHINE_MACHINE_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getStateMachineMachineStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{label}',
  });
  protected readonly categoryFilterSource = useRelationFilterSource<AutomationStateMachineCategory>(
    {
      listConfig: STATE_MACHINE_CATEGORY_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getStateMachineCategoryStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{label}',
    },
  );
  protected readonly relationFilterSources = {
    'machine.label': this.machineFilterSource,
    'category.label': this.categoryFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.StateMachineStates' }]);
  private readonly list = useGraphqlList<AutomationStateMachineState>(
    STATE_MACHINE_STATE_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<AutomationStateMachineState>({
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

  onEdit(stateMachineState: AutomationStateMachineState) {
    this.router.navigate(['/automation/state-machine-state/edit', stateMachineState.id]);
  }

  onDelete(stateMachineState: AutomationStateMachineState) {
    this.stateMachineStateToDelete.set(stateMachineState);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const stateMachineState = this.stateMachineStateToDelete();
    if (!stateMachineState) return;

    try {
      await lastValueFrom(this.list.deleteById!(stateMachineState.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.stateMachineStateToDelete.set(null);
    }
  }
}
