/**
 * V5 · Decisiones y watchlist (add-gap-finder-decisions-watchlist, design D7,
 * `design_handoff_valuation_gap_finder/README.md` §V5). Composes the workbench foundations —
 * `WorkbenchPageHeader`, `WorkbenchPageShell` (5 states), `WorkbenchCard` — around three zones:
 *
 * 1. DecisionFlow (with `:studyId` context from the route resolver; a hint replaces it on the
 *    bare route — design D1),
 * 2. Watchlist card grid (`auto-fit minmax(300px,1fr)`), and
 * 3. Open-positions table (client-side `useStaticDataTable` over the snapshot — the whole
 *    dataset is already in memory, so `usePaginatedDataTable`'s server paging would be a lie)
 *    with the inline ExitReasonPicker close panel.
 *
 * The page OWNS the translated strings and the derives (design D7); every child is a dumb
 * renderer. ALL evaluation arrives pre-computed in `gapFinderSurveillanceSnapshot` (design D3 —
 * the SAME pure evaluators the daily cron uses); the derives here only map to presentation.
 * State mapping (spec): loading / error / empty (bare route only) / degraded (any degraded
 * snapshot row) / normal.
 */
import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  DataTable,
  listContainerClass,
  useBreadcrumbs,
  useGraphqlUpdate,
  useStaticDataTable,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideListChecks } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import {
  GapFinderStudyVerdictEnum,
  type GapFinderRecordDecisionInput,
  type GapFinderStudy,
  type GapFinderSurveillancePositionRow,
  type GapFinderSurveillanceSnapshot,
  type GapFinderSurveillanceWatchlistRow,
  type GapFinderWatchlistItemStatusEnum,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { updateByIdMutation as updateWatchlistItemByIdMutation } from '../../../watchlist-item';
import {
  closePosition,
  fetchSurveillanceSnapshot,
  recordDecision,
} from '../../data-access/decisions.graphql';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';
import { WorkbenchCard } from '../../ui/workbench-card/workbench-card.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import {
  WorkbenchPageShell,
  type WorkbenchState,
} from '../../ui/workbench-page-shell/workbench-page-shell.component';
import {
  DecisionFlow,
  type DecisionFlowContext,
  type DecisionFlowPayload,
} from './decision-flow.component';
import {
  deriveDaysWaiting,
  deriveDecisionsState,
  deriveLatentPnlTone,
  deriveRangeBadge,
  deriveRangeMarkerPct,
} from './decisions.derive';
import { ExitReasonPicker, type ClosePositionPayload } from './exit-reason-picker.component';
import { PositionsActionsCell } from './positions-actions-cell.component';
import { getPositionsColumns, type PositionRowVm } from './positions.columns';
import { WatchlistCard, type WatchlistCardVm } from './watchlist-card.component';

const EMPTY_SNAPSHOT: GapFinderSurveillanceSnapshot = { watchlist: [], positions: [] };

const VERDICT_KEY: Record<GapFinderStudyVerdictEnum, string> = {
  [GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED]: 'VerdictHighlyOvervalued',
  [GapFinderStudyVerdictEnum.OVERVALUED]: 'VerdictOvervalued',
  [GapFinderStudyVerdictEnum.FAIRLY_VALUED]: 'VerdictFairlyValued',
  [GapFinderStudyVerdictEnum.UNDERVALUED]: 'VerdictUndervalued',
  [GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED]: 'VerdictHighlyUndervalued',
};

