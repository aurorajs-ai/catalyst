import { GapFinderGetDecisionsHandler } from '@app/gap-finder/decision';
import { GapFinderGetPositionsHandler } from '@app/gap-finder/position';
import { GapFinderGetWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import {
  computeHitRateByVerdict,
  computeOmissionCostByCategory,
  computePositionsPnl,
  computePostSaleReturn,
  computeWaitEfficacy,
  toFiniteNumber,
} from '../domain/evaluators';
import type { HitRateBucket } from '../domain/evaluators/hit-rate-by-verdict';
import type { OmissionCostBucket } from '../domain/evaluators/omission-cost';
import type { PositionsPnlResult } from '../domain/evaluators/positions-pnl';
import type { PostSaleReturnResult } from '../domain/evaluators/post-sale-return';
import type { WaitEfficacyResult } from '../domain/evaluators/wait-efficacy';

export interface PostMortemResult {
  omissionCostByCategory: OmissionCostBucket[];
  waitEfficacy: WaitEfficacyResult;
  positionsPnl: PositionsPnlResult;
  postSaleReturn: PostSaleReturnResult;
  hitRateByVerdict: HitRateBucket[];
}

/** Finds the 12-month `decision-review` row (if matured) and normalizes its `assetReturnPct`. */
function assetReturnPct12m(decisionReviews: any[] | undefined): number | null {
  const review = (decisionReviews ?? []).find((r: any) => r.horizonMonths === 12);
  return review ? toFiniteNumber(review.assetReturnPct) : null;
}

/**
 * Earliest `decision-review` row computed AFTER `closedAt` (a measurement taken post-sale, design
 * D5 "retorno post-venta") — sorted by `horizonMonths` so the FIRST post-sale horizon wins.
 * Returns `null` (sin-dato) if no matured review exists after the close.
 */
function firstPostSaleAssetReturnPct(
  decisionReviews: any[] | undefined,
  closedAt: string | null | undefined,
): number | null {
  if (!closedAt) return null;

  const closedAtMs = new Date(closedAt).getTime();
  const candidates = (decisionReviews ?? [])
    .filter((r: any) => r.computedAt && new Date(r.computedAt).getTime() > closedAtMs)
    .sort((a: any, b: any) => a.horizonMonths - b.horizonMonths);

  const first = candidates[0];
  return first ? toFiniteNumber(first.assetReturnPct) : null;
}

/**
 * `gapFinderPostMortem` (design D5): the READ side of the post-mortem — composes decisions,
 * watchlist-items, and closed positions, and delegates ALL math to the pure evaluators (shared
 * with the shadow cron via `assetReturnPct`, never re-derived here). Never calls the live source —
 * it reads rows the shadow cron already computed.
 */
@Injectable()
export class PostMortemHandler {
  constructor(
    private readonly getDecisionsHandler: GapFinderGetDecisionsHandler,
    private readonly getWatchlistItemsHandler: GapFinderGetWatchlistItemsHandler,
    private readonly getPositionsHandler: GapFinderGetPositionsHandler,
  ) {}

  async main(handlerMeta?: HandlerMeta): Promise<PostMortemResult> {
    const [decisions, watchlistItems, closedPositions] = await Promise.all([
      this.getDecisionsHandler.main(
        { relations: { decisionReviews: true, study: true } },
        undefined,
        handlerMeta,
      ),
      this.getWatchlistItemsHandler.main({}, undefined, handlerMeta),
      this.getPositionsHandler.main(
        {
          where: { status: { eq: 'CLOSED' } },
          relations: { decision: { relations: { decisionReviews: true } } },
        },
        undefined,
        handlerMeta,
      ),
    ]);

    const omissionCostByCategory = computeOmissionCostByCategory(
      (decisions as any[])
        .filter((d) => d.outcome === 'DISCARD')
        .map((d) => ({
          discardCategory: d.discardCategory,
          assetReturnPct12m: assetReturnPct12m(d.decisionReviews),
        })),
    );

    const hitRateByVerdict = computeHitRateByVerdict(
      (decisions as any[])
        .filter((d) => d.outcome === 'ENTER' && d.study?.verdict)
        .map((d) => ({
          verdict: d.study.verdict,
          assetReturnPct12m: assetReturnPct12m(d.decisionReviews),
        })),
    );

    const waitEfficacy = computeWaitEfficacy(
      (watchlistItems as any[]).map((item) => ({ status: item.status })),
    );

    const positionsPnl = computePositionsPnl(
      (closedPositions as any[]).map((p) => ({
        exitReason: p.exitReason,
        realizedPnl: p.realizedPnl,
        realizedPnlPct: p.realizedPnlPct,
      })),
    );

    const postSaleReturn = computePostSaleReturn(
      (closedPositions as any[]).map((p) => ({
        realizedPnlPct: toFiniteNumber(p.realizedPnlPct),
        assetReturnPctAfterSale: firstPostSaleAssetReturnPct(
          p.decision?.decisionReviews,
          p.closedAt,
        ),
      })),
    );

    return { omissionCostByCategory, waitEfficacy, positionsPnl, postSaleReturn, hitRateByVerdict };
  }
}
