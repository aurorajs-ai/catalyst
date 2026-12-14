// #region AI customizations
import { Component, inject, signal, viewChild } from '@angular/core';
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
import { lucideDatabaseBackup, lucidePlay, lucideRefreshCw } from '@ng-icons/lucide';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type ToolsProcedure } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { Apollo } from 'apollo-angular';
import { lastValueFrom } from 'rxjs';
import {
  checkScriptProcedureMutation,
  runScriptsProcedureMutation,
} from '../data-access/procedure.graphql';
import { PROCEDURE_LIST_CONFIG } from '../data-access/procedure.list-config';
import { getProcedureStandaloneColumns } from '../procedure.columns';
import { ProcedureListActionsCell } from './procedure-list-actions-cell.component';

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
  ],
  providers: [
    provideIcons({ lucideDatabaseBackup, lucidePlay, lucideRefreshCw }),
    provideTranslocoScope('tools'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="tools.procedure.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideDatabaseBackup"
            class="text-[1em]"
          />
          {{ t('tools.procedure.Title') }}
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
          <!-- Run-scripts global action -->
          <button
            hlmBtn
            size="sm"
            (click)="requestRunScripts()"
          >
            <ng-icon
              name="lucidePlay"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('tools.procedure.actions.RunScripts') }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [value]="paginated.filters.value()"
            data-tour="tools.procedure.filter"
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
            filename="procedures"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('tools.procedure.NoProceduresFound')"
        data-tour="tools.procedure.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Run-scripts confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('tools.procedure.dialogs.ConfirmRunScripts') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('tools.procedure.dialogs.ConfirmRunScriptsDescription') }}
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
              (click)="confirmRunScripts(); ctx.close()"
            >
              {{ t('tools.procedure.actions.RunScripts') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export default class ProcedureListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly apollo = inject(Apollo);

  // widgets
  private readonly runScriptsDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'tools.procedure.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ToolsProcedure> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly loading = signal(false);

  // columns
  private readonly baseColumns = getProcedureStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ToolsProcedure>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(ProcedureListActionsCell, {
          inputs: {
            onRequestView: (procedure: ToolsProcedure) => this.onView(procedure),
            onRequestCheck: (procedure: ToolsProcedure) => this.onCheck(procedure),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Procedures' }]);
  private readonly list = useGraphqlList<ToolsProcedure>(PROCEDURE_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<ToolsProcedure>({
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

  // ── methods ────────────────────────────────────────────────

  onView(procedure: ToolsProcedure) {
    this.router.navigate(['/tools/procedure/view', procedure.id]);
  }

  async onCheck(procedure: ToolsProcedure) {
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: checkScriptProcedureMutation,
          variables: { payload: { id: procedure.id } },
        }),
      );
      await this.paginated.refetch();
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER toast pipeline
    } finally {
      this.loading.set(false);
    }
  }

  requestRunScripts() {
    this.runScriptsDialog()?.open();
  }

  async confirmRunScripts() {
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: runScriptsProcedureMutation,
          variables: { payload: { id: '' } },
        }),
      );
      await this.paginated.refetch();
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER toast pipeline
    } finally {
      this.loading.set(false);
    }
  }
}
// #endregion
