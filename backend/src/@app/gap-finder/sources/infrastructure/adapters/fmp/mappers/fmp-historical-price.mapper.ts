import {
  buildCanonicalHistoricalPrice,
  CanonicalHistoricalPrice,
} from '@app/gap-finder/sources/domain';
import { FmpHistoricalMarketCapDto, FmpHistoricalPriceEodDto } from './fmp-wire.types';

/**
 * Merges the two `/stable` downloads by `date` (design D7, Option 1): the EOD series is
 * authoritative for which dates exist; the market-cap series only ENRICHES a date it also
 * covers. A date the market-cap series lacks maps to `marketCap: undefined` — never a fabricated
 * figure (FR-18) — and a market-cap row with no matching EOD date is silently ignored (the price
 * series drives the output, not the market-cap one).
 */
export function mapFmpHistoricalPrices(
  priceRows: FmpHistoricalPriceEodDto[],
  marketCapRows: FmpHistoricalMarketCapDto[],
  source: string,
): CanonicalHistoricalPrice[] {
  const marketCapByDate = new Map(marketCapRows.map((row) => [row.date, row.marketCap]));

  return priceRows.map((row) =>
    buildCanonicalHistoricalPrice({
      priceDate: row.date,
      close: row.close,
      marketCap: marketCapByDate.get(row.date),
      source,
    }),
  );
}
