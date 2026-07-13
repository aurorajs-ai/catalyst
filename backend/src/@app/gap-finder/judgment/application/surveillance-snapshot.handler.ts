import { GapFinderPositionEventKindEnum, GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { GapFinderGetPositionsHandler } from '@app/gap-finder/position';
import { buildAssetId } from '@app/gap-finder/sources/domain';
import {
  GAP_FINDER_PROFILE_PROVIDER,
  ProfileProvider,
} from '@app/gap-finder/sources/infrastructure/ports';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import { GapFinderGetWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import {
  computeLatentPnl,
  evaluateKillCriteria,
  evaluatePriceRange,
  isEarningsNear,
  toFiniteNumber,
} from '../domain/evaluators';
import {
  StudyMetrics,
  SurveillancePositionRow,
  SurveillanceSnapshot,
  SurveillanceWatchlistRow,
} from '../domain/judgment.types';

/**
 * `gapFinderSurveillanceSnapshot` (design D3): the READ side of the judgment flow. Composes
 * active watchlist entries (WAITING|ALERTED) and OPEN positions, resolves ONE live quote per
 * DISTINCT ticker (FMP budget), and evaluates each row with the SAME pure evaluators the daily
 * cron uses (`GapFinderSurveillanceService`) — the view and the scheduler can never disagree.
 * A source error on one ticker degrades ONLY that ticker's rows (`degraded: true`, quote/
 * evaluations null or UNMEASURABLE) without failing the whole query.
 */
@Injectable()
export class SurveillanceSnapshotHandler {
  constructor(
    private readonly getWatchlistItemsHandler: GapFinderGetWatchlistItemsHandler,
    private readonly getPositionsHandler: GapFinderGetPositionsHandler,
    private readonly getStudiesHandler: GapFinderGetStudiesHandler,
    @Inject(GAP_FINDER_PROFILE_PROVIDER)
    private readonly profileProvider: ProfileProvider,
  ) {}

  async main(handlerMeta?: HandlerMeta): Promise<SurveillanceSnapshot> {
    const [watchlistItems, positions] = await Promise.all([
      this.getWatchlistItemsHandler.main(
        {
          where: {
            status: {
              in: [
                GapFinderWatchlistItemStatusEnum.WAITING,
                GapFinderWatchlistItemStatusEnum.ALERTED,
              ],
            },
          },
          relations: { decision: true, company: true },
        },
        undefined,
        handlerMeta,
      ),
      this.getPositionsHandler.main(
        {
          where: { status: { eq: 'OPEN' } },
          relations: { decision: true, company: true, positionEvents: true },
        },
        undefined,
        handlerMeta,
      ),
    ]);

    const tickers = new Set<string>([
      ...watchlistItems.map((item) => item.company?.ticker).filter((t): t is string => !!t),
      ...positions.map((position) => position.company?.ticker).filter((t): t is string => !!t),
    ]);

    const { quotes, degradedTickers } = await this.resolveQuotes(tickers);

    const watchlist: SurveillanceWatchlistRow[] = await Promise.all(
      watchlistItems.map((item) =>
        this.buildWatchlistRow(item, quotes, degradedTickers, handlerMeta),
      ),
    );

    const positionRows: SurveillancePositionRow[] = await Promise.all(
      positions.map((position) =>
        this.buildPositionRow(position, quotes, degradedTickers, handlerMeta),
      ),
    );

    return { watchlist, positions: positionRows };
  }

  /** ONE `getProfile` call per distinct ticker (FMP budget, design D3 risk note). */
  private async resolveQuotes(
    tickers: Set<string>,
  ): Promise<{ quotes: Map<string, number | null>; degradedTickers: Set<string> }> {
    const quotes = new Map<string, number | null>();
    const degradedTickers = new Set<string>();

    await Promise.all(
      Array.from(tickers).map(async (ticker) => {
        try {
          const profile = await this.profileProvider.getProfile(buildAssetId({ ticker }));
          quotes.set(ticker, profile.price ?? null);
          if (profile.price === undefined || profile.price === null) {
            degradedTickers.add(ticker);
          }
        } catch {
          quotes.set(ticker, null);
          degradedTickers.add(ticker);
        }
      }),
    );

    return { quotes, degradedTickers };
  }

  private async resolveLatestStudy(
    companyId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<StudyMetrics | null> {
    const studies = await this.getStudiesHandler.main(
      {
        where: { companyId: { eq: companyId } },
        order: [{ field: 'studyDate', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      handlerMeta,
    );

    const [latest] = studies;

    if (!latest) {
      return null;
    }

    // Plain-object conversion (NOT a type cast — HR-ACL-001) so a dynamic `killCriteria[].metric`
    // key can index into it: calque `HubCreateAppHandler`'s `JSON.parse(JSON.stringify(...))`
    // plain-object normalization. `latest` stays the canonical `GapFinderStudy` from
    // `@api/graphql`; this only strips it down to a plain, string-keyed object at runtime.
    return JSON.parse(JSON.stringify(latest));
  }

  private async buildWatchlistRow(
    item: any,
    quotes: Map<string, number | null>,
    degradedTickers: Set<string>,
    handlerMeta?: HandlerMeta,
  ): Promise<SurveillanceWatchlistRow> {
    const ticker: string = item.company?.ticker;
    const quote = quotes.get(ticker) ?? null;
    const degraded = degradedTickers.has(ticker);
    const latestStudy = await this.resolveLatestStudy(item.companyId, handlerMeta);

    // Read-boundary normalization: Drizzle returns `numeric` columns as STRINGS at runtime
    // (see domain/evaluators/to-finite-number.ts) — normalize BEFORE evaluating/responding.
    const interestPriceLow = toFiniteNumber(item.decision?.interestPriceLow);
    const interestPriceHigh = toFiniteNumber(item.decision?.interestPriceHigh);

    return {
      watchlistItemId: item.id,
      status: item.status,
      createdAt: item.createdAt ?? null,
      nextEarnings: item.nextEarnings ?? null,
      notes: item.notes ?? null,
      company: { id: item.company?.id, ticker, name: item.company?.name ?? null },
      decision: {
        id: item.decision?.id,
        outcome: item.decision?.outcome,
        comment: item.decision?.comment,
        waitKind: item.decision?.waitKind ?? null,
        interestPriceLow,
        interestPriceHigh,
        ownThesis: item.decision?.ownThesis ?? null,
        killCriteria: item.decision?.killCriteria ?? null,
        priceAtDecision: toFiniteNumber(item.decision?.priceAtDecision) ?? 0,
      },
      quote,
      degraded,
      range: evaluatePriceRange(interestPriceLow, interestPriceHigh, quote),
      killCriteria: evaluateKillCriteria(item.decision?.killCriteria, latestStudy, quote),
      earningsNear: isEarningsNear(item.nextEarnings, new Date()),
    };
  }

  private async buildPositionRow(
    position: any,
    quotes: Map<string, number | null>,
    degradedTickers: Set<string>,
    handlerMeta?: HandlerMeta,
  ): Promise<SurveillancePositionRow> {
    const ticker: string = position.company?.ticker;
    const quote = quotes.get(ticker) ?? null;
    const degraded = degradedTickers.has(ticker);
    // Same latest-study resolution as the watchlist rows AND the cron (design D3 — the view and
    // the scheduler must never disagree): a study-metric kill criterion on an OPEN position
    // evaluates against the company's latest study, not blanket-UNMEASURABLE.
    const latestStudy = await this.resolveLatestStudy(position.companyId, handlerMeta);

    const entryEvent = (position.positionEvents ?? []).find(
      (event: any) => event?.kind === GapFinderPositionEventKindEnum.ENTRY,
    );

    // Read-boundary normalization (Drizzle `numeric` → string, see to-finite-number.ts). The
    // ENTRY event is guaranteed by the record flow; `?? 0` only guards legacy/hand-inserted rows.
    const entryPrice = toFiniteNumber(entryEvent?.price) ?? 0;
    const quantity = toFiniteNumber(entryEvent?.quantity) ?? 0;

    return {
      positionId: position.id,
      company: { id: position.company?.id, ticker, name: position.company?.name ?? null },
      decision: {
        id: position.decision?.id,
        outcome: position.decision?.outcome,
        comment: position.decision?.comment,
        killCriteria: position.decision?.killCriteria ?? null,
        priceAtDecision: toFiniteNumber(position.decision?.priceAtDecision) ?? 0,
      },
      entryPrice,
      quantity,
      quote,
      degraded,
      latentPnl: computeLatentPnl(entryPrice, quantity, quote),
      killCriteria: evaluateKillCriteria(position.decision?.killCriteria, latestStudy, quote),
    };
  }
}
