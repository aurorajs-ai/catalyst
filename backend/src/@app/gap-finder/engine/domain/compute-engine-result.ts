import { computeBaremo } from './calculators/baremo';
import { computeEstimatesTrackRecord } from './calculators/estimates-track-record';
import { computeFairValueRange } from './calculators/fair-value';
import { computeInverseDcf } from './calculators/inverse-dcf';
import { computeMarketShare } from './calculators/market-share';
import { computeRelativeDebt } from './calculators/relative-debt';
import { computeStudyDelta } from './calculators/study-delta';
import { ENGINE_PARAMETERS } from './engine-parameters';
import { EngineInput, EngineResult, StudyDeltaSnapshot } from './models';

function latestFiscalYear(input: EngineInput): number | null {
  if (input.target.annualFinancials.length === 0) {
    return null;
  }
  return Math.max(...input.target.annualFinancials.map((point) => point.fiscalYear));
}

function latestVintageDate(input: EngineInput): string | null {
  if (input.target.estimateVintages.length === 0) {
    return null;
  }
  return input.target.estimateVintages.reduce(
    (latest, vintage) => (vintage.estimateDate > latest ? vintage.estimateDate : latest),
    input.target.estimateVintages[0].estimateDate,
  );
}

/**
 * Composes every calculator (§4-§7) into the single `EngineResult` contract the spec's
 * "Determinism pinned by golden datasets" scenario computes against. `engineVersion` is stamped
 * from `parameters.version` — changing any calculator's formula without bumping the version
 * would go undetected here; the golden tests (block 5) are what actually enforce that discipline.
 *
 * The `studyDate` field of the current-side `StudyDeltaSnapshot` is a placeholder: studyDate is
 * set at PERSISTENCE time by the handler (block 7), a date the pure engine never learns (design
 * D2 — "el motor puro no sabe qué día es"). It is never read by `computeStudyDelta`'s comparison
 * logic (only `peerGroupHash`/`latestFiscalYearUsed`/`latestVintageDateUsed`/score/verdict/upside
 * matter), so leaving it blank here is safe.
 */
export function computeEngineResult(
  input: EngineInput,
  parameters = ENGINE_PARAMETERS,
): EngineResult {
  const baremo = computeBaremo(input.target, input.peers, parameters);
  const fairValueRange = computeFairValueRange(input.target, input.peers, parameters);
  const inverseDcf = computeInverseDcf(input.target, parameters);
  const marketShare = computeMarketShare(input.target, input.peers, parameters);
  const relativeDebt = computeRelativeDebt(input.target, input.peers, parameters);
  const trackRecord = computeEstimatesTrackRecord(input.target, parameters);

  const upsideBasePct =
    fairValueRange.base !== null
      ? ((fairValueRange.base - input.target.marketSnapshot.price) /
          input.target.marketSnapshot.price) *
        100
      : null;

  const currentSnapshot: StudyDeltaSnapshot = {
    studyDate: '',
    price: input.target.marketSnapshot.price,
    compositeScore: baremo.compositeScore,
    verdict: baremo.verdict,
    upsideBasePct,
    peerGroupHash: input.peerGroupHash,
    latestFiscalYearUsed: latestFiscalYear(input),
    latestVintageDateUsed: latestVintageDate(input),
  };

  const delta = computeStudyDelta(currentSnapshot, input.previousStudy);

  return {
    engineVersion: parameters.version,
    compositeScore: baremo.compositeScore,
    verdict: baremo.verdict,
    notRated: baremo.notRated,
    notRatedReason: baremo.notRatedReason,
    gapBreakdown: baremo.gapBreakdown,
    fairValueRange,
    inverseDcf,
    marketShare,
    relativeDebt,
    trackRecord,
    delta,
  };
}
