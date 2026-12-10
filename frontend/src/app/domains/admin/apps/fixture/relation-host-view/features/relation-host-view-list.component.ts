/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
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
import { lucideLink, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type FixtureLargeCatalogItem,
  type FixtureRelationHostView,
  type FixtureSmallCatalogItem,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { LARGE_CATALOG_ITEM_LIST_CONFIG } from '../../large-catalog-item/data-access';
import { getLargeCatalogItemStandaloneColumns } from '../../large-catalog-item/large-catalog-item.columns';
import { SMALL_CATALOG_ITEM_LIST_CONFIG } from '../../small-catalog-item/data-access';
import { getSmallCatalogItemStandaloneColumns } from '../../small-catalog-item/small-catalog-item.columns';
import { RELATION_HOST_VIEW_LIST_CONFIG } from '../data-access/relation-host-view.list-config';
import { getRelationHostViewStandaloneColumns } from '../relation-host-view.columns';
import { RelationHostViewListActionsCell } from './relation-host-view-list-actions-cell.component';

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
  providers: [provideIcons({ lucidePlus, lucideLink }), provideTranslocoScope('fixture')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'fixture'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="fixture.relation-host-view.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideLink"
            class="text-[1em]"
          />
          {{ t('fixture.relation-host-view.Title') }}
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
            data-tour="fixture.relation-host-view.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('fixture.relation-host-view.RelationHostView') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="fixture.relation-host-view.filter"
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
            filename="relation-host-views"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('fixture.relation-host-view.NoRelationHostViewsFound')"
        data-tour="fixture.relation-host-view.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('fixture.relation-host-view.RelationHostView') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: relationHostViewToDelete()?.code }) }}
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
export default class RelationHostViewListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'fixture.relationHostView.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<FixtureRelationHostView> | undefined;
        workingState: ResolvedWorkingState;
        selectItemOptions: FixtureSmallCatalogItem[];
        searchItemOptions: FixtureLargeCatalogItem[];
        asyncItemOptions: FixtureLargeCatalogItem[];
        gridItemOptions: FixtureLargeCatalogItem[];
        multipleSelectItemOptions: FixtureSmallCatalogItem[];
        multipleSearchItemOptions: FixtureLargeCatalogItem[];
        asyncMultipleItemOptions: FixtureLargeCatalogItem[];
      }
    | undefined;
  readonly relationHostViewToDelete = signal<FixtureRelationHostView | null>(null);

  // columns
  private readonly baseColumns = getRelationHostViewStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<FixtureRelationHostView>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(RelationHostViewListActionsCell, {
          inputs: {
            onRequestEdit: (relationHostView: FixtureRelationHostView) =>
              this.onEdit(relationHostView),
            onRequestDelete: (relationHostView: FixtureRelationHostView) =>
              this.onDelete(relationHostView),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.RelationHostViews' }]);
  private readonly list = useGraphqlList<FixtureRelationHostView>(RELATION_HOST_VIEW_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<FixtureRelationHostView>({
    paginate: (input) => this.list.paginate(input),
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

  onEdit(relationHostView: FixtureRelationHostView) {
    this.router.navigate(['/fixture/relation-host-view/edit', relationHostView.id]);
  }

  onDelete(relationHostView: FixtureRelationHostView) {
    this.relationHostViewToDelete.set(relationHostView);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const relationHostView = this.relationHostViewToDelete();
    if (!relationHostView) return;

    try {
      await lastValueFrom(this.list.deleteById!(relationHostView.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.relationHostViewToDelete.set(null);
    }
  }
}
