import { ENGINE_PARAMETERS } from '../engine-parameters';
import { CompanyFinancialsInput, RelativeDebtYear } from '../models';
import { median } from './shared/statistics';

function netDebtToEbitda(point: { netDebt?: number; ebitda?: number } | undefined): number | null {
  if (point?.netDebt === undefined || point?.ebitda === undefined || point.ebitda <= 0) {
    return null;
  }
  return point.netDebt / point.ebitda;
}

/**
 * §7 — 5-year relative leverage: company ND/EBITDA vs peer median ND/EBITDA, year by year.
 * Detects both silent deleveraging (re-rating catalyst) and progressive leveraging (risk),
 * per §7's stated intent. Same lookback window as `computeMarketShare` (design D6).
 */
export function computeRelativeDebt(
  target: CompanyFinancialsInput,
  peers: CompanyFinancialsInput[],
  parameters = ENGINE_PARAMETERS,
): RelativeDebtYear[] {
  const targetYears = target.annualFinancials
    .map((point) => point.fiscalYear)
    .sort((a, b) => b - a)
    .slice(0, parameters.marketShare.lookbackYears)
    .sort((a, b) => a - b);

  return targetYears.map((fiscalYear) => {
    const targetPoint = target.annualFinancials.find((point) => point.fiscalYear === fiscalYear);
    const companyNetDebtToEbitda = netDebtToEbitda(targetPoint);

    const peerValues = peers
      .map((peer) =>
        netDebtToEbitda(peer.annualFinancials.find((point) => point.fiscalYear === fiscalYear)),
      )
      .filter((value): value is number => value !== null);

    return {
      fiscalYear,
      companyNetDebtToEbitda,
      peerMedianNetDebtToEbitda: median(peerValues),
      validPeerCount: peerValues.length,
    };
  });
}
