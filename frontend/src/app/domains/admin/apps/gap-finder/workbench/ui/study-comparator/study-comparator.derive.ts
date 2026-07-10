/**
 * Pure Δ math for the `StudyComparator` (design.md TC4, tasks.md 1.4). Compares two studies of the
 * SAME company and yields the 5 rows the comparator table renders. DOM-free and translation-free —
 * the component formats numbers (`formatEsNumber`/`NullableValue`) and supplies translated row
 * labels; this function only computes values and the signed delta.
 *
 * Only `fairValueBase` and `price` get an actual Δ number (design.md: "Δ ... por fila numérica").
 * `verdict` (an enum, not a scalar) and `fairValueRange` (a paired bear/bull range, not a single
 * scalar) carry their values through for display but always render `delta: null` — there is no
 * single meaningful difference to compute for either. `sentiment` is ALWAYS no-data (Phase 6:
 * sentiment percentiles are NULL today, ADR-005/BR-GAPFINDER-012) — never a fabricated figure.
 */
import { type GapFinderStudy } from '@src/src/app/aurora.types';

export type ComparisonRowKind =
  | 'verdict'
  | 'fairValueBase'
  | 'fairValueRange'
  | 'price'
  | 'sentiment';

export type DeltaSign = 'positive' | 'negative' | 'zero' | 'no-data';

export interface ComparisonRangeValue {
  readonly low: number | null;
  readonly high: number | null;
}

export interface ComparisonRow {
  readonly kind: ComparisonRowKind;
  readonly valueA: number | string | ComparisonRangeValue | null;
  readonly valueB: number | string | ComparisonRangeValue | null;
  readonly delta: number | null;
  readonly deltaSign: DeltaSign;
}

function classifySign(delta: number | null): DeltaSign {
  if (delta === null) return 'no-data';
  if (delta > 0) return 'positive';
  if (delta < 0) return 'negative';
  return 'zero';
}

/** `B − A`, or `null` (never `0`) when either side is `null`/`undefined` — a degraded study's NULL
 * metric must never collapse into a fabricated zero delta. */
function numericDelta(a: number | null | undefined, b: number | null | undefined): number | null {
  if (a === null || a === undefined || b === null || b === undefined) return null;
  return b - a;
}

function numericRow(
  kind: ComparisonRowKind,
  a: number | null | undefined,
  b: number | null | undefined,
): ComparisonRow {
  const delta = numericDelta(a, b);
  return {
    kind,
    valueA: a ?? null,
    valueB: b ?? null,
    delta,
    deltaSign: classifySign(delta),
  };
}

/**
 * Returns the two most recent studies by `studyDate`, as `[secondMostRecent, mostRecent]` — the pair
 * `StudyComparator` defaults its A/B selects to. Sorts DEFENSIVELY by `studyDate` itself (mirroring
 * `mapStudyMarkers`'s own defensive sort) rather than trusting the caller's array order: a prior
 * implementation indexed `studies[length - 2]`/`studies[length - 1]`, which silently broke as soon as
 * the caller stopped guaranteeing ascending input. Returns `null` when fewer than two studies are
 * given — nothing to default (the component renders its own degraded state instead).
 */
export function twoMostRecentStudies(
  studies: readonly GapFinderStudy[],
): readonly [GapFinderStudy, GapFinderStudy] | null {
  if (studies.length < 2) return null;

  const sorted = [...studies].sort((a, b) => a.studyDate.localeCompare(b.studyDate));
  return [sorted[sorted.length - 2], sorted[sorted.length - 1]];
}

export function deriveStudyComparison(a: GapFinderStudy, b: GapFinderStudy): ComparisonRow[] {
  return [
    {
      kind: 'verdict',
      valueA: a.verdict,
      valueB: b.verdict,
      delta: null,
      deltaSign: 'no-data',
    },
    numericRow('fairValueBase', a.fairValueBase, b.fairValueBase),
    {
      kind: 'fairValueRange',
      valueA: { low: a.fairValueLow ?? null, high: a.fairValueHigh ?? null },
      valueB: { low: b.fairValueLow ?? null, high: b.fairValueHigh ?? null },
      delta: null,
      deltaSign: 'no-data',
    },
    numericRow('price', a.price, b.price),
    {
      // Fase 6: percentiles de sentimiento NULL (ADR-005/BR-GAPFINDER-012) — "— sin dato" siempre,
      // nunca un número fabricado.
      kind: 'sentiment',
      valueA: null,
      valueB: null,
      delta: null,
      deltaSign: 'no-data',
    },
  ];
}
