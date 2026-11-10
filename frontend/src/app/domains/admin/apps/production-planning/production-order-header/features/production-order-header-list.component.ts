/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ColumnToggle,
  DataTable,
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
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideReceipt } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type ProductionPlanningProduct,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningProductionOrderHeader,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { Apollo } from 'apollo-angular';
import { lastValueFrom } from 'rxjs';
import { mutateProvisionProductionOrderHeaderById } from '../data-access/production-order-header.graphql';
import { PRODUCTION_ORDER_HEADER_LIST_CONFIG } from '../data-access/production-order-header.list-config';
import { getProductionOrderHeaderStandaloneColumns } from '../production-order-header.columns';
import { ProductionOrderHeaderListActionsCell } from './production-order-header-list-actions-cell.component';

@Component({
  imports: [
    RouterLink,
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmAlertDialogImports,
    HlmButtonImports,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideReceipt }),
    provideTranslocoScope('production-planning'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideReceipt"
            class="text-[1em]"
          />
          {{ t('production-planning.production-order-header.Title') }}
        </h1>
      </div>

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
        />
        <div class="flex items-center gap-2">
          <a
            hlmBtn
            size="sm"
            data-tour="production-planning.production-order-header.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }}
              {{ t('production-planning.production-order-header.ProductionOrderHeader') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            [table]="paginated.table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="paginated.table"
            [columns]="exportableColumns()"
            filename="production-order-headers"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="
          t('production-planning.production-order-header.NoProductionOrderHeadersFound')
        "
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }}
              {{ t('production-planning.production-order-header.ProductionOrderHeader') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: productionOrderHeaderToDelete()?.code }) }}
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

      <!-- #region customizations — provision confirmation dialog (BR-PROD-HEADER-008) -->
      <hlm-alert-dialog #provisionDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('production-planning.production-order-header.Provision') }}
              {{ t('production-planning.production-order-header.ProductionOrderHeader') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                t('production-planning.production-order-header.ProvisionConfirmation', {
                  name: productionOrderHeaderToProvision()?.code,
                })
              }}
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
              (click)="onConfirmProvision(); ctx.close()"
            >
              {{ t('production-planning.production-order-header.Provision') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
      <!-- #endregion customizations -->
    </div>
  `,
})
export default class ProductionOrderHeaderListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly apollo = inject(Apollo);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ProductionPlanningProductionOrderHeader>;
        productionCenterOptions: ProductionPlanningProductionCenter[];
        productOptions: ProductionPlanningProduct[];
      }
    | undefined;
  readonly productionOrderHeaderToDelete = signal<ProductionPlanningProductionOrderHeader | null>(
    null,
  );
  // #region customizations — provision confirmation state (BR-PROD-HEADER-008)
  readonly productionOrderHeaderToProvision =
    signal<ProductionPlanningProductionOrderHeader | null>(null);
  // #endregion customizations

  // columns
  private readonly baseColumns = getProductionOrderHeaderStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ProductionPlanningProductionOrderHeader>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(ProductionOrderHeaderListActionsCell, {
          inputs: {
            onRequestEdit: (productionOrderHeader: ProductionPlanningProductionOrderHeader) =>
              this.onEdit(productionOrderHeader),
            onRequestDelete: (productionOrderHeader: ProductionPlanningProductionOrderHeader) =>
              this.onDelete(productionOrderHeader),
            onRequestProvision: (productionOrderHeader: ProductionPlanningProductionOrderHeader) =>
              this.onProvision(productionOrderHeader),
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
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ProductionOrderHeaders' },
  ]);
  private readonly list = useGraphqlList<ProductionPlanningProductionOrderHeader>(
    PRODUCTION_ORDER_HEADER_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<ProductionPlanningProductionOrderHeader>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    relations: () => this.relations,
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(productionOrderHeader: ProductionPlanningProductionOrderHeader) {
    this.router.navigate([
      '/production-planning/production-order-header/edit',
      productionOrderHeader.id,
    ]);
  }

  onDelete(productionOrderHeader: ProductionPlanningProductionOrderHeader) {
    this.productionOrderHeaderToDelete.set(productionOrderHeader);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const productionOrderHeader = this.productionOrderHeaderToDelete();
    if (!productionOrderHeader) return;

    try {
      await lastValueFrom(this.list.deleteById!(productionOrderHeader.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.productionOrderHeaderToDelete.set(null);
    }
  }

  // #region customizations — provision action (BR-PROD-HEADER-008); no dedicated composable
  // exists for this one-off mutation, so it goes through the escape-hatch fetcher directly
  private readonly provisioning = signal(false);
  private readonly provisionDialog = viewChild('provisionDialog', { read: HlmAlertDialog });

  onProvision(productionOrderHeader: ProductionPlanningProductionOrderHeader) {
    this.productionOrderHeaderToProvision.set(productionOrderHeader);
    this.provisionDialog()?.open();
  }

  async onConfirmProvision() {
    const productionOrderHeader = this.productionOrderHeaderToProvision();
    if (!productionOrderHeader || this.provisioning()) return;

    this.provisioning.set(true);
    try {
      await mutateProvisionProductionOrderHeaderById(this.apollo, productionOrderHeader.id);
      toast.success(
        this.transloco.translate(
          'production-planning.production-order-header.ProductionOrderHeaderProvisioned',
        ),
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.provisioning.set(false);
      this.productionOrderHeaderToProvision.set(null);
    }
  }
  // #endregion customizations
}
