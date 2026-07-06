import { CanonicalFxRate } from '@app/gap-finder/sources/domain';
import { SourceAdapter } from './source-adapter.port';

/**
 * `getFxRate` resolves the rate for a SINGLE, EXACT `(base, quote, date)` triple — it is the
 * adapter's job to ask its source for the observation closest to `date` (FRED publishes business
 * days only). The point-in-time "most recent rate ≤ fiscalPeriodEnd" business rule (design D3)
 * is a lookup over ALREADY-PERSISTED `fx-rate` rows and lives in the assembler, not here.
 */
export interface FxRateProvider extends SourceAdapter {
  getFxRate(base: string, quote: string, date: string): Promise<CanonicalFxRate>;
}

export const GAP_FINDER_FX_RATE_PROVIDER = Symbol('GAP_FINDER_FX_RATE_PROVIDER');
