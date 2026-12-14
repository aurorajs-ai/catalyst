/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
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
  useAggregateShell,
  useAsyncSearchList,
  useBreadcrumbs,
  useGraphqlList,
  usePaginatedDataTable,
  useRelationFilterSource,
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
  type ServerTableState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLink, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type FixtureLargeCatalogItem,
  type FixtureRelationHostDialog,
  type FixtureSmallCatalogItem,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { LARGE_CATALOG_ITEM_LIST_CONFIG } from '../../large-catalog-item/data-access/large-catalog-item.list-config';
import { getLargeCatalogItemStandaloneColumns } from '../../large-catalog-item/large-catalog-item.columns';
import { SMALL_CATALOG_ITEM_LIST_CONFIG } from '../../small-catalog-item/data-access';
import { getSmallCatalogItemStandaloneColumns } from '../../small-catalog-item/small-catalog-item.columns';
import { RELATION_HOST_DIALOG_DETAIL_CONFIG } from '../data-access/relation-host-dialog.detail-config';
import { RELATION_HOST_DIALOG_LIST_CONFIG } from '../data-access/relation-host-dialog.list-config';
import { getRelationHostDialogStandaloneColumns } from '../relation-host-dialog.columns';
import { RelationHostDialogFormComponent } from './relation-host-dialog-form.component';
import { RelationHostDialogListActionsCell } from './relation-host-dialog-list-actions-cell.component';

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
    HlmSpinnerImports,
    RelationHostDialogFormComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucideLink }), provideTranslocoScope('fixture')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'fixture'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="fixture.relation-host-dialog.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideLink"
            class="text-[1em]"
          />
          {{ t('fixture.relation-host-dialog.Title') }}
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
          <button
            hlmBtn
            size="sm"
            data-tour="fixture.relation-host-dialog.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('fixture.relation-host-dialog.RelationHostDialog') }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="fixture.relation-host-dialog.filter"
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
            filename="relation-host-dialogs"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('fixture.relation-host-dialog.NoRelationHostDialogsFound')"
        data-tour="fixture.relation-host-dialog.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Create / edit dialog -->
      <hlm-dialog
        [state]="dialogOpen() ? 'open' : 'closed'"
        (closed)="dialogOpen.set(false)"
        closeOnOutsidePointerEvents="false"
        autoFocus="form :is(input:not([type=hidden]), textarea, select, button:not([role=tab])):enabled:not([tabindex='-1']), hlm-dialog-footer button:enabled"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] w-[min(92vw,56rem)] overflow-y-auto sm:max-w-none"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('fixture.relation-host-dialog.RelationHostDialog') }}
            </h3>
            <p hlmDialogDescription>
              {{ t('fixture.relation-host-dialog.RelationHostDialogDetailsDescription') }}
            </p>
          </hlm-dialog-header>
          <au-relation-host-dialog-form
            #form
            [initial]="dialogInitial()"
            [mode]="dialogMode()"
            [selectItemOptions]="selectItemOptions()"
            [searchItemOptions]="searchItemOptions()"
            [asyncItemOptions]="asyncItem.options()"
            [asyncItemLoading]="asyncItem.loading()"
            [gridItemData]="gridItemPicker.table.data()"
            [gridItemLoading]="gridItemPicker.table.loading()"
            [gridItemColumns]="gridItemColumns"
            [multipleSelectItemOptions]="multipleSelectItemOptions()"
            [multipleSearchItemOptions]="multipleSearchItemOptions()"
            [asyncMultipleItemOptions]="asyncMultipleItem.options()"
            [asyncMultipleItemLoading]="asyncMultipleItem.loading()"
            (asyncItemSearch)="asyncItem.onSearch($event)"
            (asyncItemLoadMore)="asyncItem.onLoadMore()"
            (gridItemStateChange)="gridItemPicker.setState($event)"
            (asyncMultipleItemSearch)="asyncMultipleItem.onSearch($event)"
            (asyncMultipleItemLoadMore)="asyncMultipleItem.onLoadMore()"
            (save)="onDialogSave($event)"
            (cancel)="ctx.close()"
          />
          <hlm-dialog-footer>
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              type="submit"
              [disabled]="
                form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
              "
              data-tour="fixture.relation-host-dialog.save"
              form="relation-host-dialog-form"
              hlmBtn
            >
              @if (shell.loading()) {
                <hlm-spinner class="text-sm" />
              }
              {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('fixture.relation-host-dialog.RelationHostDialog') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: relationHostDialogToDelete()?.code }) }}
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
export default class RelationHostDialogListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'fixture.relationHostDialog.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<FixtureRelationHostDialog> | undefined;
        workingState: ResolvedWorkingState;
        selectItemOptions: FixtureSmallCatalogItem[];
        searchItemOptions: FixtureLargeCatalogItem[];
        asyncItemOptions: FixtureLargeCatalogItem[];
        multipleSelectItemOptions: FixtureSmallCatalogItem[];
        multipleSearchItemOptions: FixtureLargeCatalogItem[];
        asyncMultipleItemOptions: FixtureLargeCatalogItem[];
      }
    | undefined;
  readonly relationHostDialogToDelete = signal<FixtureRelationHostDialog | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<FixtureRelationHostDialog | null>(null);
  readonly selectItemOptions = signal<FixtureSmallCatalogItem[]>(
    this.dataResolved?.selectItemOptions ?? [],
  );
  readonly searchItemOptions = signal<FixtureLargeCatalogItem[]>(
    this.dataResolved?.searchItemOptions ?? [],
  );
  protected readonly asyncItem = useAsyncSearchList<FixtureLargeCatalogItem>({
    listConfig: LARGE_CATALOG_ITEM_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getLargeCatalogItemStandaloneColumns({ translator: this.transloco }),
    ),
    initial: this.dataResolved?.asyncItemOptions ?? [],
  });
  readonly gridItemColumns: DataTableColumnDef<FixtureLargeCatalogItem>[] =
    getLargeCatalogItemStandaloneColumns({ translator: this.transloco });
  private readonly gridItemList = useGraphqlList<FixtureLargeCatalogItem>(
    LARGE_CATALOG_ITEM_LIST_CONFIG,
  );
  private readonly gridItemTable = usePaginatedDataTable<FixtureLargeCatalogItem>({
    paginate: (input) => this.gridItemList.paginate(input),
    columns: this.gridItemColumns,
    searchableColumnIds: getSearchableColumnIds(this.gridItemColumns),
    relations: () => getRelationsNode(this.gridItemColumns),
  });
  protected readonly gridItemPicker = {
    table: this.gridItemTable,
    /* Sets the atoms directly: the dialog already sends the page it wants, and set() fires no
       TanStack callback, so the single refetch below is the only request. */
    setState: (state: ServerTableState): void => {
      this.gridItemTable.sort.set(state.sorting);
      this.gridItemTable.pagination.set(state.pagination);
      this.gridItemTable.search.set(state.search);
      void this.gridItemTable.refetch();
    },
  };
  readonly multipleSelectItemOptions = signal<FixtureSmallCatalogItem[]>(
    this.dataResolved?.multipleSelectItemOptions ?? [],
  );
  readonly multipleSearchItemOptions = signal<FixtureLargeCatalogItem[]>(
    this.dataResolved?.multipleSearchItemOptions ?? [],
  );
  protected readonly asyncMultipleItem = useAsyncSearchList<FixtureLargeCatalogItem>({
    listConfig: LARGE_CATALOG_ITEM_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getLargeCatalogItemStandaloneColumns({ translator: this.transloco }),
    ),
    initial: this.dataResolved?.asyncMultipleItemOptions ?? [],
  });

  // columns
  private readonly baseColumns = getRelationHostDialogStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<FixtureRelationHostDialog>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(RelationHostDialogListActionsCell, {
          inputs: {
            onRequestEdit: (relationHostDialog: FixtureRelationHostDialog) =>
              this.onEdit(relationHostDialog),
            onRequestDelete: (relationHostDialog: FixtureRelationHostDialog) =>
              this.onDelete(relationHostDialog),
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
  protected readonly selectItemFilterSource = useRelationFilterSource<FixtureSmallCatalogItem>({
    listConfig: SMALL_CATALOG_ITEM_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getSmallCatalogItemStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{code} - {name}',
  });
  protected readonly searchItemFilterSource = useRelationFilterSource<FixtureLargeCatalogItem>({
    listConfig: LARGE_CATALOG_ITEM_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getLargeCatalogItemStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{code} - {name}',
  });
  protected readonly asyncItemFilterSource = useRelationFilterSource<FixtureLargeCatalogItem>({
    listConfig: LARGE_CATALOG_ITEM_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getLargeCatalogItemStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{code} - {name}',
  });
  protected readonly gridItemFilterSource = useRelationFilterSource<FixtureLargeCatalogItem>({
    listConfig: LARGE_CATALOG_ITEM_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getLargeCatalogItemStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{code} - {name}',
  });
  protected readonly relationFilterSources = {
    'selectItem.code': this.selectItemFilterSource,
    'searchItem.code': this.searchItemFilterSource,
    'asyncItem.code': this.asyncItemFilterSource,
    'gridItem.code': this.gridItemFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.RelationHostDialogs' }]);
  readonly shell = useAggregateShell<FixtureRelationHostDialog>({
    listConfig: RELATION_HOST_DIALOG_LIST_CONFIG,
    detailConfig: RELATION_HOST_DIALOG_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<FixtureRelationHostDialog>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    initialState: this.dataResolved?.workingState.state,
    relations: () => ({
      ...this.relations,
      multipleSelectItems: true,
      multipleSearchItems: true,
      asyncMultipleItems: true,
    }),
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

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(relationHostDialog: FixtureRelationHostDialog) {
    const obj = await this.shell.fetchForEdit(relationHostDialog.id, {
      constraint: {
        relations: {
          multipleSelectItems: true,
          multipleSearchItems: true,
          asyncMultipleItems: true,
          asyncItem: true,
          gridItem: true,
        },
      },
    });
    this.asyncItem.seed(obj.asyncItem);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: FixtureRelationHostDialog) {
    try {
      await this.shell.save(value, this.dialogMode());
      const verb = this.dialogMode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.dialogOpen.set(false);
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onDelete(relationHostDialog: FixtureRelationHostDialog) {
    this.relationHostDialogToDelete.set(relationHostDialog);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const relationHostDialog = this.relationHostDialogToDelete();
    if (!relationHostDialog) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(relationHostDialog.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.relationHostDialogToDelete.set(null);
    }
  }
}
