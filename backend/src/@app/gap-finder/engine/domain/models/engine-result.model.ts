import { FairValueRange, InverseDcfResult } from './fair-value-range.model';
import { GapBreakdown } from './gap-breakdown.model';
import { MarketShareYear, RelativeDebtYear } from './market-share-result.model';
import { StudyDeltaResult } from './study-delta-result.model';
import { TrackRecordResult } from './track-record-result.model';
import { Verdict } from './verdict.model';

/**
 * The engine's single output contract (design D1). `notRated: true` means fewer than
 * `minComputableMultiples` were computable (§4 border) — `verdict`/`compositeScore` are then
 * meaningless placeholders and the handler (block 7) MUST NOT persist a study from this result.
 */
export interface EngineResult {
  engineVersion: string;
  compositeScore: number;
  verdict: Verdict;
  notRated: boolean;
  notRatedReason?: string;
  gapBreakdown: GapBreakdown;
  fairValueRange: FairValueRange | null;
  inverseDcf: InverseDcfResult | null;
  marketShare: MarketShareYear[];
  relativeDebt: RelativeDebtYear[];
  trackRecord: TrackRecordResult;
  delta: StudyDeltaResult;
}