@Component({
  selector: 'au-decisions-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
    WorkbenchPageShell,
    WorkbenchCard,
    DecisionFlow,
    WatchlistCard,
    ExitReasonPicker,
    DataTable,
  ],
  providers: [provideIcons({ lucideListChecks }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.decisions.Title')"
        [subtitle]="t('gap-finder.decisions.Subtitle')"
        icon="lucideListChecks"
      />

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [healthLinkLabel]="t('gap-finder.workbench.SystemHealthLink')"
        [healthUrl]="'/gap-finder/workbench/health'"
        [emptyTitle]="t('gap-finder.decisions.EmptyTitle')"
        [emptyDescription]="t('gap-finder.decisions.EmptyDescription')"
        [emptyActionLabel]="t('gap-finder.decisions.EmptyAction')"
        [degradedMessage]="t('gap-finder.decisions.DegradedMessage')"
        (retry)="refreshSnapshot()"
        (emptyAction)="goToReports()"
      >
        <!-- 1 · DecisionFlow (study-anchored) or the bare-route hint -->
        <au-workbench-card [heading]="t('gap-finder.decisions.FlowTitle')">
          @if (study(); as s) {
            <au-decision-flow
              [context]="flowContext()"
              [submitting]="submitting()"
              (confirmDecision)="onConfirmDecision($event)"
            />
          } @else {
            <p
              data-testid="flow-hint"
              class="text-muted-foreground text-sm"
            >
              {{ t('gap-finder.decisions.FlowHint') }}
            </p>
          }
        </au-workbench-card>

        <!-- 2 · Watchlist grid -->
        <div class="mt-6">
          <au-workbench-card [heading]="t('gap-finder.decisions.WatchlistTitle')">
            @if (watchlistVms().length > 0) {
              <div
                class="grid gap-3"
                style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr))"
              >
                @for (vm of watchlistVms(); track vm.watchlistItemId) {
                  <au-watchlist-card
                    [vm]="vm"
                    [labels]="cardLabels()"
                    [killStatusLabels]="killStatusLabels()"
                    (archive)="onArchiveWatch($event)"
                  />
                }
              </div>
            } @else {
              <p class="text-muted-foreground text-sm">
                {{ t('gap-finder.decisions.NoWatchlist') }}
              </p>
            }
          </au-workbench-card>
        </div>

        <!-- 3 · Open positions -->
        <div class="mt-6">
          <au-workbench-card [heading]="t('gap-finder.decisions.PositionsTitle')">
            <au-data-table
              [table]="positionsTable.table"
              [emptyMessage]="t('gap-finder.decisions.NoPositions')"
            />

            @if (positionToClose(); as row) {
              <div class="border-border mt-3 rounded-lg border p-4">
                <au-exit-reason-picker
                  [ticker]="row.ticker"
                  [submitting]="submitting()"
                  (confirmClose)="onConfirmClose($event)"
                  (cancelClose)="onCancelClose()"
                />
              </div>
            }
          </au-workbench-card>
        </div>
      </au-workbench-page-shell>
    </div>
  `,
})
export default class DecisionsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.DecisionsWatchlist' },
  ]);

  /** Study context from the route resolver (`decisions/:studyId`) — null on the bare route. */
  readonly study = signal<GapFinderStudy | null>(
    (this.route.snapshot.data['study'] as GapFinderStudy | null | undefined) ?? null,
  );

  private readonly snapshot = signal<GapFinderSurveillanceSnapshot>(EMPTY_SNAPSHOT);
  private readonly fetching = signal(true); // the snapshot loads on construct
  private readonly hasFetchError = signal(false);
  protected readonly submitting = signal(false);
  protected readonly positionToClose = signal<PositionRowVm | null>(null);

  // archive uses the GENERATED watchlist-item update mutation (design D6 — no new endpoint)
  private readonly watchlistUpdate = useGraphqlUpdate(updateWatchlistItemByIdMutation);

  readonly state = computed<WorkbenchState>(() =>
    deriveDecisionsState({
      refetching: this.fetching(),
      fetchError: this.hasFetchError(),
      watchlist: this.snapshot().watchlist,
      positions: this.snapshot().positions,
      hasStudyContext: this.study() !== null,
    }),
  );

  /** Pre-formatted context strings for the DecisionFlow header (design D7). */
  readonly flowContext = computed<DecisionFlowContext | null>(() => {
    const study = this.study();
    if (!study) return null;

    const noData = this.transloco.translate('gap-finder.workbench.NoData');
    const currency = study.company?.reportingCurrency ?? '';
    const quote = this.liveQuoteFor(study.companyId);

    return {
      ticker: study.company?.ticker ?? '',
      reportDate: study.studyDate ? String(study.studyDate).slice(0, 10) : noData,
      verdict: study.verdict
        ? this.transloco.translate(`gap-finder.report.${VERDICT_KEY[study.verdict]}`)
        : noData,
      fairValueBase:
        study.fairValueBase != null
          ? `${formatEsNumber(Number(study.fairValueBase), 2)} ${currency}`.trim()
          : noData,
      livePrice: quote !== null ? `${formatEsNumber(quote, 2)} ${currency}`.trim() : noData,
    };
  });

  readonly watchlistVms = computed<WatchlistCardVm[]>(() =>
    this.snapshot().watchlist.map((row) => this.toWatchlistVm(row)),
  );

  readonly positionVms = computed<PositionRowVm[]>(() =>
    this.snapshot().positions.map((row) => this.toPositionVm(row)),
  );

  protected readonly cardLabels = computed(() => ({
    inRange: this.tr('InRange'),
    outOfRange: this.tr('OutOfRange'),
    noData: this.transloco.translate('gap-finder.workbench.NoData'),
    earningsNear: this.tr('EarningsNear'),
    range: this.tr('Range'),
    distance: this.tr('Distance'),
    noKillCriteria: this.tr('NoKillCriteria'),
    archive: this.tr('Archive'),
  }));

  protected readonly killStatusLabels = computed<Record<string, string>>(() => ({
    OK: this.tr('KillStatus.OK'),
    TRIGGERED: this.tr('KillStatus.TRIGGERED'),
    MANUAL: this.tr('KillStatus.MANUAL'),
    UNMEASURABLE: this.tr('KillStatus.UNMEASURABLE'),
  }));

  // positions table — client-side (the snapshot is already fully in memory)
  private readonly positionsBaseColumns = getPositionsColumns({
    labels: () => ({
      ticker: this.tr('ColumnTicker'),
      entry: this.tr('ColumnEntry'),
      current: this.tr('ColumnCurrent'),
      latentPnl: this.tr('ColumnLatentPnl'),
      killCriteria: this.tr('ColumnKillCriteria'),
      noData: this.transloco.translate('gap-finder.workbench.NoData'),
    }),
  });
  protected readonly positionsColumns: DataTableColumnDef<PositionRowVm>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(PositionsActionsCell, {
          inputs: {
            onRequestClose: (row: PositionRowVm) => this.onRequestClose(row),
          },
        }),
    },
    ...this.positionsBaseColumns,
  ];
  protected readonly positionsTable = useStaticDataTable<PositionRowVm>({
    rows: () => this.positionVms(),
    columns: this.positionsColumns,
    getRowId: (row) => row.positionId,
  });

  constructor() {
    this.refreshSnapshot();
  }

  // ─── actions ────────────────────────────────────────────────

  refreshSnapshot(): void {
    this.fetching.set(true);
    this.hasFetchError.set(false);

    runInInjectionContext(this.injector, () => fetchSurveillanceSnapshot()).subscribe({
      next: (snapshot) => {
        this.snapshot.set(snapshot);
        this.fetching.set(false);
      },
      error: () => {
        this.hasFetchError.set(true);
        this.fetching.set(false);
      },
    });
  }

  async onConfirmDecision(payload: DecisionFlowPayload): Promise<void> {
    const study = this.study();
    if (!study) return;

    const input: GapFinderRecordDecisionInput = {
      ...payload,
      studyId: study.id,
      companyId: study.companyId,
    };

    this.submitting.set(true);
    try {
      await lastValueFrom(runInInjectionContext(this.injector, () => recordDecision(input)));
      toast.success(this.tr('DecisionRecorded'));
      this.refreshSnapshot();
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER (global toast)
    } finally {
      this.submitting.set(false);
    }
  }

  onRequestClose(row: PositionRowVm): void {
    this.positionToClose.set(row);
  }

  onCancelClose(): void {
    this.positionToClose.set(null);
  }

  async onConfirmClose(payload: ClosePositionPayload): Promise<void> {
    const row = this.positionToClose();
    if (!row) return;

    this.submitting.set(true);
    try {
      await lastValueFrom(
        runInInjectionContext(this.injector, () =>
          closePosition({
            positionId: row.positionId,
            // Date-only (YYYY-MM-DD) — `eventDate`/`closedAt` are schema `date` columns, not
            // datetimes; a full ISO string fails the backend FieldSchema date validation
            // (judgment-day fix F3). Matches the ENTER precedent, `record-enter.handler.ts`.
            eventDate: new Date().toISOString().slice(0, 10),
            exitPrice: payload.exitPrice,
            exitReason: payload.exitReason,
            exitKillCriterion: payload.exitKillCriterion,
          }),
        ),
      );
      toast.success(this.tr('PositionClosed'));
      this.positionToClose.set(null);
      this.refreshSnapshot();
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER
    } finally {
      this.submitting.set(false);
    }
  }

  /** «Archivar» uses the GENERATED watchlist-item update mutation (design D6 — no new endpoint). */
  async onArchiveWatch(watchlistItemId: string): Promise<void> {
    try {
      await lastValueFrom(
        this.watchlistUpdate.update({
          id: watchlistItemId,
          status: 'ARCHIVED' as GapFinderWatchlistItemStatusEnum,
        }),
      );
      toast.success(this.tr('Archived'));
      this.refreshSnapshot();
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER
    }
  }

  goToReports(): void {
    void this.router.navigate(['/gap-finder/workbench/report']);
  }

  // ─── derives (the page owns them — design D7) ──────────────

  private liveQuoteFor(companyId: string): number | null {
    const snapshot = this.snapshot();
    const match =
      snapshot.watchlist.find((row) => row.company.id === companyId) ??
      snapshot.positions.find((row) => row.company.id === companyId);
    return match?.quote ?? null;
  }

  private toWatchlistVm(row: GapFinderSurveillanceWatchlistRow): WatchlistCardVm {
    const noData = this.transloco.translate('gap-finder.workbench.NoData');
    const days = deriveDaysWaiting(row.createdAt ?? null, new Date());
    const low = row.decision.interestPriceLow ?? null;
    const high = row.decision.interestPriceHigh ?? null;

    return {
      watchlistItemId: row.watchlistItemId,
      ticker: row.company.ticker,
      companyName: row.company.name ?? null,
      daysWaitingLabel:
        days !== null ? this.tr('DaysWaiting', { days: formatEsNumber(days, 0) }) : noData,
      badge: deriveRangeBadge(row.range ?? null),
      rangeLabel:
        low !== null && high !== null
          ? `${formatEsNumber(low, 2)} – ${formatEsNumber(high, 2)}`
          : null,
      distanceLabel:
        row.range && !row.range.inRange ? `${formatEsNumber(row.range.distancePct, 1)} %` : null,
      markerPct: deriveRangeMarkerPct(low, high, row.quote),
      quoteLabel: row.quote != null ? formatEsNumber(row.quote, 2) : null,
      killCriteria: row.killCriteria,
      earningsNear: row.earningsNear,
      degraded: row.degraded,
    };
  }

  private toPositionVm(row: GapFinderSurveillancePositionRow): PositionRowVm {
    const pnl = row.latentPnl ?? null;
    const triggered = row.killCriteria.filter((e) => e.status === 'TRIGGERED').length;
    const evaluable = row.killCriteria.length;

    return {
      positionId: row.positionId,
      ticker: row.company.ticker,
      companyName: row.company.name ?? null,
      entryLabel: `${formatEsNumber(row.entryPrice, 2)} × ${formatEsNumber(row.quantity, 0)}`,
      currentLabel: row.quote != null ? formatEsNumber(row.quote, 2) : null,
      pnlPctLabel:
        pnl !== null
          ? `${pnl.latentPnlPct > 0 ? '+' : ''}${formatEsNumber(pnl.latentPnlPct, 2)} %`
          : null,
      pnlAbsLabel:
        pnl !== null ? `${pnl.latentPnl > 0 ? '+' : ''}${formatEsNumber(pnl.latentPnl, 2)}` : null,
      pnlTone: deriveLatentPnlTone(pnl?.latentPnlPct ?? null),
      killSummaryLabel:
        evaluable === 0
          ? this.tr('NoKillCriteria')
          : this.tr('KillSummary', { triggered: `${triggered}`, total: `${evaluable}` }),
      killTriggeredCount: triggered,
      degraded: row.degraded,
      raw: row,
    };
  }

  private tr(key: string, params?: Record<string, unknown>): string {
    return this.transloco.translate(`gap-finder.decisions.${key}`, params);
  }
}
