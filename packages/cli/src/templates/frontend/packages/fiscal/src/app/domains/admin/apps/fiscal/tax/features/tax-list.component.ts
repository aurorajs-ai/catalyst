/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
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
import { lucidePercent, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type CommonAdministrativeAreaLevel1,
  type CommonCountry,
  type FiscalTax,
  type FiscalTaxGroup,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getAdministrativeAreaLevel1StandaloneColumns } from '../../../common/administrative-area-level-1/administrative-area-level-1.columns';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../../common/administrative-area-level-1/data-access';
import { getCountryStandaloneColumns } from '../../../common/country/country.columns';
import { COUNTRY_LIST_CONFIG } from '../../../common/country/data-access';
import { TAX_GROUP_LIST_CONFIG } from '../../tax-group/data-access';
import { getTaxGroupStandaloneColumns } from '../../tax-group/tax-group.columns';
import { TAX_LIST_CONFIG } from '../data-access/tax.list-config';
import { getTaxStandaloneColumns } from '../tax.columns';
import { TaxListActionsCell } from './tax-list-actions-cell.component';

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
  providers: [provideIcons({ lucidePlus, lucidePercent }), provideTranslocoScope('fiscal')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'fiscal'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="fiscal.tax.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucidePercent"
            class="text-[1em]"
          />
          {{ t('fiscal.tax.Title') }}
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
            data-tour="fiscal.tax.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('New.M') }} {{ t('fiscal.tax.Tax') }}</span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="fiscal.tax.filter"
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
            filename="taxes"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('fiscal.tax.NoTaxesFound')"
        data-tour="fiscal.tax.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('fiscal.tax.Tax') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: taxToDelete()?.name }) }}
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
export default class TaxListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'fiscal.tax.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<FiscalTax> | undefined;
        workingState: ResolvedWorkingState;
        taxGroupOptions: FiscalTaxGroup[];
        countryOptions: CommonCountry[];
        administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
      }
    | undefined;
  readonly taxToDelete = signal<FiscalTax | null>(null);

  // columns
  private readonly baseColumns = getTaxStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<FiscalTax>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(TaxListActionsCell, {
          inputs: {
            onRequestEdit: (tax: FiscalTax) => this.onEdit(tax),
            onRequestDelete: (tax: FiscalTax) => this.onDelete(tax),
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
  protected readonly taxGroupFilterSource = useRelationFilterSource<FiscalTaxGroup>({
    listConfig: TAX_GROUP_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getTaxGroupStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name}',
  });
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
  protected readonly relationFilterSources = {
    'taxGroup.name': this.taxGroupFilterSource,
    'country.name': this.countryFilterSource,
    'administrativeAreaLevel1.name': this.administrativeAreaLevel1FilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Taxes' }]);
  private readonly list = useGraphqlList<FiscalTax>(TAX_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<FiscalTax>({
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

  onEdit(tax: FiscalTax) {
    this.router.navigate(['/fiscal/tax/edit', tax.id]);
  }

  onDelete(tax: FiscalTax) {
    this.taxToDelete.set(tax);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const tax = this.taxToDelete();
    if (!tax) return;

    try {
      await lastValueFrom(this.list.deleteById!(tax.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.taxToDelete.set(null);
    }
  }
}
