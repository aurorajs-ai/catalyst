/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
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
import { lucideMapPin, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getAdministrativeAreaLevel1StandaloneColumns } from '../../administrative-area-level-1/administrative-area-level-1.columns';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../administrative-area-level-1/data-access';
import { getAdministrativeAreaLevel2StandaloneColumns } from '../../administrative-area-level-2/administrative-area-level-2.columns';
import { ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG } from '../../administrative-area-level-2/data-access';
import { getCountryStandaloneColumns } from '../../country/country.columns';
import { COUNTRY_LIST_CONFIG } from '../../country/data-access';
import { getAdministrativeAreaLevel3StandaloneColumns } from '../administrative-area-level-3.columns';
import { ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG } from '../data-access/administrative-area-level-3.list-config';
import { AdministrativeAreaLevel3ListActionsCell } from './administrative-area-level-3-list-actions-cell.component';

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
  providers: [provideIcons({ lucidePlus, lucideMapPin }), provideTranslocoScope('common')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'common'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="common.administrative-area-level-3.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideMapPin"
            class="text-[1em]"
          />
          {{ t('common.administrative-area-level-3.Title') }}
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
            data-tour="common.administrative-area-level-3.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.F') }}
              {{ t('common.administrative-area-level-3.AdministrativeAreaLevel3') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="common.administrative-area-level-3.filter"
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
            filename="administrative-areas-level-3"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('common.administrative-area-level-3.NoAdministrativeAreasLevel3Found')"
        data-tour="common.administrative-area-level-3.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }}
              {{ t('common.administrative-area-level-3.AdministrativeAreaLevel3') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: administrativeAreaLevel3ToDelete()?.name }) }}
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
export default class AdministrativeAreaLevel3ListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'common.administrativeAreaLevel3.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<CommonAdministrativeAreaLevel3> | undefined;
        workingState: ResolvedWorkingState;
        countryOptions: CommonCountry[];
        administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
        administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
      }
    | undefined;
  readonly administrativeAreaLevel3ToDelete = signal<CommonAdministrativeAreaLevel3 | null>(null);

  // columns
  private readonly baseColumns = getAdministrativeAreaLevel3StandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<CommonAdministrativeAreaLevel3>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(AdministrativeAreaLevel3ListActionsCell, {
          inputs: {
            onRequestEdit: (administrativeAreaLevel3: CommonAdministrativeAreaLevel3) =>
              this.onEdit(administrativeAreaLevel3),
            onRequestDelete: (administrativeAreaLevel3: CommonAdministrativeAreaLevel3) =>
              this.onDelete(administrativeAreaLevel3),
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
  protected readonly countryFilterSource = useRelationFilterSource<CommonCountry>({
    listConfig: COUNTRY_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getCountryStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name}',
  });
  protected readonly administrativeAreaLevel1FilterSource =
    useRelationFilterSource<CommonAdministrativeAreaLevel1>({
      listConfig: ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getAdministrativeAreaLevel1StandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly administrativeAreaLevel2FilterSource =
    useRelationFilterSource<CommonAdministrativeAreaLevel2>({
      listConfig: ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getAdministrativeAreaLevel2StandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly relationFilterSources = {
    'country.name': this.countryFilterSource,
    'administrativeAreaLevel1.name': this.administrativeAreaLevel1FilterSource,
    'administrativeAreaLevel2.name': this.administrativeAreaLevel2FilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.AdministrativeAreasLevel3' },
  ]);
  private readonly list = useGraphqlList<CommonAdministrativeAreaLevel3>(
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<CommonAdministrativeAreaLevel3>({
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

  onEdit(administrativeAreaLevel3: CommonAdministrativeAreaLevel3) {
    this.router.navigate(['/common/administrative-area-level-3/edit', administrativeAreaLevel3.id]);
  }

  onDelete(administrativeAreaLevel3: CommonAdministrativeAreaLevel3) {
    this.administrativeAreaLevel3ToDelete.set(administrativeAreaLevel3);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const administrativeAreaLevel3 = this.administrativeAreaLevel3ToDelete();
    if (!administrativeAreaLevel3) return;

    try {
      await lastValueFrom(this.list.deleteById!(administrativeAreaLevel3.id));
      toast.success(
        `${this.transloco.translate('Deleted.F')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.administrativeAreaLevel3ToDelete.set(null);
    }
  }
}
