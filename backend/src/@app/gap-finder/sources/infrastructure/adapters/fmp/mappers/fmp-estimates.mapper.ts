import {
  BuildAssetIdInput,
  buildCanonicalEstimateVintage,
  CanonicalEstimateVintage,
} from '@app/gap-finder/sources/domain';
import { FmpAnalystEstimateDto } from './fmp-wire.types';

/**
 * Rounded to the persistence scales (`GapFinderAnalystEstimateFieldSchema`): revenue [18,2],
 * eps [12,4]. The real wire carries more decimals (e.g. `epsHigh: 13.89798`) and
 * `@ApplySchema` rejects them at ingestion — hit live during the Fase 2a smoke.
 */
function toMoneyScale(value: number): number {
  return Number(value.toFixed(2));
}

function toEpsScale(value: number): number {
  return Number(value.toFixed(4));
}

/**
 * `estimateDate` is injected by the caller (ingestion stamps "today" at persistence time,
 * ADR-004) rather than derived from the wire — FMP's analyst-estimates `date` field is the
 * TARGET fiscal year end, not when the estimate was captured.
 */
export function mapFmpEstimates(
  raw: FmpAnalystEstimateDto[],
  assetId: BuildAssetIdInput,
  source: string,
  estimateDate: string,
): CanonicalEstimateVintage[] {
  return raw.map((item) =>
    buildCanonicalEstimateVintage({
      assetId,
      targetFiscalYear: new Date(item.date).getUTCFullYear(),
      estimateDate,
      source,
      revenueEstimate: toMoneyScale(item.revenueAvg),
      revenueEstimateHigh: toMoneyScale(item.revenueHigh),
      revenueEstimateLow: toMoneyScale(item.revenueLow),
      epsEstimate: toEpsScale(item.epsAvg),
      analystCount: item.numAnalystsRevenue,
    }),
  );
}
