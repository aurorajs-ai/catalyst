/**
 * Presentational derives for the V5 "Decisiones y watchlist" page (design D7). The page owns
 * these; child components are dumb renderers. IMPORTANT boundary (design D3): ALL evaluation
 * (kill criteria, price range, latent P/L) is computed by the BACKEND's pure evaluators and
 * arrives in the `gapFinderSurveillanceSnapshot` — nothing here re-evaluates. These functions
 * only map that truth to presentation: shell state, days waiting, color tones, badge kind and
 * the range-track marker position. Sin-dato stays first-class: a null input yields a
 * 'no-data'/'neutral'/null output, never a fabricated 0.
 */
import type { WorkbenchState } from '../../ui/workbench-page-shell/workbench-page-shell.component';

export interface DecisionsStateInput {
  /** An in-flight snapshot refetch (initial resolver data is already available on construct). */
  readonly refetching: boolean;
  /** A failed snapshot fetch. */
  readonly fetchError: boolean;
  readonly watchlist: readonly { readonly degraded: boolean }[];
  readonly positions: readonly { readonly degraded: boolean }[];
  /** `:studyId` present and resolved — the DecisionFlow must render even over an empty snapshot. */
  readonly hasStudyContext: boolean;
}

/**
 * WorkbenchState mapping (spec `decisions-view`): loading → error → empty (only without study
 * context — with a study anchored the flow IS the content) → degraded (any degraded snapshot
 * row) → normal.
 */
export function deriveDecisionsState(input: DecisionsStateInput): WorkbenchState {
  if (input.refetching) return 'loading';
  if (input.fetchError) return 'error';

  const isEmpty = input.watchlist.length === 0 && input.positions.length === 0;
  if (isEmpty && !input.hasStudyContext) return 'empty';

  const anyDegraded =
    input.watchlist.some((row) => row.degraded) || input.positions.some((row) => row.degraded);
  if (anyDegraded) return 'degraded';

  return 'normal';
}

const MS_PER_DAY = 86_400_000;

/** Whole days since the watchlist item was created; null (sin-dato) when unknown. */
export function deriveDaysWaiting(createdAt: string | null | undefined, now: Date): number | null {
  if (!createdAt) return null;

  const created = new Date(createdAt).getTime();
  if (Number.isNaN(created)) return null;

  return Math.max(0, Math.floor((now.getTime() - created) / MS_PER_DAY));
}

export type PnlTone = 'positive' | 'negative' | 'neutral';

/** Latent P/L color tone: success above zero, destructive below, neutral at zero or sin-dato. */
export function deriveLatentPnlTone(latentPnlPct: number | null | undefined): PnlTone {
  if (latentPnlPct === null || latentPnlPct === undefined || latentPnlPct === 0) return 'neutral';
  return latentPnlPct > 0 ? 'positive' : 'negative';
}

export type RangeBadgeKind = 'in-range' | 'out-of-range' | 'no-data';

/** Badge for the watchlist card: the backend's range evaluation or honest sin-dato. */
export function deriveRangeBadge(
  range: { readonly inRange: boolean; readonly distancePct: number } | null | undefined,
): RangeBadgeKind {
  if (!range) return 'no-data';
  return range.inRange ? 'in-range' : 'out-of-range';
}

/**
 * Live-price marker position (0–100, clamped) on the interest-range mini-track. Null when the
 * range or the quote is missing or degenerate — the card renders the track as sin-dato instead
 * of fabricating a band.
 */
export function deriveRangeMarkerPct(
  low: number | null | undefined,
  high: number | null | undefined,
  quote: number | null | undefined,
): number | null {
  if (low == null || high == null || quote == null || high <= low) return null;

  const pct = ((quote - low) / (high - low)) * 100;
  return Math.min(100, Math.max(0, pct));
}

export type KillDotTone = 'ok' | 'triggered' | 'neutral';

/**
 * Kill-criteria dot color from the backend evaluator status (design D3/D7): green OK, amber
 * TRIGGERED, neutral for MANUAL (never evaluated) and UNMEASURABLE (honestly not measurable).
 */
export function deriveKillDotTone(status: string): KillDotTone {
  switch (status) {
    case 'OK':
      return 'ok';
    case 'TRIGGERED':
      return 'triggered';
    default:
      return 'neutral';
  }
}
