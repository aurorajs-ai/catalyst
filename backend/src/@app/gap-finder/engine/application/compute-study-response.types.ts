import { EngineResult, MarketSnapshot } from '../domain/models';
import { EngineAssemblyDegradation } from './engine-assembly.types';

/**
 * Transport-agnostic input of `POST /api/gap-finder/engine/compute` (design D7-D8). Mirrors
 * `AssembleEngineInputRequest` (block 6) plus the `force` flag reserved for parity with the
 * ingestion flow's contract — Fase 3 has no compute cache, so `force` is validated but unused.
 */
export interface ComputeStudyRequest {
  ticker: string;
  asOfDate?: string;
  marketSnapshot?: MarketSnapshot;
  force?: boolean;
}

/**
 * Response contract of the compute flow (design D7): always the full traceable `EngineResult`
 * (PRD O2), plus persistence metadata — `persisted: false` for every `asOfDate` (counterfactual)
 * compute, `persisted: true` with the new `studyId` for a live compute (BR-GAPFINDER-004: a live
 * compute ALWAYS creates a new study, never updates one).
 */
export interface ComputeStudyResponse {
  result: EngineResult;
  companyId: string;
  studyId: string | null;
  persisted: boolean;
  /**
   * FR-18: the assembler's honest-degradation flags, carried through to the API contract on
   * EVERY exit path (live-persisted, asOf non-persisted). A NOT_RATED result must never look like
   * silent "0 computable multiples" without the caller seeing why (e.g. degraded peer snapshots).
   */
  degradation: EngineAssemblyDegradation;
}
