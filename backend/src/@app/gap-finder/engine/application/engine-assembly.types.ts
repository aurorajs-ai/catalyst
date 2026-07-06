import { EngineInput, MarketSnapshot } from '../domain/models';

/** Transport-agnostic input of the assembly step (subset of the compute request, design D2/D8). */
export interface AssembleEngineInputRequest {
  ticker: string;
  /** ISO date (yyyy-MM-dd). Present ⇒ point-in-time mode: knowledge-date filters + snapshot resolution. */
  asOfDate?: string;
  /**
   * OPTIONAL OVERRIDE for the target's snapshot in asOf mode (add-gap-finder-historical-price,
   * design D5 — relaxes Fase 3's mandatory-snapshot rule): when provided it wins over the
   * persisted `historical-price` lookup (e.g. "what if the price had been X", or a date outside
   * the ingested backfill window). Absent, the target resolves from `historical-price`
   * point-in-time. Ignored in live mode (the `ProfileProvider` is the live source).
   */
  marketSnapshot?: MarketSnapshot;
}

/** One annual point (any company) for which no FX rate could be resolved (D5/FR-18). */
export interface FxCoverageGap {
  ticker: string;
  fiscalYear: number;
}

/** Honest-degradation annotations produced while assembling (FR-18: flags, never silent zeros). */
export interface EngineAssemblyDegradation {
  /** asOf mode: financial rows excluded because their filingDate is null (knowledge date unknowable). */
  nullFilingDateExcludedCount: number;
  /** Peers whose market snapshot could not be obtained (asOf mode: all; live mode: profile failures). */
  peersWithoutSnapshot: string[];
  /** Points whose currency has no resolvable FX rate at their fiscal close (Fase 2b, D5) — never fabricated. */
  pointsWithoutFxRate: FxCoverageGap[];
}

/** The assembler's full product: the pure engine input plus persistence/traceability context. */
export interface EngineAssembly {
  engineInput: EngineInput;
  companyId: string;
  previousStudyId: string | null;
  degradation: EngineAssemblyDegradation;
}
