import { ENGINE_PARAMETERS } from '../engine-parameters';
import {
  CompanyFinancialsInput,
  ExcludedMultipleDetail,
  GapBreakdown,
  MultipleGapDetail,
  ScoredMultiple,
  Verdict,
  VERDICT,
} from '../models';
import { computeCompanyMultiples } from './shared/company-multiples';
import { roundToScale } from './shared/rounding';
import { median } from './shared/statistics';

export interface BaremoResult {
  compositeScore: number;
  verdict: Verdict;
  notRated: boolean;
  notRatedReason?: string;
  gapBreakdown: GapBreakdown;
}

const SCORED_MULTIPLES: ScoredMultiple[] = ['evEbitda', 'peFwd', 'pFcf', 'evSales'];

/**
 * §4 step 5 — classifies a composite score into the five-level verdict at the EXACT boundaries.
 * Convention per spec §4's strict-outer / inclusive-inner table: at the ±10% edges the boundary
 * belongs to the MORE EXTREME band — a score of exactly +10% already reads as "Sobrevalorada"
 * (not neutral), and exactly -10% already reads as "Infravalorada" (not neutral). At the ±30%
 * edges it is the OPPOSITE — the boundary belongs to the INNER (less extreme) band: exactly +30%
 * still reads as "Sobrevalorada" (not yet "Altamente"), and exactly -30% still reads as
 * "Infravalorada" (not yet "Altamente"). This keeps the five bands non-overlapping and total.
 */
export function classifyVerdict(
  compositeScore: number,
  thresholds: { low: number; high: number },
): Verdict {
  if (compositeScore > thresholds.high) {
    return VERDICT.HIGHLY_OVERVALUED;
  }
  if (compositeScore >= thresholds.low) {
    return VERDICT.OVERVALUED;
  }
  if (compositeScore > -thresholds.low) {
    return VERDICT.FAIRLY_VALUED;
  }
  if (compositeScore >= -thresholds.high) {
    return VERDICT.UNDERVALUED;
  }
  return VERDICT.HIGHLY_UNDERVALUED;
}

/**
 * §4 — the five-level baremo: per-multiple gap vs peer median, growth adjustment, debt penalty,
 * weighted composite score, verdict classification. See `gap-finder/valuation-gap-tool-v2.md`
 * §4 and design D4 for the border-case decisions (weight redistribution, NOT_RATED, peer group
 * weakness, CAGR fallback windows) implemented here.
 */
export function computeBaremo(
  target: CompanyFinancialsInput,
  peers: CompanyFinancialsInput[],
  parameters = ENGINE_PARAMETERS,
): BaremoResult {
  const companyMultiples = computeCompanyMultiples(target);
  const peerMultiples = peers.map((peer) => computeCompanyMultiples(peer));

  const companyGrowth = companyMultiples.revenueCagr?.cagr ?? null;
  const peerGrowths = peerMultiples
    .map((peer) => peer.revenueCagr?.cagr)
    .filter((cagr): cagr is number => cagr !== undefined && cagr !== null);
  const peerMedianGrowth = median(peerGrowths);
  const growthDifferential =
    companyGrowth !== null && peerMedianGrowth !== null ? companyGrowth - peerMedianGrowth : 0;

  const multiples: MultipleGapDetail[] = [];
  const excludedMultiples: ExcludedMultipleDetail[] = [];
  let peerGroupWeak = false;

  for (const multiple of SCORED_MULTIPLES) {
    const companyValue = companyMultiples[multiple];
    const peerValues = peerMultiples
      .map((peer) => peer[multiple])
      .filter((value): value is number => value !== null);
    const peerMedianValue = median(peerValues);
    const nominalWeight = parameters.multipleWeights[multiple];

    if (companyValue === null || peerMedianValue === null || peerMedianValue === 0) {
      const reason =
        companyValue === null
          ? 'company multiple non-computable (denominator <= 0 or missing marketCap)'
          : 'no valid peer median for this multiple';

      excludedMultiples.push({ multiple, reason });
      multiples.push({
        multiple,
        companyValue,
        peerMedianValue,
        validPeerCount: peerValues.length,
        rawGap: null,
        growthAdjustedGap: null,
        nominalWeight,
        effectiveWeight: 0,
        computable: false,
        exclusionReason: reason,
      });
      continue;
    }

    if (peerValues.length < parameters.peerGroupWeakMinPeers) {
      peerGroupWeak = true;
    }

    const rawGap = (companyValue - peerMedianValue) / peerMedianValue;
    const growthAdjustedGap = rawGap - parameters.growthAdjustmentK * growthDifferential;

    multiples.push({
      multiple,
      companyValue,
      peerMedianValue,
      validPeerCount: peerValues.length,
      rawGap,
      growthAdjustedGap,
      nominalWeight,
      effectiveWeight: 0, // filled in below once the computable set is known
      computable: true,
    });
  }

  const computableMultiples = multiples.filter((entry) => entry.computable);
  const totalNominalWeightComputable = computableMultiples.reduce(
    (sum, entry) => sum + entry.nominalWeight,
    0,
  );

  for (const entry of computableMultiples) {
    entry.effectiveWeight =
      totalNominalWeightComputable > 0 ? entry.nominalWeight / totalNominalWeightComputable : 0;
  }

  if (computableMultiples.length < parameters.minComputableMultiples) {
    return {
      compositeScore: 0,
      verdict: VERDICT.FAIRLY_VALUED,
      notRated: true,
      notRatedReason: `only ${computableMultiples.length} computable multiple(s), minimum is ${parameters.minComputableMultiples}`,
      gapBreakdown: { multiples, excludedMultiples, debtPenalty: 0, peerGroupWeak },
    };
  }

  const weightedSum = computableMultiples.reduce(
    (sum, entry) => sum + entry.effectiveWeight * (entry.growthAdjustedGap as number),
    0,
  );

  const companyNdEbitda = companyMultiples.netDebtToEbitda;
  const peerNdEbitdas = peerMultiples
    .map((peer) => peer.netDebtToEbitda)
    .filter((value): value is number => value !== null);
  const peerMedianNdEbitda = median(peerNdEbitdas);

  let debtPenalty = 0;
  if (companyNdEbitda !== null && peerMedianNdEbitda !== null) {
    const excessTurns =
      companyNdEbitda - (peerMedianNdEbitda + parameters.debtPenalty.thresholdOverPeerMedian);
    if (excessTurns > 0) {
      debtPenalty = Math.min(
        parameters.debtPenalty.maxPenalty,
        excessTurns * parameters.debtPenalty.penaltyPerTurn,
      );
    }
  }

  // Rounded HERE, at the composite score's own final-result boundary (design D4): the verdict
  // classification must be stable at the declared [10,4] precision — an unrounded IEEE-754 sum
  // of weight*gap terms can land a hair past an exact threshold (e.g. -0.30000000000000004)
  // and misclassify a boundary case that is mathematically exactly -0.30.
  const compositeScore = roundToScale(
    weightedSum + debtPenalty,
    parameters.rounding.scoresAndMultiples,
  );
  const verdict = classifyVerdict(compositeScore, parameters.verdictThresholds);

  return {
    compositeScore,
    verdict,
    notRated: false,
    gapBreakdown: { multiples, excludedMultiples, debtPenalty, peerGroupWeak },
  };
}
