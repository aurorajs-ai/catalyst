import { STUDY_DELTA_ATTRIBUTION, StudyDeltaResult, StudyDeltaSnapshot } from '../models';

/**
 * Delta vs the previous study of the same company, with a coarse-grained causal attribution
 * (design D6, documented on `StudyDeltaAttribution`): this is NOT a counterfactual re-run of the
 * baremo with mixed old/new inputs — it classifies the MOST LIKELY cause from what changed
 * between the two snapshots' identifying markers (`peerGroupHash`, `latestFiscalYearUsed`,
 * `latestVintageDateUsed`). Peer-group composition changes take priority (comparability breaks
 * outright); fundamentals changes take priority over price (a rarer, more informative event);
 * price is the residual case when neither of the above moved.
 */
export function computeStudyDelta(
  current: StudyDeltaSnapshot,
  previous: StudyDeltaSnapshot | null,
): StudyDeltaResult {
  if (previous === null) {
    return {
      hasPrevious: false,
      reason: 'first study for this company — no previous snapshot to compare against',
      attribution: null,
      comparable: false,
    };
  }

  const deltaScore = current.compositeScore - previous.compositeScore;
  const deltaVerdict = { previous: previous.verdict, current: current.verdict };
  const deltaUpsideBasePct =
    current.upsideBasePct !== null && previous.upsideBasePct !== null
      ? current.upsideBasePct - previous.upsideBasePct
      : null;

  if (current.peerGroupHash !== previous.peerGroupHash) {
    return {
      hasPrevious: true,
      attribution: STUDY_DELTA_ATTRIBUTION.COMPOSITION_CHANGED,
      comparable: false,
      deltaScore,
      deltaVerdict,
      deltaUpsideBasePct,
    };
  }

  const fundamentalsChanged =
    current.latestFiscalYearUsed !== previous.latestFiscalYearUsed ||
    current.latestVintageDateUsed !== previous.latestVintageDateUsed;

  return {
    hasPrevious: true,
    attribution: fundamentalsChanged
      ? STUDY_DELTA_ATTRIBUTION.FUNDAMENTALS
      : STUDY_DELTA_ATTRIBUTION.PRICE,
    comparable: true,
    deltaScore,
    deltaVerdict,
    deltaUpsideBasePct,
  };
}
