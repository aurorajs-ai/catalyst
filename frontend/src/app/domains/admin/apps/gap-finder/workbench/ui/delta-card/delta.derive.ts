/**
 * Pure derivation: `StudyDeltaView` (the parsed `fullReport.delta_vs_previous`) -> the Δ card's
 * render view (spec `report-verdict-header`, "Delta-vs-previous card renders the engine's coarse
 * attribution"; design.md technical check 2). Renders the COARSE dominant-cause attribution the
 * engine persists — never a fabricated per-driver euro breakdown.
 */
import type { StudyDeltaAttribution, StudyDeltaVerdictTransition, StudyDeltaView } from '../../data-access/report.types';

export type DeltaCardVariant = 'no-previous' | 'comparability-warning' | 'normal';
export type DeltaSign = 'positive' | 'negative' | 'neutral';

export interface DeltaCardView {
  variant: DeltaCardVariant;
  attribution: StudyDeltaAttribution | null;
  deltaScore: number | null;
  deltaUpsideBasePct: number | null;
  deltaVerdict: StudyDeltaVerdictTransition | null;
  scoreSign: DeltaSign;
  upsideSign: DeltaSign;
}

function signOf(value: number | null): DeltaSign {
  if (value === null) return 'neutral';
  if (value > 0) return 'positive';
  if (value < 0) return 'negative';
  return 'neutral';
}

export function deriveDeltaView(delta: StudyDeltaView): DeltaCardView {
  if (!delta.hasPrevious) {
    return {
      variant: 'no-previous',
      attribution: null,
      deltaScore: null,
      deltaUpsideBasePct: null,
      deltaVerdict: null,
      scoreSign: 'neutral',
      upsideSign: 'neutral',
    };
  }

  const variant: DeltaCardVariant = delta.comparable === false ? 'comparability-warning' : 'normal';

  return {
    variant,
    attribution: delta.attribution,
    deltaScore: delta.deltaScore,
    deltaUpsideBasePct: delta.deltaUpsideBasePct,
    deltaVerdict: delta.deltaVerdict,
    scoreSign: signOf(delta.deltaScore),
    upsideSign: signOf(delta.deltaUpsideBasePct),
  };
}
