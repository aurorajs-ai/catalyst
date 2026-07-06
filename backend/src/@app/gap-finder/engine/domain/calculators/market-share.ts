import { ENGINE_PARAMETERS } from '../engine-parameters';
import { CompanyFinancialsInput, MarketShareYear } from '../models';

/**
 * §7 — 5-year revenue share within the peer group: `revenueSharePct = (companyRevenue ·
 * companyFxRate) / Σ (peerRevenue · peerFxRate) × 100` (Fase 2b, design D1/D2, BR-GAPFINDER-013).
 * Every amount is converted to the common comparison currency BEFORE summing — mixing raw
 * amounts across currencies (the pre-Fase-2b bug, G2) made the denominator meaningless whenever
 * a peer reported in a currency with a very different order of magnitude (JPY, TWD, ...).
 *
 * Per the spec's exact formula the denominator is the SUM OF PEER revenue only (not company +
 * peers) — the share can exceed 100% when the target outsizes its whole peer group, which is a
 * legitimate signal, not a bug. Composition (which peers had BOTH revenue and a resolvable
 * fxRate) is annotated per year (design: "missing peer data degrades, not aborts"; D5: a peer or
 * the target itself without FX coverage is excluded/null, NEVER assigned a fabricated rate).
 */
export function computeMarketShare(
  target: CompanyFinancialsInput,
  peers: CompanyFinancialsInput[],
  parameters = ENGINE_PARAMETERS,
): MarketShareYear[] {
  const targetYearsWithRevenue = target.annualFinancials
    .filter((point): point is typeof point & { revenue: number } => point.revenue !== undefined)
    .sort((a, b) => b.fiscalYear - a.fiscalYear)
    .slice(0, parameters.marketShare.lookbackYears)
    .sort((a, b) => a.fiscalYear - b.fiscalYear);

  return targetYearsWithRevenue.map((targetPoint) => {
    const { fiscalYear, revenue, fxRate: targetFxRate } = targetPoint;

    // D5/FR-18: the target's own currency lacking coverage that year makes the share
    // uncomputable — never silently treat it as already-common-currency (fxRate 1).
    if (targetFxRate === undefined) {
      return {
        fiscalYear,
        revenueSharePct: null,
        peersIncluded: [],
        reason: 'target has no resolvable FX rate for this fiscal year',
      };
    }

    const peersWithData: Array<{ ticker: string; revenue: number; fxRate: number }> = [];

    for (const peer of peers) {
      const point = peer.annualFinancials.find((p) => p.fiscalYear === fiscalYear);

      if (point?.revenue !== undefined && point.fxRate !== undefined) {
        peersWithData.push({ ticker: peer.ticker, revenue: point.revenue, fxRate: point.fxRate });
      }
    }

    if (peersWithData.length === 0) {
      return {
        fiscalYear,
        revenueSharePct: null,
        peersIncluded: [],
        reason: 'no peer had revenue and a resolvable FX rate for this fiscal year',
      };
    }

    const peerRevenueSum = peersWithData.reduce((sum, peer) => sum + peer.revenue * peer.fxRate, 0);

    return {
      fiscalYear,
      revenueSharePct: ((revenue * targetFxRate) / peerRevenueSum) * 100,
      peersIncluded: peersWithData.map((peer) => peer.ticker),
    };
  });
}
