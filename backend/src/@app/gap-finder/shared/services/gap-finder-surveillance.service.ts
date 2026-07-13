import { GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { GapFinderUpdateDecisionByIdHandler } from '@app/gap-finder/decision';
import {
  evaluateKillCriteria,
  evaluatePriceRange,
  isEarningsNear,
  KillCriterionEntry,
  KillCriterionEvaluation,
  StudyMetrics,
  toFiniteNumber,
} from '@app/gap-finder/judgment';
import { GapFinderGetPositionsHandler } from '@app/gap-finder/position';
import { buildAssetId } from '@app/gap-finder/sources/domain';
import {
  GAP_FINDER_PROFILE_PROVIDER,
  ProfileProvider,
} from '@app/gap-finder/sources/infrastructure/ports';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import {
  GapFinderGetWatchlistItemsHandler,
  GapFinderUpdateWatchlistItemByIdHandler,
} from '@app/gap-finder/watchlist-item';
import { Inject, Injectable, Logger } from '@nestjs/common';

export interface SurveillanceRunResult {
  alerted: number;
  stamped: number;
  skippedTickers: number;
}

/**
 * Business logic of the daily surveillance cron (FR-22, design D4). Kept separate from the
 * `@Cron`-decorated scheduler so it stays unit-testable without the ts-jest/ESM decorator
 * limitation (project convention — calque `NorthwindShipmentSyncService`).
 *
 * Reuses the SAME pure evaluators as `SurveillanceSnapshotHandler` (design D3) — the live view
 * and this cron can never disagree. Per distinct ticker across BOTH WAITING watchlist items and
 * OPEN positions, this makes ONE `getProfile` call (FMP budget); on a source error, that ticker's
 * watchlist items AND positions are skipped entirely (no writes, honest warn log) and the run
 * continues for the rest.
 *
 * Writes, ALL via generated handlers (keeps `@ApplySchema` + auditing):
 * - `watchlist_item.status` WAITING → ALERTED when a trigger fires (range / measurable kill
 *   criterion / earnings within {@link EARNINGS_ALERT_WINDOW_DAYS}). The ONLY status transition
 *   this service ever makes — ALERTED/CONVERTED/ARCHIVED items are never touched (not even
 *   queried: only WAITING items are fetched).
 * - `decision.killCriteria[i].triggeredAt` stamped (idempotent — only when previously absent) on
 *   BOTH watchlist-item decisions AND open-position decisions: a kill criterion can fire for a
 *   position that's already been entered, and that must be recorded even though there's no
 *   watchlist transition to make for it (design "Alert does not act on the position").
 *
 * Never touches `decision.outcome`, never creates or closes a `position`/`position-event` — an
 * alert only reopens the decision for human judgment (FR-22).
 */
@Injectable()
export class GapFinderSurveillanceService {
  private readonly logger = new Logger(GapFinderSurveillanceService.name);

  constructor(
    private readonly getWatchlistItemsHandler: GapFinderGetWatchlistItemsHandler,
    private readonly updateWatchlistItemByIdHandler: GapFinderUpdateWatchlistItemByIdHandler,
    private readonly getPositionsHandler: GapFinderGetPositionsHandler,
    private readonly getStudiesHandler: GapFinderGetStudiesHandler,
    private readonly updateDecisionByIdHandler: GapFinderUpdateDecisionByIdHandler,
    @Inject(GAP_FINDER_PROFILE_PROVIDER)
    private readonly profileProvider: ProfileProvider,
  ) {}

  async run(): Promise<SurveillanceRunResult> {
    const waitingItems: any[] = await this.getWatchlistItemsHandler.main({
      where: { status: { eq: GapFinderWatchlistItemStatusEnum.WAITING } },
      relations: { decision: true, company: true },
    });

    const openPositions: any[] = await this.getPositionsHandler.main({
      where: { status: { eq: 'OPEN' } },
      relations: { decision: true, company: true },
    });

    const tickers = new Set<string>([
      ...waitingItems.map((item) => item.company?.ticker).filter((t): t is string => !!t),
      ...openPositions.map((position) => position.company?.ticker).filter((t): t is string => !!t),
    ]);

    let alerted = 0;
    let stamped = 0;
    let skippedTickers = 0;

    for (const ticker of tickers) {
      let quote: number | null;
      try {
        const profile = await this.profileProvider.getProfile(buildAssetId({ ticker }));
        quote = profile.price ?? null;
      } catch (error) {
        this.logger.warn(
          `Surveillance skipped ticker "${ticker}": source error (${(error as Error).name ?? 'unknown'}). No writes made for this ticker.`,
        );
        skippedTickers += 1;
        continue;
      }

      const itemsForTicker = waitingItems.filter((item) => item.company?.ticker === ticker);
      const positionsForTicker = openPositions.filter(
        (position) => position.company?.ticker === ticker,
      );

      for (const item of itemsForTicker) {
        const latestStudy = await this.resolveLatestStudy(item.companyId);
        const killEvaluations = evaluateKillCriteria(
          item.decision?.killCriteria,
          latestStudy,
          quote,
        );

        if (
          await this.stampTriggeredCriteria(
            item.decisionId,
            item.decision?.killCriteria,
            killEvaluations,
          )
        ) {
          stamped += 1;
        }

        // Read-boundary normalization: Drizzle returns `numeric` columns as STRINGS at runtime
        // (see judgment domain `to-finite-number.ts`) — normalize BEFORE evaluating.
        const range = evaluatePriceRange(
          toFiniteNumber(item.decision?.interestPriceLow),
          toFiniteNumber(item.decision?.interestPriceHigh),
          quote,
        );
        const earningsNear = isEarningsNear(item.nextEarnings, new Date());
        const triggered =
          (range?.inRange ?? false) ||
          killEvaluations.some((evaluation) => evaluation.status === 'TRIGGERED') ||
          earningsNear;

        if (triggered) {
          await this.updateWatchlistItemByIdHandler.main(
            { id: item.id, status: GapFinderWatchlistItemStatusEnum.ALERTED },
            undefined,
            undefined,
          );
          alerted += 1;
        }
      }

      for (const position of positionsForTicker) {
        const latestStudy = await this.resolveLatestStudy(position.companyId);
        const killEvaluations = evaluateKillCriteria(
          position.decision?.killCriteria,
          latestStudy,
          quote,
        );

        if (
          await this.stampTriggeredCriteria(
            position.decisionId,
            position.decision?.killCriteria,
            killEvaluations,
          )
        ) {
          stamped += 1;
        }
        // The position itself is NEVER written — only its decision's killCriteria may be stamped.
      }
    }

    return { alerted, stamped, skippedTickers };
  }

  private async resolveLatestStudy(companyId: string): Promise<StudyMetrics | null> {
    const studies = await this.getStudiesHandler.main({
      where: { companyId: { eq: companyId } },
      order: [{ field: 'studyDate', dir: 'desc' }],
      limit: 1,
    });

    const [latest] = studies;

    if (!latest) {
      return null;
    }

    // Plain-object conversion (NOT a type cast — HR-ACL-001), same technique as
    // `SurveillanceSnapshotHandler.resolveLatestStudy`.
    return JSON.parse(JSON.stringify(latest));
  }

  /**
   * Read-modify-write of the WHOLE `killCriteria` jsonb array (there is no partial jsonb update
   * on the generated CRUD, design D4): stamps `triggeredAt` on entries whose evaluation is
   * TRIGGERED and that don't already carry a `triggeredAt` (idempotent re-run). Returns whether a
   * write happened.
   */
  private async stampTriggeredCriteria(
    decisionId: string,
    killCriteria: KillCriterionEntry[] | null | undefined,
    evaluations: KillCriterionEvaluation[],
  ): Promise<boolean> {
    if (!killCriteria || killCriteria.length === 0) {
      return false;
    }

    let changed = false;
    const now = new Date().toISOString();

    const updated = killCriteria.map((entry, index) => {
      const evaluation = evaluations[index];
      if (evaluation?.status === 'TRIGGERED' && !entry.triggeredAt) {
        changed = true;
        return { ...entry, triggeredAt: now };
      }
      return entry;
    });

    if (!changed) {
      return false;
    }

    await this.updateDecisionByIdHandler.main(
      { id: decisionId, killCriteria: updated },
      undefined,
      undefined,
    );

    return true;
  }
}
