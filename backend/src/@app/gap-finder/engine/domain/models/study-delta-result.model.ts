import { Verdict } from './verdict.model';

/**
 * Coarse-grained causal attribution for the delta vs the previous study (design D6). This is a
 * best-effort classification, not a counterfactual re-run of the baremo with mixed old/new
 * inputs: `price` means only the market snapshot changed since the previous study (same latest
 * fiscal year and vintage date used); `fundamentals` means new annual financials or a newer
 * vintage entered the computation (regardless of whether price also moved — fundamentals take
 * priority in the label because they are the rarer, more informative event); `composition`
 * means the peer group itself changed, which breaks comparability outright.
 */
export const STUDY_DELTA_ATTRIBUTION = {
  PRICE: 'price',
  FUNDAMENTALS: 'fundamentals',
  COMPOSITION_CHANGED: 'composition_changed',
} as const;

export type StudyDeltaAttribution =
  (typeof STUDY_DELTA_ATTRIBUTION)[keyof typeof STUDY_DELTA_ATTRIBUTION];

/** Snapshot of a study (current or previous) with just what the delta calculator needs. */
export interface StudyDeltaSnapshot {
  studyDate: string;
  price: number;
  compositeScore: number;
  verdict: Verdict;
  upsideBasePct: number | null;
  peerGroupHash: string;
  latestFiscalYearUsed: number | null;
  latestVintageDateUsed: string | null;
}

/** §evolución — delta vs the previous study of the same company, with attribution. */
export interface StudyDeltaResult {
  hasPrevious: boolean;
  reason?: string;
  deltaScore?: number | null;
  deltaVerdict?: { previous: Verdict; current: Verdict } | null;
  deltaUpsideBasePct?: number | null;
  attribution: StudyDeltaAttribution | null;
  comparable: boolean;
}
