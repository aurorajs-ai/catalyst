import { GapFinderGetHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Injectable } from '@nestjs/common';

/** The three realized-return horizons the walk-forward runner writes per `backtest-result` row. */
export interface RealizedReturnHorizons {
  fwdReturn6M: number | null;
  fwdReturn12M: number | null;
  fwdReturn24M: number | null;
}

const HORIZON_MONTHS = {
  SIX: 6,
  TWELVE: 12,
  TWENTY_FOUR: 24,
} as const;

/**
 * Maximum number of calendar days a forward price row's `priceDate` may lag behind the target
 * horizon date and still count as covering that horizon. 7 days is enough to bridge a weekend or
 * a short holiday cluster in a daily price series — the next available trading-day row after a
 * long weekend or a single-day market holiday lands well inside this window. It is also tight
 * enough that a series which has genuinely stopped before the horizon (delisted, acquired, or
 * simply outside the ingested backfill window) fails the check and correctly reports "no
 * coverage" instead of silently reusing an older, unrelated price. This is what keeps the
 * forward lookup honest per BR-GAPFINDER-014/015 — see the class docstring below.
 */
export const MAX_FORWARD_STALENESS_DAYS = 7;

/** A resolved historical-price row: the point-in-time `close` plus the row's own `priceDate`. */
interface ResolvedPrice {
  close: number;
  priceDate: string;
}

/**
 * Realized-return helper (design D5): `fwdReturn = price(asOf+H) / price(asOf) − 1` for H in
 * {6, 12, 24} months, resolving BOTH prices point-in-time from `historical-price` — the SAME
 * "row with `priceDate` on or before the target date, most recent" pattern as
 * `EngineInputAssembler.resolveHistoricalSnapshot` (query DSL: `where` + `order desc` + `limit 1`).
 * A horizon whose forward price is not covered by the backfill degrades to NULL, never a
 * fabricated return (BR-GAPFINDER-014's honesty discipline, applied here to realized returns).
 * When the `asOf` price itself is unresolvable, ALL three horizons are NULL and the horizon
 * lookups are skipped entirely — there is no denominator to divide by, so there is nothing to
 * resolve.
 */
@Injectable()
export class GapFinderRealizedReturnService {
  constructor(private readonly getHistoricalPricesHandler: GapFinderGetHistoricalPricesHandler) {}

  async resolveHorizons(companyId: string, asOf: string): Promise<RealizedReturnHorizons> {
    const asOfPrice = await this.resolvePrice(companyId, asOf);

    if (asOfPrice === null) {
      return { fwdReturn6M: null, fwdReturn12M: null, fwdReturn24M: null };
    }

    return {
      fwdReturn6M: await this.resolveReturn(companyId, asOf, asOfPrice.close, HORIZON_MONTHS.SIX),
      fwdReturn12M: await this.resolveReturn(
        companyId,
        asOf,
        asOfPrice.close,
        HORIZON_MONTHS.TWELVE,
      ),
      fwdReturn24M: await this.resolveReturn(
        companyId,
        asOf,
        asOfPrice.close,
        HORIZON_MONTHS.TWENTY_FOUR,
      ),
    };
  }

  private async resolveReturn(
    companyId: string,
    asOf: string,
    asOfClose: number,
    horizonMonths: number,
  ): Promise<number | null> {
    const horizonDate = this.addMonthsToIsoDate(asOf, horizonMonths);
    const forwardPrice = await this.resolvePrice(companyId, horizonDate);

    if (!this.isForwardPriceCovered(forwardPrice, asOf, horizonDate)) {
      return null;
    }

    return (forwardPrice as ResolvedPrice).close / asOfClose - 1;
  }

  /**
   * Coverage decision for the FORWARD lookup only (the `asOf` lookup never needs this: the
   * caller only reaches `resolveReturn` once `asOf`'s own price resolved). `resolvePrice`'s
   * `priceDate <= horizonDate` query ALWAYS returns a row once the `asOf` row exists (it, or a
   * later one, always satisfies `<= horizonDate`) — so "a row came back" is NOT the same thing
   * as "the horizon is covered." Coverage additionally requires the row to be strictly newer
   * than `asOf` (otherwise it's just the same asOf-or-earlier row being reused) AND within
   * `MAX_FORWARD_STALENESS_DAYS` of the horizon date (otherwise it's a stale, pre-existing price
   * masquerading as forward coverage — see BR-GAPFINDER-014/015).
   */
  private isForwardPriceCovered(
    forwardPrice: ResolvedPrice | null,
    asOf: string,
    horizonDate: string,
  ): boolean {
    if (forwardPrice === null) {
      return false;
    }

    if (forwardPrice.priceDate <= asOf) {
      return false;
    }

    const earliestAcceptablePriceDate = this.subtractDaysFromIsoDate(
      horizonDate,
      MAX_FORWARD_STALENESS_DAYS,
    );

    return forwardPrice.priceDate >= earliestAcceptablePriceDate;
  }

  /** Same lookup discipline as `resolveHistoricalSnapshot`: most recent row with `priceDate ≤ date`. */
  private async resolvePrice(companyId: string, date: string): Promise<ResolvedPrice | null> {
    const rows: Array<{ close: number | string; priceDate: string }> =
      await this.getHistoricalPricesHandler.main(
        {
          where: { companyId: { eq: companyId }, priceDate: { lte: date } },
          order: [{ field: 'priceDate', dir: 'desc' }],
          limit: 1,
        },
        undefined,
        undefined,
      );

    const [latest] = rows;

    if (!latest) {
      return null;
    }

    return { close: Number(latest.close), priceDate: latest.priceDate };
  }

  /**
   * Calendar-month addition with end-of-month clamping (the common "add months" convention): the
   * day-of-month is preserved unless the target month is shorter, in which case it clamps to the
   * target month's last day (e.g. Jan 31 + 1 month -> Feb 28/29, never Mar 3).
   */
  private addMonthsToIsoDate(date: string, months: number): string {
    const [year, month, day] = date.split('-').map(Number);
    const totalMonths = year * 12 + (month - 1) + months;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = (totalMonths % 12) + 1; // 1..12
    const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
    const targetDay = Math.min(day, lastDayOfTargetMonth);

    return `${String(targetYear).padStart(4, '0')}-${String(targetMonth).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
  }

  /** Calendar-day subtraction (UTC, no DST concerns) — used to compute the staleness window's lower bound. */
  private subtractDaysFromIsoDate(date: string, days: number): string {
    const [year, month, day] = date.split('-').map(Number);
    const utcDate = new Date(Date.UTC(year, month - 1, day));
    utcDate.setUTCDate(utcDate.getUTCDate() - days);

    return utcDate.toISOString().slice(0, 10);
  }
}
