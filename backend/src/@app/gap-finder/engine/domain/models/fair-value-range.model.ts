/** §5 step 3 — bear/base/bull fair value range per share. Null (with reason) when EPS estimates are missing. */
export interface FairValueRange {
  bear: number | null;
  base: number | null;
  bull: number | null;
  bullGated: boolean;
  bullGateReason?: string;
  reason?: string;
}

/** §5 step 4 — three-level plausibility of the price-implied FCF growth vs historical CAGR. */
export const DCF_PLAUSIBILITY = {
  PLAUSIBLE: 'plausible',
  DEMANDING: 'exigente',
  IMPLAUSIBLE: 'implausible',
} as const;

export type DcfPlausibility = (typeof DCF_PLAUSIBILITY)[keyof typeof DCF_PLAUSIBILITY];

/** §5 step 4 — inverse DCF result: the 10y FCF growth implied by the current price. */
export interface InverseDcfResult {
  impliedGrowth: number | null;
  historicalCagr: number | null;
  plausibility: DcfPlausibility | null;
  iterations: number;
  converged: boolean;
  reason?: string;
}
