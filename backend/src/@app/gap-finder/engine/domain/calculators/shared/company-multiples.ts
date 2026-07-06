import { ENGINE_PARAMETERS } from '../../engine-parameters';
import { AnnualFinancialsPoint, CompanyFinancialsInput, EstimateVintagePoint } from '../../models';
import { computeBestAvailableCagr } from './statistics';

/**
 * The four §4 multiples plus the supporting metrics (leverage, growth, quality) computed from
 * one company's raw financials + market snapshot. Every field is `null` when its underlying
 * denominator is non-computable (§4 border: EBITDA/FCF/EPS ≤ 0, or missing marketCap for EV).
 */
export interface CompanyMultiples {
  evEbitda: number | null;
  evSales: number | null;
  pFcf: number | null;
  peFwd: number | null;
  netDebtToEbitda: number | null;
  revenueCagr: { windowYears: number; cagr: number } | null;
  roic: number | null;
}

function latestAnnualFinancials(points: AnnualFinancialsPoint[]): AnnualFinancialsPoint | null {
  if (points.length === 0) {
    return null;
  }

  return points.reduce((latest, point) => (point.fiscalYear > latest.fiscalYear ? point : latest));
}

/**
 * The forward-looking EPS estimate: the vintage targeting the nearest fiscal year AFTER the
 * latest actual (design D5 "PER fwd = precio / BPA estimado próximos 12m"). When several
 * vintages target the same fiscal year (re-estimated over time), the most recent capture
 * (`estimateDate`) wins — it is the freshest consensus for that year.
 */
function selectForwardEstimate(
  vintages: EstimateVintagePoint[],
  latestActualYear: number | null,
): EstimateVintagePoint | null {
  const candidates =
    latestActualYear === null
      ? vintages
      : vintages.filter((vintage) => vintage.targetFiscalYear > latestActualYear);

  if (candidates.length === 0) {
    return null;
  }

  const nearestYear = Math.min(...candidates.map((vintage) => vintage.targetFiscalYear));
  const sameYearVintages = candidates.filter((vintage) => vintage.targetFiscalYear === nearestYear);

  return sameYearVintages.reduce((freshest, vintage) =>
    vintage.estimateDate > freshest.estimateDate ? vintage : freshest,
  );
}

/**
 * The raw forward EPS estimate (§5 "BPA_est_12m"), independent of price — feeds the fair-value
 * range's `fairValue = EPS_est_12m × PER_justo` (fair-value.ts), whereas `peFwd` above divides
 * price by this same estimate. Same vintage-selection rule as `computeCompanyMultiples`.
 */
export function getForwardEpsEstimate(company: CompanyFinancialsInput): number | null {
  const latest = latestAnnualFinancials(company.annualFinancials);
  const forwardEstimate = selectForwardEstimate(
    company.estimateVintages,
    latest?.fiscalYear ?? null,
  );

  return forwardEstimate?.epsEstimate ?? null;
}

export function computeCompanyMultiples(company: CompanyFinancialsInput): CompanyMultiples {
  const latest = latestAnnualFinancials(company.annualFinancials);
  const { marketCap, netDebt: snapshotNetDebt, price } = company.marketSnapshot;
  const netDebt = snapshotNetDebt ?? latest?.netDebt;
  const enterpriseValue =
    marketCap !== undefined && netDebt !== undefined ? marketCap + netDebt : null;

  const evEbitda =
    enterpriseValue !== null && latest?.ebitda !== undefined && latest.ebitda > 0
      ? enterpriseValue / latest.ebitda
      : null;

  const evSales =
    enterpriseValue !== null && latest?.revenue !== undefined && latest.revenue > 0
      ? enterpriseValue / latest.revenue
      : null;

  const pFcf =
    marketCap !== undefined && latest?.fcf !== undefined && latest.fcf > 0
      ? marketCap / latest.fcf
      : null;

  const forwardEstimate = selectForwardEstimate(
    company.estimateVintages,
    latest?.fiscalYear ?? null,
  );
  // price > 0 guard: a degraded snapshot (assembler could not obtain a quote — e.g. a peer in
  // asOfDate mode, D2) carries price 0; 0/eps would inject a fake "0×" multiple into the peer
  // median instead of honestly excluding the company from that multiple.
  const peFwd =
    forwardEstimate?.epsEstimate !== undefined && forwardEstimate.epsEstimate > 0 && price > 0
      ? price / forwardEstimate.epsEstimate
      : null;

  const netDebtToEbitda =
    latest?.netDebt !== undefined && latest?.ebitda !== undefined && latest.ebitda > 0
      ? latest.netDebt / latest.ebitda
      : null;

  const revenueSeries = company.annualFinancials
    .filter(
      (point): point is AnnualFinancialsPoint & { revenue: number } => point.revenue !== undefined,
    )
    .map((point) => ({ fiscalYear: point.fiscalYear, value: point.revenue }));
  const revenueCagr = computeBestAvailableCagr(revenueSeries, ENGINE_PARAMETERS.cagrWindows);

  return {
    evEbitda,
    evSales,
    pFcf,
    peFwd,
    netDebtToEbitda,
    revenueCagr,
    roic: latest?.roic ?? null,
  };
}
