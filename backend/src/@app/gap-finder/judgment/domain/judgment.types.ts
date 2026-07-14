/**
 * Hand-maintained — transport-agnostic contract of the `judgment` protocol-flow (design D2-D6 of
 * add-gap-finder-decisions-watchlist). Domain layer: no framework import, no `@api/graphql`
 * dependency — the composite/sub-handlers and the resolvers map GraphQL enums onto these plain
 * string unions at the boundary (calque `pipeline/domain/pipeline.types.ts`).
 */

/** Mirrors `GapFinderDecisionOutcomeEnum` (decision.aurora.yaml). */
export type DecisionOutcome = 'DISCARD' | 'WAIT' | 'ENTER';

/** Mirrors `GapFinderDecisionDiscardCategoryEnum`. */
export type DiscardCategory = 'DEBT' | 'MOAT' | 'VALUATION' | 'COMPLEXITY' | 'SECTOR' | 'OTHER';

/** Mirrors `GapFinderDecisionWaitKindEnum`. */
export type WaitKind = 'VALUATION' | 'TIMING';

/** Mirrors `GapFinderPositionExitReasonEnum` — all SIX schema values (design D6, mockup shows 5). */
export type ExitReason =
  | 'THESIS_FULFILLED'
  | 'KILL_CRITERION'
  | 'STOP'
  | 'BETTER_OPPORTUNITY'
  | 'MISTAKE_ADMITTED'
  | 'LIQUIDITY_NEED';

/** Mirrors `GapFinderStudyVerdictEnum` (study.aurora.yaml) — 5 baremo cubes (add-gap-finder-postmortem-review). */
export type StudyVerdict =
  | 'HIGHLY_OVERVALUED'
  | 'OVERVALUED'
  | 'FAIRLY_VALUED'
  | 'UNDERVALUED'
  | 'HIGHLY_UNDERVALUED';

/** Mirrors `GapFinderWatchlistItemStatusEnum` (watchlist-item.aurora.yaml, add-gap-finder-postmortem-review). */
export type WatchlistItemStatus = 'WAITING' | 'ALERTED' | 'CONVERTED' | 'ARCHIVED';

export type KillCriterionDirection = 'above' | 'below';

/**
 * One entry of `decision.killCriteria` (jsonb array, decision.aurora.yaml). `auto: true` entries
 * require `metric`/`threshold`/`direction` to be evaluable (design D3) — an incomplete auto entry
 * degrades to UNMEASURABLE rather than being treated as manual.
 */
export interface KillCriterionEntry {
  criterion: string;
  auto: boolean;
  metric?: string;
  threshold?: number;
  direction?: KillCriterionDirection;
  triggeredAt?: string | null;
}

interface RecordDecisionBaseInput {
  studyId: string;
  companyId: string;
  comment: string;
  ownThesis?: string;
  killCriteria?: KillCriterionEntry[];
}

export interface RecordDiscardInput extends RecordDecisionBaseInput {
  outcome: 'DISCARD';
  discardCategory: DiscardCategory;
}

export interface RecordWaitInput extends RecordDecisionBaseInput {
  outcome: 'WAIT';
  waitKind: WaitKind;
  /** Required (low < high) when `waitKind` is VALUATION; absent for TIMING. */
  interestPriceLow?: number;
  interestPriceHigh?: number;
  nextEarnings?: string;
  /** Free-form watchlist notes (watchlist-item.notes) — distinct from `comment` (design D6). */
  notes?: string;
}

export interface RecordEnterInput extends RecordDecisionBaseInput {
  outcome: 'ENTER';
  /** Manually-keyed fill price (design D5) — distinct from server-resolved `priceAtDecision`. */
  entryPrice: number;
  quantity: number;
  /** ISO date of the ENTRY event; defaults to today when omitted. */
  eventDate?: string;
  benchmarkSector?: string;
  /** Defaults to 'SPY' (design D5) when omitted. */
  benchmarkMarket?: string;
}

export type RecordDecisionInput = RecordDiscardInput | RecordWaitInput | RecordEnterInput;

