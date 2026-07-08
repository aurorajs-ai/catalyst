/**
 * Pure derivation: `upsideBasePct` -> a sign classification for the margin-of-safety row rendered
 * below the VerdictScale (design.md Decision 3). Number formatting itself (es-ES digits) is left to
 * `NullableValue`/`formatEsNumber` at the component layer — mirrors `SpreadMicrobars`, which derives
 * the raw value and lets the component format + color it.
 */
export type MarginOfSafetySign = 'positive' | 'negative' | 'neutral';

export interface MarginOfSafetyView {
  /** Pass-through of the input — `null` only when the source was `null` (never a fabricated 0). */
  value: number | null;
  sign: MarginOfSafetySign;
}

export function deriveMarginOfSafety(upsideBasePct: number | null): MarginOfSafetyView {
  if (upsideBasePct === null) return { value: null, sign: 'neutral' };
  if (upsideBasePct > 0) return { value: upsideBasePct, sign: 'positive' };
  if (upsideBasePct < 0) return { value: upsideBasePct, sign: 'negative' };
  return { value: upsideBasePct, sign: 'neutral' };
}
