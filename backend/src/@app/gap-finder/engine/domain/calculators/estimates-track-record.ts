import { ENGINE_PARAMETERS } from '../engine-parameters';
import { CompanyFinancialsInput, TrackRecordResult } from '../models';

/**
 * §6 — consensus track record: for every vintage whose `targetFiscalYear` has since become an
 * actual (an `annualFinancials` row with that fiscal year AND a defined revenue), computes
 * `deviation = (actual − estimate) / estimate`. Every FULFILLED vintage is evaluated
 * independently — including multiple vintages that target the same fiscal year at different
 * capture dates — because the track record measures the consensus's revision history, not just
 * a single snapshot. With fewer than `minEvaluableVintages`, the result is `insufficientData`
 * and the haircut is 0 (design §6 border: the dataset builds up over time via the monthly cron
 * of Fase 5 — not enough history to trust a bias reading yet).
 *
 * `suggestedHaircut`: when the mean bias is NEGATIVE (consensus over-estimates on average), the
 * suggested haircut is `|bias|` (capped at `maxHaircut`) to apply to the base-case scenario.
 * When bias is zero or positive (consensus under-estimates or is unbiased), no haircut applies —
 * shaving future estimates down would be unjustified when the consensus has historically been
 * too conservative, not too optimistic.
 */
export function computeEstimatesTrackRecord(
  target: CompanyFinancialsInput,
  parameters = ENGINE_PARAMETERS,
): TrackRecordResult {
  const evaluatedVintages = target.estimateVintages
    .filter((vintage) => vintage.revenueEstimate !== undefined && vintage.revenueEstimate !== 0)
    .flatMap((vintage) => {
      const actualPoint = target.annualFinancials.find(
        (point) => point.fiscalYear === vintage.targetFiscalYear && point.revenue !== undefined,
      );

      if (!actualPoint || actualPoint.revenue === undefined) {
        return [];
      }

      const revenueEstimate = vintage.revenueEstimate as number;
      const revenueActual = actualPoint.revenue;

      return [
        {
          targetFiscalYear: vintage.targetFiscalYear,
          estimateDate: vintage.estimateDate,
          revenueEstimate,
          revenueActual,
          deviation: (revenueActual - revenueEstimate) / revenueEstimate,
        },
      ];
    });

  if (evaluatedVintages.length < parameters.trackRecord.minEvaluableVintages) {
    return {
      insufficientData: true,
      evaluatedVintages,
      bias: null,
      suggestedHaircut: 0,
    };
  }

  const bias =
    evaluatedVintages.reduce((sum, vintage) => sum + vintage.deviation, 0) /
    evaluatedVintages.length;

  const suggestedHaircut =
    bias < 0 ? Math.min(parameters.trackRecord.maxHaircut, Math.abs(bias)) : 0;

  return {
    insufficientData: false,
    evaluatedVintages,
    bias,
    suggestedHaircut,
  };
}
