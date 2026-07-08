/**
 * Pure derivations for `FairValueRange` (spec `report-verdict-header`, "FairValueRange positions
 * bear/base/bull and current price on a track"): mapping bear/base/bull/price to track positions,
 * and the upside row shown below the track.
 *
 * Honesty rule (design.md Decision 3 table): a `null` fair-value range (degraded study) must NEVER
 * render dots at fabricated positions — `deriveFairValuePositions` signals this via `noData`.
 *
 * `noData` keys off `base` alone, NOT "any leg is null": the engine gates `fairValueHigh` (bull) to
 * `null` when its ROIC/CAGR quality check fails while keeping bear/base valid — the MAJORITY path
 * for a real study. `fairValueBase === null` is the actual "no range at all" signal (mirrors the
 * report page's `degraded` state check). A single gated leg still degrades gracefully: its own
 * percent comes back `null` (the component renders it as "sin dato" instead of a fabricated dot),
 * while the other legs position normally.
 */

export interface FairValueInput {
  low: number | null;
  base: number | null;
  high: number | null;
  price: number | null;
}

export interface FairValuePositions {
  noData: boolean;
  /** 0-100, clamped to the track bounds. `null` only inside the `noData` branch. */
  bearPercent: number | null;
  basePercent: number | null;
  bullPercent: number | null;
  /** `null` when `price` itself is null (defensive — `price` is NOT NULL on a real study). */
  pricePercent: number | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function deriveFairValuePositions({ low, base, high, price }: FairValueInput): FairValuePositions {
  if (base === null) {
    return { noData: true, bearPercent: null, basePercent: null, bullPercent: null, pricePercent: null };
  }

  // A single gated leg (typically bull) still needs two anchors to scale the track against — fall
  // back to `base` for the missing bound so the remaining legs position honestly instead of
  // blanking the whole panel. The gated leg itself stays `null` below (never fabricated).
  const effectiveLow = low ?? base;
  const effectiveHigh = high ?? base;

  const span = effectiveHigh - effectiveLow;
  const toPercent = (value: number): number => {
    // A degenerate range (effectiveLow === effectiveHigh, span 0) has nothing to interpolate along
    // — every point renders at the track's midpoint rather than dividing by zero.
    if (span === 0) return 50;
    return clamp(((value - effectiveLow) / span) * 100, 0, 100);
  };

  return {
    noData: false,
    bearPercent: low === null ? null : toPercent(low),
    basePercent: toPercent(base),
    bullPercent: high === null ? null : toPercent(high),
    pricePercent: price === null ? null : toPercent(price),
  };
}

export interface UpsideRow {
  bearPct: number | null;
  basePct: number | null;
  bullPct: number | null;
}

export interface UpsideRowInput extends FairValueInput {
  /** The persisted `study.upsideBasePct` — preferred over recomputing base upside from
   * `fairValueBase`/`price` so the row never drifts from the number the rest of the app (evolution
   * series, VerdictScale margin-of-safety) reads. */
  upsideBasePct?: number | null;
}

function computeUpsidePct(value: number | null, price: number | null): number | null {
  if (value === null || price === null || price === 0) return null;
  return ((value - price) / price) * 100;
}

export function deriveUpsideRow({
  low,
  base,
  high,
  price,
  upsideBasePct = null,
}: UpsideRowInput): UpsideRow {
  return {
    bearPct: computeUpsidePct(low, price),
    basePct: upsideBasePct !== null ? upsideBasePct : computeUpsidePct(base, price),
    bullPct: computeUpsidePct(high, price),
  };
}

/**
 * The absolute `fairValueLow/Base/High` figures shown under each dot (design capture
 * `03-v3-informe.png`: "32,10 / 48,60 / 61,20" above the bear/base/bull labels), alongside the
 * upside-% row `deriveUpsideRow` already produces — the design shows BOTH, not one or the other.
 * A dedicated (trivial) passthrough function, not inline `low()`/`base()`/`high()` reads in the
 * template, so the same honesty rule as the rest of this file is enforced in one tested place: a
 * gated leg (e.g. `high === null` on the majority bull-gated path) renders `null` here too, never a
 * fabricated figure.
 */
export interface AbsoluteValueRow {
  bearValue: number | null;
  baseValue: number | null;
  bullValue: number | null;
}

export function deriveAbsoluteValueRow({
  low,
  base,
  high,
}: Pick<FairValueInput, 'low' | 'base' | 'high'>): AbsoluteValueRow {
  return { bearValue: low, baseValue: base, bullValue: high };
}
