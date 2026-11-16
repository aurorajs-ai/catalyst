/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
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
import { ActivatedRoute } from '@angular/router';
import {
  buildSortOrder,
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
  StatusBadge,
  TableExport,
  TableFilters,
  TablePagination,
  TableSearch,
  useAggregateShell,
  useBreadcrumbs,
  useGraphqlGet,
  usePaginatedDataTable,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideReceiptText } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports, HlmDialogService } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningOperatorAccount,
  type ProductionPlanningProductionOrderPosition,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
// #region AI customizations — close batch action (T-194)
import { Apollo } from 'apollo-angular';
// #endregion
import { lastValueFrom } from 'rxjs';
// #region AI customizations — barrel imports for the room/equipment option sources (HR-BARRELS-001)
import { EQUIPMENT_LIST_CONFIG } from '../../equipment';
import { ROOM_LIST_CONFIG } from '../../room';
// #endregion
// #region AI customizations — events dialog (T-244)
import {
  ProductionOrderPositionEventsDialog,
  type ProductionOrderPositionEventsDialogContext,
} from '../../production-order-position-event';
// #endregion
// #region AI customizations — dialog-options loading decisions (design.md D12, review findings 2/4)
import {
  dialogOptionsFor,
  shouldLoadDialogOptions,
} from '../data-access/production-order-position.derive';
// #endregion
// #region AI customizations — operator options catalog (add-position-operator-selector, design.md D2, D4)
import { operatorAccountOptions } from '../data-access/production-order-position.derive';
// #endregion
import { PRODUCTION_ORDER_POSITION_DETAIL_CONFIG } from '../data-access/production-order-position.detail-config';
// #region AI customizations — close batch action (T-194) + operator options catalog (design.md D1)
import {
  getOperatorAccountsForProductionOrderPositionQuery,
  mutateCloseProductionOrderPositionById,
} from '../data-access/production-order-position.graphql';
// #endregion
import { PRODUCTION_ORDER_POSITION_LIST_CONFIG } from '../data-access/production-order-position.list-config';
// #region AI customizations — position identity in the dialog header (mirrors header-detail.component.ts)
import { PRODUCTION_ORDER_STATUS_COLORS } from '../../shared';
// #endregion
import {
  getProductionOrderPositionEmbedColumns,
  getProductionOrderPositionStandaloneColumns,
} from '../production-order-position.columns';
import { ProductionOrderPositionEventsCell } from './production-order-position-events-cell.component';
import { ProductionOrderPositionFormEmbedComponent } from './production-order-position-form-embed.component';
import { ProductionOrderPositionFormComponent } from './production-order-position-form.component';
import { ProductionOrderPositionListActionsCell } from './production-order-position-list-actions-cell.component';

// #region AI customizations — events dialog (T-244)
// explicit width: the overlay pane shrinks to content, so a max-width alone never widens it
const EVENTS_DIALOG_CLASS = 'max-h-[90vh] w-[90vw] overflow-y-auto sm:max-w-none';
// #endregion