/** Default `benchmarkMarket` when the ENTER panel leaves it blank (design D5). */
export const DEFAULT_BENCHMARK_MARKET = 'SPY';

export interface RecordDecisionResponse {
  decisionId: string;
  outcome: DecisionOutcome;
  watchlistItemId?: string;
  positionId?: string;
  positionEventId?: string;
}

export interface ClosePositionInput {
  positionId: string;
  eventDate: string;
  exitPrice: number;
  exitReason: ExitReason;
  /** Required only when `exitReason === 'KILL_CRITERION'` (design D6). */
  exitKillCriterion?: string;
}

export interface ClosePositionResponse {
  positionId: string;
  status: 'CLOSED';
  realizedPnl: number;
  realizedPnlPct: number;
}

// ————————————————————————————————————————————————————————————————————————
// Evaluators (design D3) — shared by SurveillanceSnapshotHandler and the cron service.
// ————————————————————————————————————————————————————————————————————————

export type KillCriterionStatus = 'OK' | 'TRIGGERED' | 'UNMEASURABLE' | 'MANUAL';

export interface KillCriterionEvaluation {
  criterion: string;
  auto: boolean;
  status: KillCriterionStatus;
  metric?: string;
  threshold?: number;
  direction?: KillCriterionDirection;
  triggeredAt?: string | null;
}

export interface PriceRangeEvaluation {
  inRange: boolean;
  /** Relative distance to the nearest range edge, as a percentage of the live price. */
  distancePct: number;
}

export interface LatentPnlResult {
  latentPnl: number;
  latentPnlPct: number;
}

export interface RealizedPnlResult {
  /** Rounded to schema scale [18,2] (position.aurora.yaml) before persisting. */
  realizedPnl: number;
  /** Rounded to schema scale [8,4] (position.aurora.yaml) before persisting. */
  realizedPnlPct: number;
}

/**
 * A study-like object whose `killCriteria[].metric` names index into it (e.g. `netDebtEbitda`,
 * `peFwd`). Deliberately untyped beyond `Record<string, unknown>` — the evaluator narrows each
 * looked-up value to `number` at the point of use (HR-ACL-001: no interface-shaped cast of the
 * canonical `@api/graphql` `GapFinderStudy` entity). Kept framework-free (no `@api/graphql`
 * import) so this domain layer has zero dependency on the transport type.
 */
export type StudyMetrics = Record<string, unknown>;

// ————————————————————————————————————————————————————————————————————————
// gapFinderSurveillanceSnapshot (design D3) — read model for the live view.
// ————————————————————————————————————————————————————————————————————————

export interface SurveillanceCompanySummary {
  id: string;
  ticker: string;
  name?: string | null;
}

export interface SurveillanceDecisionSummary {
  id: string;
  outcome: DecisionOutcome;
  comment: string;
  waitKind?: WaitKind | null;
  interestPriceLow?: number | null;
  interestPriceHigh?: number | null;
  ownThesis?: string | null;
  killCriteria?: KillCriterionEntry[] | null;
  priceAtDecision: number;
}

export interface SurveillanceWatchlistRow {
  watchlistItemId: string;
  status: 'WAITING' | 'ALERTED';
  createdAt: string | null;
  nextEarnings?: string | null;
  notes?: string | null;
  company: SurveillanceCompanySummary;
  decision: SurveillanceDecisionSummary;
  quote: number | null;
  degraded: boolean;
  range: PriceRangeEvaluation | null;
  killCriteria: KillCriterionEvaluation[];
  earningsNear: boolean;
}

export interface SurveillancePositionRow {
  positionId: string;
  company: SurveillanceCompanySummary;
  decision: SurveillanceDecisionSummary;
  entryPrice: number;
  quantity: number;
  quote: number | null;
  degraded: boolean;
  latentPnl: LatentPnlResult | null;
  killCriteria: KillCriterionEvaluation[];
}

export interface SurveillanceSnapshot {
  watchlist: SurveillanceWatchlistRow[];
  positions: SurveillancePositionRow[];
}
