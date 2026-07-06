import { CanonicalHistoricalPrice } from '@app/gap-finder/sources/domain';
import { SourceAdapter } from './source-adapter.port';

/**
 * `getPriceSeries` downloads a RANGE, not a point (design D2 of add-gap-finder-historical-price):
 * one call per ticker resolves every date in `[from, to]` at once, which is what backtesting's
 * walk-forward over many `asOf` dates needs — a point-in-point `getPriceAt` would fire one call
 * per date and was explicitly rejected. The point-in-time "priceDate ≤ asOfDate most recent"
 * business rule (design D4) is a lookup over ALREADY-PERSISTED `historical-price` rows and lives
 * in the assembler, not here — the same split as `FxRateProvider`/`resolveFxRate`.
 */
export interface HistoricalPriceProvider extends SourceAdapter {
  getPriceSeries(ticker: string, from: string, to: string): Promise<CanonicalHistoricalPrice[]>;
}

export const GAP_FINDER_HISTORICAL_PRICE_PROVIDER = Symbol('GAP_FINDER_HISTORICAL_PRICE_PROVIDER');
