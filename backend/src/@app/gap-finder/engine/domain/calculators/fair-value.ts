import { ENGINE_PARAMETERS } from '../engine-parameters';
import { CompanyFinancialsInput, FairValueRange } from '../models';
import { computeCompanyMultiples, getForwardEpsEstimate } from './shared/company-multiples';
import { median, percentile } from './shared/statistics';

/**
 * §5 step 3 — fair value range: `fairValue = EPS_est_12m × PER_justo`, PER_justo per scenario:
 *
 * - **bear**: peer median forward PE, discounted by the SAME debt-penalty fraction as the
 *   baremo's §4 step 3 (reusing one leverage-risk measure across both outputs — a debt-driven
 *   discount deserves a LOWER bear multiple, not a higher one).
 * - **base**: peer median forward PE, grown/shrunk by the SAME growth differential and `k` as
 *   the baremo's §4 step 2 (`PER_justo = peerMedian × (1 + k·(CAGR_company − CAGR_peers))`) —
 *   mirrors the baremo's adjustment direction: faster company growth justifies a HIGHER multiple.
 * - **bull**: percentile-75 of peer forward PEs, gated by quality (design D5): only applies when
 *   company ROIC AND CAGR both exceed the peer median; otherwise `bull` is null (not silently
 *   collapsed to `base`) so the report can say plainly "not applicable" per the spec's wording.
 *
 * Without a forward EPS estimate (or without a valid peer median forward PE), the WHOLE range is
 * null with a reason — the composite score/verdict from `computeBaremo` are unaffected (design:
 * "No estimates degrades range only").
 */
export function computeFairValueRange(
  target: CompanyFinancialsInput,
  peers: CompanyFinancialsInput[],
  parameters = ENGINE_PARAMETERS,
): FairValueRange {
  const epsForward = getForwardEpsEstimate(target);

  if (epsForward === null || epsForward <= 0) {
    return {
      bear: null,
      base: null,
      bull: null,
      bullGated: false,
      reason: 'no forward EPS estimate available for the target company',
    };
  }

  const companyMultiples = computeCompanyMultiples(target);
  const peerMultiplesList = peers.map((peer) => computeCompanyMultiples(peer));

  const peerPeFwdValues = peerMultiplesList
    .map((peer) => peer.peFwd)
    .filter((value): value is number => value !== null);
  const peerMedianPeFwd = median(peerPeFwdValues);

  if (peerMedianPeFwd === null) {
    return {
      bear: null,
      base: null,
      bull: null,
      bullGated: false,
      reason: 'no valid peer median forward PE available',
    };
  }

  const companyCagr = companyMultiples.revenueCagr?.cagr ?? null;
  const peerMedianCagr = median(
    peerMultiplesList
      .map((peer) => peer.revenueCagr?.cagr)
      .filter((cagr): cagr is number => cagr !== undefined && cagr !== null),
  );
  const growthDifferential =
    companyCagr !== null && peerMedianCagr !== null ? companyCagr - peerMedianCagr : 0;

  const companyNdEbitda = companyMultiples.netDebtToEbitda;
  const peerMedianNdEbitda = median(
    peerMultiplesList
      .map((peer) => peer.netDebtToEbitda)
      .filter((value): value is number => value !== null),
  );

  let debtPenaltyFraction = 0;
  if (companyNdEbitda !== null && peerMedianNdEbitda !== null) {
    const excessTurns =
      companyNdEbitda - (peerMedianNdEbitda + parameters.debtPenalty.thresholdOverPeerMedian);
    if (excessTurns > 0) {
      debtPenaltyFraction = Math.min(
        parameters.debtPenalty.maxPenalty,
        excessTurns * parameters.debtPenalty.penaltyPerTurn,
      );
    }
  }

  const bearPerJusto = peerMedianPeFwd * (1 - debtPenaltyFraction);
  // Floored at 0 (not just clamped after multiplying): a company growing far slower than its
  // peers can push `k·growthDifferential` below -1, which would otherwise flip the base multiple
  // negative — a fair value can be depressed to zero, never to a nonsensical negative number.
  const baseGrowthFactor = Math.max(0, 1 + parameters.growthAdjustmentK * growthDifferential);
  const basePerJusto = peerMedianPeFwd * baseGrowthFactor;

  const companyRoic = companyMultiples.roic;
  const peerMedianRoic = median(
    peerMultiplesList.map((peer) => peer.roic).filter((value): value is number => value !== null),
  );

  const qualityGatePasses =
    companyRoic !== null &&
    peerMedianRoic !== null &&
    companyCagr !== null &&
    peerMedianCagr !== null &&
    companyRoic > peerMedianRoic &&
    companyCagr > peerMedianCagr;

  if (!qualityGatePasses) {
    return {
      bear: epsForward * bearPerJusto,
      base: epsForward * basePerJusto,
      bull: null,
      bullGated: true,
      bullGateReason: 'company ROIC and/or CAGR do not exceed the peer median (§5 quality gate)',
    };
  }

  const bullPerJusto = percentile(peerPeFwdValues, 75) as number;

  return {
    bear: epsForward * bearPerJusto,
    base: epsForward * basePerJusto,
    bull: epsForward * bullPerJusto,
    bullGated: false,
  };
}
