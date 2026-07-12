/**
 * Pure derivation: `netDebtEbitda` + `peerMedianNetDebtEbitda` -> the debt traffic-light
 * classification (spec `report-verdict-header`, "DebtTrafficLight classifies from the backed
 * ratios with a double yardstick"; design.md technical check 4).
 *
 * The engine does NOT emit a debt classification/flag — it only persists the two ratios (columns)
 * and uses `ENGINE_PARAMETERS.debtPenalty.thresholdOverPeerMedian` to PENALIZE `compositeScore`,
 * not to classify UI. This is therefore a FRONTEND-OWNED derivation (proposal.md "Nota sobre
 * umbrales del semáforo de deuda" — explicitly NOT a business rule; candidate for a future
 * `debtFlag` engine field if these bands become authoritative).
 *
 * Absolute bands (documented constants, cite `plantilla-informe-estudio.md` §5 "¿el ratio de deuda
 * es alto o bajo? — siempre con la doble vara"): conventional equity-research ND/EBITDA leverage
 * bands — <=2x conservative/low, 2-3.5x normal, 3.5-5x elevated, >5x high risk. `null` -> `unknown`
 * (never defaults to "low" — that would fabricate a signal the engine never gave).
 *
 * Relative yardstick: the SAME turn threshold the engine uses to penalize the score
 * (`backend/src/@app/gap-finder/engine/domain/engine-parameters.ts`
 * `debtPenalty.thresholdOverPeerMedian: 1`) — one full turn of ND/EBITDA above/below the peer
 * median. Independent of the absolute band (a company can be absolute "low" yet "above" a very
 * conservative peer group).
 */

export const DEBT_ABSOLUTE_BAND_THRESHOLDS = {
  LOW_MAX: 2,
  NORMAL_MAX: 3.5,
  ELEVATED_MAX: 5,
} as const;

/** Mirrors `engine-parameters.ts` `debtPenalty.thresholdOverPeerMedian` — kept as a local constant
 * (not imported from the backend) because the frontend workspace does not depend on backend source;
 * verified against `engine-parameters.spec.ts` at authoring time. */
export const DEBT_RELATIVE_THRESHOLD_TURNS = 1;

export type DebtAbsoluteLevel = 'low' | 'normal' | 'elevated' | 'high' | 'unknown';
export type DebtRelativePosition = 'below' | 'inline' | 'above' | 'unknown';

export interface DebtTrafficLightView {
  level: DebtAbsoluteLevel;
  relative: DebtRelativePosition;
}

function classifyAbsolute(netDebtEbitda: number | null): DebtAbsoluteLevel {
  if (netDebtEbitda === null) return 'unknown';
  if (netDebtEbitda <= DEBT_ABSOLUTE_BAND_THRESHOLDS.LOW_MAX) return 'low';
  if (netDebtEbitda <= DEBT_ABSOLUTE_BAND_THRESHOLDS.NORMAL_MAX) return 'normal';
  if (netDebtEbitda <= DEBT_ABSOLUTE_BAND_THRESHOLDS.ELEVATED_MAX) return 'elevated';
  return 'high';
}

function classifyRelative(
  netDebtEbitda: number | null,
  peerMedianNetDebtEbitda: number | null,
): DebtRelativePosition {
  if (netDebtEbitda === null || peerMedianNetDebtEbitda === null) return 'unknown';
  if (netDebtEbitda > peerMedianNetDebtEbitda + DEBT_RELATIVE_THRESHOLD_TURNS) return 'above';
  if (netDebtEbitda < peerMedianNetDebtEbitda - DEBT_RELATIVE_THRESHOLD_TURNS) return 'below';
  return 'inline';
}

export function deriveDebtTrafficLight(
  netDebtEbitda: number | null,
  peerMedianNetDebtEbitda: number | null,
): DebtTrafficLightView {
  return {
    level: classifyAbsolute(netDebtEbitda),
    relative: classifyRelative(netDebtEbitda, peerMedianNetDebtEbitda),
  };
}
