/** The four multiples scored by §4's baremo. */
export const SCORED_MULTIPLE = {
  EV_EBITDA: 'evEbitda',
  PE_FWD: 'peFwd',
  P_FCF: 'pFcf',
  EV_SALES: 'evSales',
} as const;

export type ScoredMultiple = (typeof SCORED_MULTIPLE)[keyof typeof SCORED_MULTIPLE];

/**
 * Per-multiple trace (PRD O2: every number in the result must be traceable to its inputs).
 * `computable: false` means this multiple was excluded (non-computable denominator, or no valid
 * peer median) and its `nominalWeight` was redistributed among the computable ones.
 */
export interface MultipleGapDetail {
  multiple: ScoredMultiple;
  companyValue: number | null;
  peerMedianValue: number | null;
  validPeerCount: number;
  rawGap: number | null;
  growthAdjustedGap: number | null;
  nominalWeight: number;
  effectiveWeight: number;
  computable: boolean;
  exclusionReason?: string;
}

/** A multiple that was excluded from the score entirely, kept here for traceability. */
export interface ExcludedMultipleDetail {
  multiple: ScoredMultiple;
  reason: string;
}

/** Full trace of the composite score's construction (§4 steps 1-4). */
export interface GapBreakdown {
  multiples: MultipleGapDetail[];
  excludedMultiples: ExcludedMultipleDetail[];
  /** §4 step 3 — single company-level penalty added to the weighted average (0 if not triggered). */
  debtPenalty: number;
  /** §4 border — true when fewer than the configured minimum of peers had a valid value for ANY scored multiple. */
  peerGroupWeak: boolean;
}
