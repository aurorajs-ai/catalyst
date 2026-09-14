/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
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
import { lucidePlayCircle, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type BillerBillingRun } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getBillingRunStandaloneColumns } from '../billing-run.columns';
import { BILLING_RUN_LIST_CONFIG } from '../data-access/billing-run.list-config';
import { BillingRunListActionsCell } from './billing-run-list-actions-cell.component';
// #region customizations
import { DestroyRef, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrentAccountService } from '@aurora';
import { interval } from 'rxjs';
import { BillingRunControlService } from '../data-access/billing-run-control.service';
import {
  BILLING_RUN_POLLING_FAILURE_BUDGET,
  BILLING_RUN_POLLING_INTERVAL_MS,
} from '../data-access/use-billing-run-polling';
import { BillingRunLaunchPanelComponent } from './billing-run-launch-panel.component';
import { isPollingActive, resolveRunToCancel } from '../data-access/billing-run.derive';
// #endregion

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
    // #region customizations
    BillingRunLaunchPanelComponent,
    // #endregion
  ],
  providers: [provideIcons({ lucidePlus, lucidePlayCircle }), provideTranslocoScope('biller')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'biller'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between gap-4">
        <!-- #region customizations -->
        <div>
          <!-- #endregion -->
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucidePlayCircle"
              class="text-[1em]"
            />
            {{ t('biller.billing-run.Title') }}
          </h1>
          <!-- #region customizations -->
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('biller.billing-run.ListSubtitle') }}
          </p>
        </div>
        <!-- #endregion -->
      </div>

      <!-- #region customizations -->
      <!-- Control plane: pick a month, pick a cycle, launch it — or delete the month (PRD CN-8) -->
      <au-billing-run-launch-panel
        [cycles]="cycles()"
        [cyclesFailed]="cyclesFailed()"
        [launching]="launching()"
        (launch)="onLaunch($event)"
        (deleteMonth)="onRequestDeleteMonth($event)"
      />
      <!-- #endregion -->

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
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('biller.billing-run.BillingRun') }}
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
            filename="billing-runs"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('biller.billing-run.NoBillingRunsFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('biller.billing-run.BillingRun') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: billingRunToDelete()?.period }) }}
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

      <!-- #region customizations -->
      <!-- Month-deletion confirmation: names the period and cycle and states the deletion is physical -->
      <hlm-alert-dialog #deleteMonthDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{
                t('biller.billing-run.DeleteMonthTitle', {
                  period: periodToDelete(),
                  cycle: cycleToDelete(),
                })
              }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                t('biller.billing-run.DeleteMonthConfirmation', {
                  period: periodToDelete(),
                  cycle: cycleToDelete(),
                })
              }}
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="onDismissDeleteMonth(); ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              hlmAlertDialogAction
              (click)="onConfirmDeleteMonth(); ctx.close()"
            >
              {{ t('Delete') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
      <!-- #endregion -->
    </div>
  `,
})
export default class BillingRunListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  readonly billingRunToDelete = signal<BillerBillingRun | null>(null);

  // #region customizations
  private readonly control = inject(BillingRunControlService);
  private readonly account = inject(CurrentAccountService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly deleteMonthDialog = viewChild<HlmAlertDialog>('deleteMonthDialog');

  /**
   * The active cycles of the cycle master, raw (id + code): the launch mutation needs the id, the
   * panel and the confirmation dialog need the code. `null` until the master is actually read, so
   * the panel can tell an EMPTY master from an unread one and never claim the first when it means
   * the second.
   */
  private readonly cycleOptions = signal<{ id: string; code: string }[] | null>(null);
  /** The codes the launch panel's dropdown is filled from — see `cycleOptions` above. */
  protected readonly cycles = computed(() => this.cycleOptions()?.map((o) => o.code) ?? null);
  /** True once the cycles read was refused; the panel says so instead of blaming the master. */
  protected readonly cyclesFailed = signal(false);
  /** True while a launch awaits its answer, so a second press cannot double-launch. */
  protected readonly launching = signal(false);
  /** The period and cycle the confirmation dialog is naming, and the run they resolved to. */
  protected readonly periodToDelete = signal<string | null>(null);
  protected readonly cycleToDelete = signal<string | null>(null);
  private readonly runToCancel = signal<string | null>(null);
  // #endregion

  // columns
  private readonly baseColumns = getBillingRunStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<BillerBillingRun>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(BillingRunListActionsCell, {
          inputs: {
            onRequestEdit: (billingRun: BillerBillingRun) => this.onEdit(billingRun),
            onRequestDelete: (billingRun: BillerBillingRun) => this.onDelete(billingRun),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.BillingRuns' }]);
  private readonly list = useGraphqlList<BillerBillingRun>(BILLING_RUN_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<BillerBillingRun>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    relations: () => this.relations,
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as
      DataTableData<BillerBillingRun> | undefined;
    if (seed) this.paginated.seed(seed);

    // #region customizations
    // The cycle master is only read for an operator who can actually act on it — launch OR delete,
    // both now resolve through a cycle — a control that would fail is not offered, and neither is
    // the request that fills it.
    //
    // The permission has to be WAITED FOR, not merely asked. `hasPermission` answers false until
    // the account load settles, that load is fired asynchronously and this route carries no
    // permission guard to serialise it. A plain constructor check therefore races an HTTP round
    // trip, and losing the race is silent and permanent: the read never happens, `cycles` stays
    // unknown for the visit, and the panel — whose own gate IS reactive — renders the launch
    // controls with no cycle to pick. The effect destroys itself the moment it has an answer, so
    // this reads once per screen, exactly as before.
    const awaitPermissions = effect(() => {
      if (!this.account.permissionsLoaded()) return;

      // Read FIRST, destroy LAST. Destroying an effect from inside its own run does not stop that
      // run, and every signal read after the destroy re-registers the dead node as a live consumer
      // of the account service — which is app-scoped, so it would retain this component, its view
      // and its DOM for the rest of the session, one per visit.
      const mayActOnCycle =
        this.account.hasPermission('biller.billingRun.launch') ||
        this.account.hasPermission('biller.billingRun.cancel');
      awaitPermissions.destroy();
      if (!mayActOnCycle) return;

      this.control
        .getActiveCycles()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          // An empty list is a read master with no cycle; a failure leaves `cycles` UNKNOWN, so the
          // screen cannot claim the master is empty when it never managed to read it.
          next: (cycles) => this.cycleOptions.set(cycles),
          error: () => {
            // The message itself is the shared pipeline's. What matters here is that the panel can
            // tell a REFUSED read from one still in flight, and claim neither as an empty master.
            this.cyclesFailed.set(true);
          },
        });
    });

    // Any read that landed clears the failure streak, whichever call site issued it.
    effect(() => {
      this.paginated.data();
      this.consecutivePollFailures = 0;
    });

    // Shared tick: while the visible page still holds a run that can advance, re-run the SAME
    // paginate call the table already uses, so the operator watches the state badge and the
    // counters move without leaving the screen. One request per tick, no new document.
    //
    // The budget is not decoration. The table's refetch RE-THROWS, and the rows a failed tick
    // leaves behind still read as in flight, so an unbounded tick against a downed API re-reads
    // forever — an error toast and an unhandled rejection every three seconds, with nothing able
    // to stop it. The run screen's own poll carries the same budget for the same reason.
    interval(BILLING_RUN_POLLING_INTERVAL_MS)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (document.hidden || !this.hasRunInFlight()) return;
        if (this.consecutivePollFailures >= BILLING_RUN_POLLING_FAILURE_BUDGET) return;

        this.paginated.refetch().catch(() => {
          // The message itself is the shared error pipeline's; this only stops the bleeding.
          this.consecutivePollFailures += 1;
        });
      });
    // #endregion
  }

  // #region customizations
  private readonly hasRunInFlight = computed(() =>
    this.paginated.data().rows.some((row) => isPollingActive(row.state)),
  );
  /**
   * Consecutive failed ticks of the list poll; the budget above reads it.
   *
   * "Consecutive" has to survive the budget being spent, and the tick's own success handler cannot
   * do that — once the budget stops the tick, nothing inside it runs again. So the counter is
   * cleared by any read that ACTUALLY LANDED, whoever issued it: a tick, a search, a sort, a page
   * change, a launch, a deletion. A blip therefore costs three ticks, not the rest of the visit.
   */
  private consecutivePollFailures = 0;
  // #endregion

  // ─── methods ────────────────────────────────────────────────

  onEdit(billingRun: BillerBillingRun) {
    this.router.navigate(['/biller/billing-run/edit', billingRun.id]);
  }

  onDelete(billingRun: BillerBillingRun) {
    this.billingRunToDelete.set(billingRun);
    this.deleteDialog()?.open();
  }

  // #region customizations
  /**
   * Launches exactly the period and cycle the controls hold. The panel offers the cycle's CODE
   * (the operator's vocabulary); the mutation itself takes the cycle's id, resolved here from the
   * same read that filled the panel. A refusal (the period is already billed, or a run is already
   * in progress for it) reaches the operator through the shared error pipeline; this screen adds no
   * second message and leaves the controls as the operator set them.
   */
  async onLaunch(request: { period: string; cycle: string }): Promise<void> {
    this.launching.set(true);

    const cycleId =
      this.cycleOptions()?.find((option) => option.code === request.cycle)?.id ?? request.cycle;

    try {
      await lastValueFrom(this.control.launch(request.period, cycleId));
      toast.success(this.transloco.translate('biller.billing-run.LaunchRequested'));
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.launching.set(false);
    }
  }

  /**
   * Resolves the pair through the run that holds its reservation BEFORE asking anything, and lets
   * `resolveRunToCancel` decide what that run means (design D8 — the decision is pure and tested;
   * this method only renders it). Nothing to delete means nothing is sent.
   */
  async onRequestDeleteMonth(request: { period: string; cycle: string }): Promise<void> {
    this.periodToDelete.set(null);
    this.cycleToDelete.set(null);
    this.runToCancel.set(null);

    try {
      const run = await lastValueFrom(
        this.control.findReservingRun(request.period, request.cycle),
      );
      const runId = resolveRunToCancel(run);

      if (!runId) {
        toast.info(
          this.transloco.translate('biller.billing-run.NothingToDelete', {
            period: request.period,
            cycle: request.cycle,
          }),
        );
        return;
      }

      this.periodToDelete.set(request.period);
      this.cycleToDelete.set(request.cycle);
      this.runToCancel.set(runId);
      this.deleteMonthDialog()?.open();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onDismissDeleteMonth(): void {
    this.periodToDelete.set(null);
    this.cycleToDelete.set(null);
    this.runToCancel.set(null);
  }

  async onConfirmDeleteMonth(): Promise<void> {
    const runId = this.runToCancel();
    if (!runId) return;

    try {
      await lastValueFrom(this.control.cancel(runId));
      toast.success(this.transloco.translate('biller.billing-run.MonthDeleted'));
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.periodToDelete.set(null);
      this.cycleToDelete.set(null);
      this.runToCancel.set(null);
    }
  }
  // #endregion

  async onConfirmDelete() {
    const billingRun = this.billingRunToDelete();
    if (!billingRun) return;

    try {
      await lastValueFrom(this.list.deleteById!(billingRun.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.billingRunToDelete.set(null);
    }
  }
}
