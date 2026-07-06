import { AssetId, CanonicalAnnualFinancials } from '@app/gap-finder/sources/domain';
import { SourceAdapter } from './source-adapter.port';

/**
 * `asOf` implements the point-in-time contract (FR-31): when passed, implementations MUST
 * exclude every row whose `filingDate` is later than `asOf` — the knowledge date for
 * backtesting is always the filing date, never the fiscal close.
 */
export interface FundamentalsProvider extends SourceAdapter {
  getAnnualFinancials(
    assetId: AssetId,
    years: number,
    asOf?: Date,
  ): Promise<CanonicalAnnualFinancials[]>;
}

export const GAP_FINDER_FUNDAMENTALS_PROVIDER = Symbol('GAP_FINDER_FUNDAMENTALS_PROVIDER');
