/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import {
  Component,
  computed,
  inject,
  Injector,
  input,
  output,
  runInInjectionContext,
  signal,
  viewChild,
  type OnInit,
} from '@angular/core';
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
import { lucideActivity, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningIssueType,
  type ProductionPlanningProcess,
  type ProductionPlanningProductionOrderPositionEvent,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
// #region AI customizations — finish action (T-244)
import { FinishEventFlowService } from '../../shared';
// #endregion
import { PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG } from '../data-access/production-order-position-event.list-config';
import {
  getProductionOrderPositionEventEmbedColumns,
  getProductionOrderPositionEventStandaloneColumns,
} from '../production-order-position-event.columns';
import { ProductionOrderPositionEventListActionsCell } from './production-order-position-event-list-actions-cell.component';

@Component({
  selector: 'au-production-order-position-event-list',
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
    provideIcons({ lucidePlus, lucideActivity }),
    provideTranslocoScope('production-planning'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      [class]="containerClass()"
    >
      <!-- #region AI customizations — embed mode (T-244): no page title, no "new" link -->
      @if (mode() === 'standalone') {
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideActivity"
              class="text-[1em]"
            />
            {{ t('production-planning.production-order-position-event.Title') }}
          </h1>
        </div>
      }
      <!-- #endregion -->

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
        />
        <div class="flex items-center gap-2">
          @if (mode() === 'standalone') {
            <a
              data-testid="new-event-link"
              hlmBtn
              size="sm"
              routerLink="new"
            >
              <ng-icon
                name="lucidePlus"
                class="sm:mr-1"
              />
              <span class="hidden sm:inline">
                {{ t('New.M') }}
                {{
                  t(
                    'production-planning.production-order-position-event.ProductionOrderPositionEvent'
                  )
                }}
              </span>
            </a>
          }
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
            filename="production-order-position-events"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="
          t(
            'production-planning.production-order-position-event.NoProductionOrderPositionEventsFound'
          )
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
              {{
                t(
                  'production-planning.production-order-position-event.ProductionOrderPositionEvent'
                )
              }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: productionOrderPositionEventToDelete()?.id }) }}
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
export default class ProductionOrderPositionEventListComponent implements OnInit {
  // #region AI customizations — embed mode (T-244), mirrors production-order-position-list.component.ts
  // inputs
  readonly mode = input<'standalone' | 'embed'>('standalone');
  readonly parentFilter = input<{ field: string; value: string } | null>(null);

  /** Hides the finish action: finishing emits `eventFinished`, which the host may not tolerate. */
  readonly finishDisabled = input<boolean>(false);

  /** Fires after an event of this list was finished through the finish flow. */
  readonly eventFinished = output<void>();
  // #endregion

  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  // #region AI customizations — embed mode (T-244): `useBreadcrumbs` needs an injection context
  private readonly injector = inject(Injector);
  // #endregion
  // #region AI customizations — finish action (T-244)
  private readonly finishEventFlow = inject(FinishEventFlowService);
  // #endregion

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = computed(() => listContainerClass(this.mode()));

  // state
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ProductionPlanningProductionOrderPositionEvent>;
        processOptions: ProductionPlanningProcess[];
        roomOptions: ProductionPlanningRoom[];
        equipmentOptions: ProductionPlanningEquipment[];
        issueTypeOptions: ProductionPlanningIssueType[];
      }
    | undefined;
  readonly productionOrderPositionEventToDelete =
    signal<ProductionPlanningProductionOrderPositionEvent | null>(null);

  // columns
  // #region AI customizations — embed mode (T-244): the column set is derived LAZILY because a
  // signal input still holds its default while field initializers run, so an eager `mode()` read
  // here would always yield the standalone columns.
  private readonly baseColumns = computed(() =>
    this.mode() === 'embed'
      ? getProductionOrderPositionEventEmbedColumns({ translator: this.transloco })
      : getProductionOrderPositionEventStandaloneColumns({ translator: this.transloco }),
  );
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns());
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns());
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns());
  private readonly searchColumns = computed(() => getSearchableColumnIds(this.baseColumns()));
  private readonly relations = computed(() => getRelationsNode(this.baseColumns()));
  protected readonly columns = computed<
    DataTableColumnDef<ProductionPlanningProductionOrderPositionEvent>[]
  >(() => [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(ProductionOrderPositionEventListActionsCell, {
          inputs: {
            // standalone only: the embedded dialog offers just the finish action
            ...(this.mode() === 'standalone'
              ? {
                  onRequestEdit: (
                    productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent,
                  ) => this.onEdit(productionOrderPositionEvent),
                  onRequestDelete: (
                    productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent,
                  ) => this.onDelete(productionOrderPositionEvent),
                }
              : {}),
            ...(this.finishDisabled()
              ? {}
              : {
                  onRequestFinish: (
                    productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent,
                  ) => this.onFinish(productionOrderPositionEvent),
                }),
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
    ...this.baseColumns(),
  ]);
  // #endregion

  // composables
  private readonly list = useGraphqlList<ProductionPlanningProductionOrderPositionEvent>(
    PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG,
  );
  protected readonly paginated =
    usePaginatedDataTable<ProductionPlanningProductionOrderPositionEvent>({
      paginate: (input) => this.list.paginate(input),
      columns: () => this.columns(),
      searchableColumnIds: () => this.searchColumns(),
      defaultPageSize: DEFAULT_PAGE_SIZE,
      // #region AI customizations — embed mode (T-244)
      constraint: () => {
        const pf = this.parentFilter();
        // Bare scalar equality is not valid DSL: the whitelist validator requires `{ eq: ... }`.
        return pf ? { [pf.field]: { eq: pf.value } } : null;
      },
      // #endregion
      relations: () => this.relations(),
    });

  // ─── methods ────────────────────────────────────────────────

  ngOnInit(): void {
    // #region AI customizations — observations hidden by default, shown from the column menu. Set
    // before the column toggle initializes, so it takes this as the default its reset restores.
    this.paginated.columnVisibility.set({ observations: false });
    // #endregion
    // #region AI customizations — embed mode (T-244): `mode()` is only meaningful from here on.
    // Breadcrumbs belong to the standalone page: an embedded list would overwrite the host page's
    // and, on destroy, clear them.
    if (this.mode() === 'embed') {
      // Chronological log of the lot: oldest event first. Setting the atom does not fire a fetch.
      this.paginated.sort.set([{ id: 'startAt', desc: false }]);
      // Embed mode has no route resolver — refetch on init.
      void this.paginated.refetch();
    } else {
      runInInjectionContext(this.injector, () =>
        useBreadcrumbs([{ translation: 'navigation.ProductionOrderPositionEvents' }]),
      );
      if (this.dataResolved?.pagination) this.paginated.seed(this.dataResolved.pagination);
    }
    // #endregion
  }

  onEdit(productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent) {
    this.router.navigate([
      '/production-planning/production-order-position-event/edit',
      productionOrderPositionEvent.id,
    ]);
  }

  onDelete(productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent) {
    this.productionOrderPositionEventToDelete.set(productionOrderPositionEvent);
    this.deleteDialog()?.open();
  }

  // #region AI customizations — finish action (T-244)
  /**
   * Runs the shared finish flow (weight when required -> reason -> mutation). A cancelled flow
   * completes without emitting, so only a real finish refetches and notifies the host.
   */
  onFinish(productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent) {
    this.finishEventFlow.start(productionOrderPositionEvent).subscribe({
      next: async () => {
        toast.success(
          this.transloco.translate('production-planning.production-order-position-event.Finished'),
        );
        await this.paginated.refetch();
        this.eventFinished.emit();
      },
      // error displayed by GRAPHQL_ERROR_HANDLER
      error: () => undefined,
    });
  }
  // #endregion

  async onConfirmDelete() {
    const productionOrderPositionEvent = this.productionOrderPositionEventToDelete();
    if (!productionOrderPositionEvent) return;

    try {
      await lastValueFrom(this.list.deleteById!(productionOrderPositionEvent.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.productionOrderPositionEventToDelete.set(null);
    }
  }
}
