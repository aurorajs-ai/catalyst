import { CompanyFinancialsInput } from './company-financials-input.model';
import { StudyDeltaSnapshot } from './study-delta-result.model';

/**
 * The engine's single input contract (design D1, spec "Pure deterministic calculation core").
 * Assembled entirely by `EngineInputAssembler` (block 6) — the engine core never reaches for
 * data on its own. Deliberately contains NO sentiment field anywhere in its shape (ADR-005):
 * contamination of the score by sentiment is structurally impossible, not just avoided by
 * convention.
 */
export interface EngineInput {
  target: CompanyFinancialsInput;
  peers: CompanyFinancialsInput[];
  peerGroupHash: string;
  /** Null when this is the first study of the ticker (design D6: delta becomes null with reason). */
  previousStudy: StudyDeltaSnapshot | null;
}
