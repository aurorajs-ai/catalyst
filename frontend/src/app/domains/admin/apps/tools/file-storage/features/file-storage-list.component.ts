/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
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
import { lucideFolderOutput, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type ToolsFileStorage } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { FILE_STORAGE_LIST_CONFIG } from '../data-access/file-storage.list-config';
import { getFileStorageStandaloneColumns } from '../file-storage.columns';
import { FileStorageListActionsCell } from './file-storage-list-actions-cell.component';
import { useFileStorageConnectionTest } from './use-file-storage-connection-test';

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
  providers: [provideIcons({ lucidePlus, lucideFolderOutput }), provideTranslocoScope('tools')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="tools.file-storage.header"
      >
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideFolderOutput"
              class="text-[1em]"
            />
            {{ t('tools.file-storage.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">{{ t('tools.file-storage.Subtitle') }}</p>
        </div>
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
          <a
            hlmBtn
            size="sm"
            data-tour="tools.file-storage.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('tools.file-storage.FileStorage') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [value]="paginated.filters.value()"
            data-tour="tools.file-storage.filter"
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
            filename="file-storages"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('tools.file-storage.NoFileStoragesFound')"
        data-tour="tools.file-storage.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('tools.file-storage.FileStorage') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: fileStorageToDelete()?.name }) }}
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
export default class FileStorageListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'tools.fileStorage.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ToolsFileStorage> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly fileStorageToDelete = signal<ToolsFileStorage | null>(null);

  // columns
  private readonly baseColumns = getFileStorageStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ToolsFileStorage>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(FileStorageListActionsCell, {
          inputs: {
            onRequestEdit: (fileStorage: ToolsFileStorage) => this.onEdit(fileStorage),
            onRequestDelete: (fileStorage: ToolsFileStorage) => this.onDelete(fileStorage),
            onRequestTestConnection: (fileStorage: ToolsFileStorage) =>
              this.onTestConnection(fileStorage),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.FileStorages' }]);
  private readonly list = useGraphqlList<ToolsFileStorage>(FILE_STORAGE_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<ToolsFileStorage>({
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

  // #region customizations
  // The status a test moves is re-read with the page, so the row shows the new one.
  private readonly connectionTest = useFileStorageConnectionTest({
    onTested: () => this.paginated.refetch(),
  });
  // #endregion customizations

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(fileStorage: ToolsFileStorage) {
    this.router.navigate(['/tools/file-storage/edit', fileStorage.id]);
  }

  // #region customizations
  onTestConnection(fileStorage: ToolsFileStorage) {
    void this.connectionTest.test(fileStorage.id);
  }
  // #endregion customizations

  onDelete(fileStorage: ToolsFileStorage) {
    this.fileStorageToDelete.set(fileStorage);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const fileStorage = this.fileStorageToDelete();
    if (!fileStorage) return;

    try {
      await lastValueFrom(this.list.deleteById!(fileStorage.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.fileStorageToDelete.set(null);
    }
  }
}
