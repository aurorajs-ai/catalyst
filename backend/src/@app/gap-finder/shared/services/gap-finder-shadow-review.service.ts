import { GapFinderGetDecisionsHandler } from '@app/gap-finder/decision';
import { GapFinderCreateDecisionReviewHandler } from '@app/gap-finder/decision-review';
import {
  computeAssetReturnPct,
  computeHorizonMaturity,
  HORIZON_MATURITY_STATUS,
} from '@app/gap-finder/judgment';
import { buildAssetId } from '@app/gap-finder/sources/domain';
import {
  GAP_FINDER_PROFILE_PROVIDER,
  ProfileProvider,
} from '@app/gap-finder/sources/infrastructure/ports';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';

/** Horizons the shadow tracks (decision-review.aurora.yaml: 6/12/24 months, ADR-012). */
const SHADOW_REVIEW_HORIZONS_MONTHS = [6, 12, 24] as const;

export interface ShadowReviewRunResult {
  computed: number;
  skippedTickers: number;
  skippedNotMatured: number;
  skippedAlreadyPresent: number;
}

/**
 * Business logic of the weekly shadow-review cron (FR-24, design D1/D2/D4 of
 * add-gap-finder-postmortem-review). Kept separate from the `@Cron`-decorated scheduler so it
 * stays unit-testable without the ts-jest/ESM decorator limitation (project convention — calque
 * `GapFinderSurveillanceService`).
 *
 * Loads ALL active decisions with `company` (for the ticker) and `decisionReviews` (to know which
 * horizons already have a row — idempotency, design D1). Groups by ticker; ONE `getProfile` call
 * per DISTINCT ticker (FMP budget). For each decision × horizon in {6, 12, 24}: skips if a review
 * already exists (idempotent), skips if the horizon has not matured yet or is a MISSED horizon
 * (permanent sin-dato, design D1 — today's live price would measure a DIFFERENT horizon), and
 * otherwise writes ONE `decision-review` row via the generated create handler with the REAL
 * return from `priceAtDecision` to today's live price. Benchmarks/alpha/`rangeReached` are ALWAYS
 * `null` (design D3 — no TR-index source exists yet).
 *
 * Universal coverage (design D2): iterates every active decision regardless of `outcome` — a
 * DISCARD is the raw material of the omission-cost metric, a CLOSED position's decision still
 * gets tracked (the shadow measures "what if you had held", independent of the real exit).
 *
 * Honest failure: a source error (`SourceDownError`/`SourceRateLimitedError`/`SourceNotFoundError`)
 * on one ticker skips ONLY that ticker's decisions (warn log, no writes) — the run continues for
 * the rest. Never touches `decision.outcome`, watchlist items, or positions — only reads
 * `decision` and writes `decision-review`.
 */
@Injectable()
export class GapFinderShadowReviewService {
  private readonly logger = new Logger(GapFinderShadowReviewService.name);

  constructor(
    private readonly getDecisionsHandler: GapFinderGetDecisionsHandler,
    private readonly createDecisionReviewHandler: GapFinderCreateDecisionReviewHandler,
    @Inject(GAP_FINDER_PROFILE_PROVIDER)
    private readonly profileProvider: ProfileProvider,
  ) {}

  async run(handlerMeta?: HandlerMeta): Promise<ShadowReviewRunResult> {
    const decisions: any[] = await this.getDecisionsHandler.main(
      { relations: { company: true, decisionReviews: true } },
      undefined,
      handlerMeta,
    );

    const tickers = new Set<string>(
      decisions.map((decision) => decision.company?.ticker).filter((t): t is string => !!t),
    );

    let computed = 0;
    let skippedTickers = 0;
    let skippedNotMatured = 0;
    let skippedAlreadyPresent = 0;
    const today = new Date();

    for (const ticker of tickers) {
      let quote: number | null;
      try {
        const profile = await this.profileProvider.getProfile(buildAssetId({ ticker }));
        quote = profile.price ?? null;
      } catch (error) {
        this.logger.warn(
          `Shadow review skipped ticker "${ticker}": source error (${(error as Error).name ?? 'unknown'}). No writes made for this ticker.`,
        );
        skippedTickers += 1;
        continue;
      }

      if (quote === null) {
        skippedTickers += 1;
        continue;
      }

      const decisionsForTicker = decisions.filter(
        (decision) => decision.company?.ticker === ticker,
      );

      for (const decision of decisionsForTicker) {
        const existingHorizons = new Set<number>(
          (decision.decisionReviews ?? []).map((review: any) => review.horizonMonths),
        );

        for (const horizonMonths of SHADOW_REVIEW_HORIZONS_MONTHS) {
          if (existingHorizons.has(horizonMonths)) {
            skippedAlreadyPresent += 1;
            continue;
          }

          const { status } = computeHorizonMaturity(decision.createdAt, horizonMonths, today);

          if (status !== HORIZON_MATURITY_STATUS.IN_WINDOW) {
            skippedNotMatured += 1;
            continue;
          }

          const assetReturnPct = computeAssetReturnPct(decision.priceAtDecision, quote);

          await this.createDecisionReviewHandler.main(
            {
              id: uuid(),
              decisionId: decision.id,
              horizonMonths,
              assetReturnPct,
              sectorReturnPct: null,
              marketReturnPct: null,
              alphaVsSectorPct: null,
              alphaVsMarketPct: null,
              rangeReached: null,
              computedAt: today.toISOString(),
            },
            handlerMeta,
          );
          computed += 1;
        }
      }
    }

    return { computed, skippedTickers, skippedNotMatured, skippedAlreadyPresent };
  }
}