@Component({
  selector: 'au-production-order-position-list',
  imports: [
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
    HlmDialogImports,
    HlmSpinnerImports,
    StatusBadge,
    ProductionOrderPositionFormComponent,
    ProductionOrderPositionFormEmbedComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideReceiptText }),
    provideTranslocoScope('production-planning'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      [class]="containerClass()"
    >
      @if (mode() === 'standalone') {
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideReceiptText"
              class="text-[1em]"
            />
            {{ t('production-planning.production-order-position.Title') }}
          </h1>
        </div>
      }

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
        />
        <div class="flex items-center gap-2">
          <button
            data-testid="new-position-button"
            [disabled]="positionActionsDisabled()"
            hlmBtn
            size="sm"
            data-tour="production-planning.production-order-position.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }}
              {{ t('production-planning.production-order-position.ProductionOrderPosition') }}
            </span>
          </button>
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
            filename="production-order-positions"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="
          t('production-planning.production-order-position.NoProductionOrderPositionsFound')
        "
        [surface]="surface()"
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
          class="max-h-[90vh] w-[min(92vw,72rem)] overflow-y-auto sm:max-w-none"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('production-planning.production-order-position.ProductionOrderPosition') }}
            </h3>
            <p hlmDialogDescription>
              {{
                t(
                  'production-planning.production-order-position.ProductionOrderPositionDetailsDescription'
                )
              }}
            </p>
            <!-- #region AI customizations — position identity, shown only in edit mode (mirrors production-order-header-detail.component.ts) -->
            @if (dialogMode() === 'edit' && dialogInitial(); as current) {
              <div class="flex items-center gap-2">
                @if (current.code) {
                  <span class="truncate font-mono text-sm font-medium">{{ current.code }}</span>
                }
                <au-status-badge
                  [status]="current.status"
                  [colors]="statusColors"
                  prefix="production-planning.production-order-position.Status"
                />
              </div>
            }
            <!-- #endregion -->
          </hlm-dialog-header>
          @if (mode() === 'embed') {
            <au-production-order-position-form-embed
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [parentValue]="parentFilter()?.value ?? ''"
              [roomOptions]="roomOptionsForDialog()"
              [equipmentOptions]="equipmentOptionsForDialog()"
              [operatorOptions]="operatorOptionsForDialog()"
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
                form="production-order-position-form-embed"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          } @else {
            <au-production-order-position-form
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [roomOptions]="roomOptionsForDialog()"
              [equipmentOptions]="equipmentOptionsForDialog()"
              [operatorOptions]="operatorOptionsForDialog()"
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
                form="production-order-position-form"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          }
        </hlm-dialog-content>
      </hlm-dialog>

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog #deleteAlertDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }}
              {{ t('production-planning.production-order-position.ProductionOrderPosition') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: productionOrderPositionToDelete()?.code }) }}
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

      <!-- #region AI customizations — close batch confirmation dialog (T-194), mirrors the delete dialog above -->
      <hlm-alert-dialog #closeAlertDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('production-planning.production-order-position.CloseBatch') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('production-planning.production-order-position.CloseBatchConfirmation') }}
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
              (click)="onConfirmClose(); ctx.close()"
            >
              {{ t('production-planning.production-order-position.CloseBatch') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
      <!-- #endregion AI customizations -->
    </div>
  `,
})
export default class ProductionOrderPositionListComponent implements OnInit {
  // inputs
  readonly mode = input<'standalone' | 'embed'>('standalone');
  readonly parentFilter = input<{ field: string; value: string } | null>(null);
  readonly surface = input<'background' | 'card' | 'popover' | 'muted'>('background');
  // #region AI customizations — production center propagation (design.md D5)
  readonly productionCenterId = input<string | null>(null);
  // #endregion
  // #region AI customizations — position actions disabled while unsaved header edits exist
  // (T-194 close batch; generalized in T-197 to Edit, Delete and New): forwarded to the actions
  // cell to disable Edit, Delete and Close, and applied locally to the "New position" toolbar
  // button, because ANY successful mutation now refreshes the header (`positionsChanged` below),
  // and that refresh resets the header form's `linkedSignal` model, which would discard unsaved
  // edits. Default `false` (permissive) — the only current host
  // (`production-order-header-detail.component.ts`) opts in explicitly.
  readonly positionActionsDisabled = input<boolean>(false);
  // #endregion

  // #region AI customizations — tells the embedding campaign detail that a position was created,
  // edited, deleted or closed (T-194 introduced this for close only; T-197 generalized it to every
  // successful position mutation): several header fields (`totalWeight`, `totalProcessedWeight`,
  // `totalDuration`) are accumulated from position-level data
  // (cliter/production-planning/production-order-header.module.yaml), and a close may additionally
  // cascade the header status to DONE
  readonly positionsChanged = output<void>();
  // #endregion

  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);
  // #region AI customizations — close batch action (T-194)
  private readonly apollo = inject(Apollo);
  // #endregion
  // #region AI customizations — events dialog (T-244)
  private readonly dialogService = inject(HlmDialogService);
  // `useBreadcrumbs` runs from `ngOnInit` (standalone only), which needs an injection context
  private readonly injector = inject(Injector);
  // #endregion

  // widgets
  private readonly deleteDialog = viewChild<HlmAlertDialog>('deleteAlertDialog');
  // #region AI customizations — close batch action (T-194)
  private readonly closeDialog = viewChild<HlmAlertDialog>('closeAlertDialog');
  // #endregion

  // layout
  protected readonly containerClass = computed(() => listContainerClass(this.mode()));

  // state
  readonly productionOrderPositionToDelete =
    signal<ProductionPlanningProductionOrderPosition | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<ProductionPlanningProductionOrderPosition | null>(null);
  // #region AI customizations — close batch action (T-194)
  readonly positionToClose = signal<ProductionPlanningProductionOrderPosition | null>(null);
  protected readonly closing = signal(false);
  // #endregion
  // #region AI customizations — position identity in the dialog header
  protected readonly statusColors = PRODUCTION_ORDER_STATUS_COLORS;
  // #endregion

  // columns
  // #region AI customizations — the column set is derived LAZILY (T-244): a signal input still
  // holds its default while field initializers run, so an eager `mode()` read here would always
  // yield the standalone columns, even for `mode="embed"`. The events column is completed here
  // because opening the dialog is an action of this list.
  private readonly baseColumns = computed(() =>
    this.mode() === 'embed'
      ? getProductionOrderPositionEmbedColumns({ translator: this.transloco }).map((column) =>
          column.id === 'events'
            ? {
                ...column,
                cell: () =>
                  flexRenderComponent(ProductionOrderPositionEventsCell, {
                    inputs: {
                      onRequestOpen: (
                        productionOrderPosition: ProductionPlanningProductionOrderPosition,
                      ) => this.onOpenEvents(productionOrderPosition),
                    },
                  }),
              }
            : column,
        )
      : getProductionOrderPositionStandaloneColumns({ translator: this.transloco }),
  );
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns());
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns());
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns());
  private readonly searchColumns = computed(() => getSearchableColumnIds(this.baseColumns()));
  private readonly relations = computed(() => getRelationsNode(this.baseColumns()));
  protected readonly columns = computed<
    DataTableColumnDef<ProductionPlanningProductionOrderPosition>[]
  >(() => [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(ProductionOrderPositionListActionsCell, {
          inputs: {
            onRequestEdit: (productionOrderPosition: ProductionPlanningProductionOrderPosition) =>
              this.onEdit(productionOrderPosition),
            onRequestDelete: (productionOrderPosition: ProductionPlanningProductionOrderPosition) =>
              this.onDelete(productionOrderPosition),
            // #region AI customizations — close batch action (T-194)
            onRequestClose: (productionOrderPosition: ProductionPlanningProductionOrderPosition) =>
              this.onClose(productionOrderPosition),
            // Forwarded as a FUNCTION, not the boolean value itself — the cell reads this
            // signal inside ITS OWN template (`isActionsDisabled()()`), so Angular's reactive
            // graph marks it dirty directly when `positionActionsDisabled` changes, independent
            // of whether flexRender re-invokes this `cell()` factory.
            isActionsDisabled: () => this.positionActionsDisabled(),
            // #endregion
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
  readonly shell = useAggregateShell<ProductionPlanningProductionOrderPosition>({
    listConfig: PRODUCTION_ORDER_POSITION_LIST_CONFIG,
    detailConfig: PRODUCTION_ORDER_POSITION_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<ProductionPlanningProductionOrderPosition>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: () => this.columns(),
    searchableColumnIds: () => this.searchColumns(),
    defaultPageSize: DEFAULT_PAGE_SIZE,
    constraint: () => {
      const pf = this.parentFilter();
      // Bare scalar equality is not valid DSL: the whitelist validator requires
      // the `{ eq: ... }` leaf.
      return pf ? { [pf.field]: { eq: pf.value } } : null;
    },
    relations: () => this.relations(),
  });

  // #region AI customizations — resource-assignment selectors (design.md D1, D2, D5)
  // resolvedCenterId cascades two sources: the embed input (real usage path) and the
  // standalone dialog's own loaded campaign relation (edit mode only, D5).
  protected readonly resolvedCenterId = computed(
    () =>
      this.productionCenterId() ??
      this.dialogInitial()?.productionOrderHeader?.productionCenterId ??
      null,
  );
  protected readonly roomOptionsFetch = useGraphqlGet<ProductionPlanningRoom>(
    ROOM_LIST_CONFIG.queryGet,
    ROOM_LIST_CONFIG.getKey,
  );
  protected readonly equipmentOptionsFetch = useGraphqlGet<ProductionPlanningEquipment>(
    EQUIPMENT_LIST_CONFIG.queryGet,
    EQUIPMENT_LIST_CONFIG.getKey,
  );
  // Options actually offered to the dialog: `[]` whenever the center cannot be resolved, even if
  // a PRIOR center's fetch left `items` populated (review finding 2 — `loadDialogOptions()`
  // early-returns on a null center without firing a fetch, so nothing would otherwise clear the
  // previous center's catalog).
  protected readonly roomOptionsForDialog = computed(() =>
    dialogOptionsFor({ centerId: this.resolvedCenterId(), items: this.roomOptionsFetch.items() }),
  );
  protected readonly equipmentOptionsForDialog = computed(() =>
    dialogOptionsFor({
      centerId: this.resolvedCenterId(),
      items: this.equipmentOptionsFetch.items(),
    }),
  );
  // Center of the last successful catalog load (review finding 4 — reopening the dialog for the
  // SAME center must not refetch). Reset to `null` whenever the center becomes unresolvable: once
  // it is unknown we can no longer vouch for the freshness of what was last loaded, so the next
  // resolvable center — even if it is the same one as before — gets a real fetch again.
  private readonly lastLoadedDialogOptionsCenterId = signal<string | null>(null);

  // One query per catalog per dialog opening for a NEW center (D1) — no refetch when the center
  // did not change (finding 4); the room -> combination cascade is resolved in memory downstream.
  private loadDialogOptions(): void {
    const centerId = this.resolvedCenterId();
    if (centerId == null) {
      this.lastLoadedDialogOptionsCenterId.set(null);
      return;
    }
    if (
      !shouldLoadDialogOptions({
        centerId,
        lastLoadedCenterId: this.lastLoadedDialogOptionsCenterId(),
      })
    ) {
      return;
    }
    this.lastLoadedDialogOptionsCenterId.set(centerId);
    this.roomOptionsFetch
      .get({
        query: {
          where: { productionCenterId: { eq: centerId } },
          order: buildSortOrder([{ id: 'name', desc: false }]),
        },
      })
      .subscribe();
    this.equipmentOptionsFetch
      .get({
        query: {
          where: { productionCenterId: { eq: centerId } },
          order: buildSortOrder([{ id: 'name', desc: false }]),
        },
        constraint: { relations: { processes: true, equipmentFormats: true } },
      })
      .subscribe();
  }
  // #endregion

  // #region AI customizations — operator accounts catalog (add-position-operator-selector,
  // design.md D2): global, NOT scoped by production center, loaded once per session and reused —
  // unlike rooms/equipment above, which are re-fetched per center.
  protected readonly operatorAccountsFetch = useGraphqlGet<ProductionPlanningOperatorAccount>(
    getOperatorAccountsForProductionOrderPositionQuery,
    'productionPlanningGetOperatorAccountsProductionOrderPosition',
  );
  protected readonly operatorOptionsForDialog = computed(() =>
    operatorAccountOptions(this.operatorAccountsFetch.items()),
  );
  private readonly operatorAccountsLoaded = signal(false);

  // Set BEFORE subscribing on purpose (design.md D2): two quick dialog openings must not fire two
  // queries. No center parameterization — the operator catalog does not depend on it. Reset on
  // error (review finding 1) — otherwise a single failed fetch blanks the catalog for the rest of
  // the component's lifetime, since the once-flag would never allow a retry on a later open.
  private loadOperatorAccounts(): void {
    if (this.operatorAccountsLoaded()) return;
    this.operatorAccountsLoaded.set(true);
    this.operatorAccountsFetch.get().subscribe({
      error: () => this.operatorAccountsLoaded.set(false),
    });
  }
  // #endregion

  // ─── methods ────────────────────────────────────────────────

  ngOnInit(): void {
    // Embed mode has no route resolver — refetch on init.
    if (this.mode() === 'embed') {
      void this.paginated.refetch();
    } else {
      // #region AI customizations — standalone-only setup (T-244): `mode()` is only meaningful
      // from `ngOnInit` on. An embedded list must not seed from the host route's data, nor set
      // breadcrumbs (it would overwrite the host page's and, on destroy, clear them).
      runInInjectionContext(this.injector, () =>
        useBreadcrumbs([{ translation: 'navigation.ProductionOrderPositions' }]),
      );
      const seed = this.route.snapshot.data['pagination'] as
        DataTableData<ProductionPlanningProductionOrderPosition> | undefined;
      if (seed) this.paginated.seed(seed);
      // #endregion
    }
  }

  // #region AI customizations — events dialog (T-244)
  /**
   * Opens the events of a lot. A finish inside the dialog changes the lot (its status/totals
   * cascade on the backend) and, through it, the campaign header: refresh the lots (badge and
   * color) and tell the embedding campaign detail, exactly like any other position mutation.
   */
  onOpenEvents(productionOrderPosition: ProductionPlanningProductionOrderPosition) {
    const context: ProductionOrderPositionEventsDialogContext = {
      positionId: productionOrderPosition.id,
      positionCode: productionOrderPosition.code ?? '',
      // Finishing refreshes the campaign header (`positionsChanged`), which discards its unsaved
      // edits: while those exist the dialog is read-only. Read once, at open time.
      finishDisabled: this.positionActionsDisabled(),
      onEventFinished: () => void this.onEventsChanged(),
    };
    this.dialogService.open(ProductionOrderPositionEventsDialog, {
      contentClass: EVENTS_DIALOG_CLASS,
      context,
    });
  }

  private async onEventsChanged() {
    await this.paginated.refetch();
    this.positionsChanged.emit();
  }
  // #endregion

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
    // #region AI customizations — load room/equipment options when a center is known (design.md D5)
    this.loadDialogOptions();
    // #endregion
    // #region AI customizations — load the operator catalog (add-position-operator-selector, design.md D2)
    this.loadOperatorAccounts();
    // #endregion
  }

  async onEdit(productionOrderPosition: ProductionPlanningProductionOrderPosition) {
    // #region AI customizations — relation constraints are required for GraphQL field selection
    // alone does NOT trigger eager-loading (skill catalyst-field-schema, references/query-statement.md):
    // `productionOrderHeader` resolves the standalone form's center (design.md D5.2), and `accounts`
    // hydrates the operator selector in edit mode (add-position-operator-selector, design.md D3) —
    // without either entry here that relation comes back `null` even though the fragment selects it.
    const obj = await this.shell.fetchForEdit(productionOrderPosition.id, {
      constraint: { relations: { productionOrderHeader: true, accounts: true } },
    });
    // #endregion
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
    // #region AI customizations — load room/equipment options when a center is known (design.md D5)
    this.loadDialogOptions();
    // #endregion
    // #region AI customizations — load the operator catalog (add-position-operator-selector, design.md D2)
    this.loadOperatorAccounts();
    // #endregion
  }

  async onDialogSave(value: ProductionPlanningProductionOrderPosition) {
    try {
      await this.shell.save(value, this.dialogMode());
      const verb = this.dialogMode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.dialogOpen.set(false);
      await this.paginated.refetch();
      // #region AI customizations — positionsChanged generalization (T-197): the header refreshes
      // after every successful mutation, not only close (see the field doc comment above)
      this.positionsChanged.emit();
      // #endregion
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onDelete(productionOrderPosition: ProductionPlanningProductionOrderPosition) {
    this.productionOrderPositionToDelete.set(productionOrderPosition);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const productionOrderPosition = this.productionOrderPositionToDelete();
    if (!productionOrderPosition) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(productionOrderPosition.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
      // #region AI customizations — positionsChanged generalization (T-197): the header refreshes
      // after every successful mutation, not only close (see the field doc comment above)
      this.positionsChanged.emit();
      // #endregion
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.productionOrderPositionToDelete.set(null);
    }
  }

  // #region AI customizations — close batch action (T-194)
  onClose(productionOrderPosition: ProductionPlanningProductionOrderPosition) {
    this.positionToClose.set(productionOrderPosition);
    this.closeDialog()?.open();
  }

  async onConfirmClose() {
    const productionOrderPosition = this.positionToClose();
    if (!productionOrderPosition || this.closing()) return;

    this.closing.set(true);
    try {
      await mutateCloseProductionOrderPositionById(this.apollo, productionOrderPosition.id);
      toast.success(
        this.transloco.translate('production-planning.production-order-position.BatchClosed'),
      );
      await this.paginated.refetch();
      // the header may have cascaded to DONE — tell the embedding campaign detail to refresh
      this.positionsChanged.emit();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.closing.set(false);
      this.positionToClose.set(null);
    }
  }
  // #endregion
}
