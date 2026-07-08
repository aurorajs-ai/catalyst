/**
 * Pure derivation: verdict -> the 5-bar scale view (spec `report-verdict-header`, "VerdictScale
 * renders the 5-level verdict with semantic color"). `study.verdict` is NOT NULL (always present —
 * design.md Decision 3 table), so this function has no no-data branch.
 *
 * Rule (design.md What Changes): the bar matching `study.verdict` is raised and colored
 * semantically; every OTHER bar renders `muted`, regardless of what verdict it represents — a
 * HIGHLY_OVERVALUED study does not tint the (inactive) HIGHLY_UNDERVALUED bar green.
 */
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';

/** Fixed axis: "Muy sobrevalorada" (worst) -> "Muy infravalorada" (best). */
export const VERDICT_SCALE_ORDER: readonly GapFinderStudyVerdictEnum[] = [
  GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED,
  GapFinderStudyVerdictEnum.OVERVALUED,
  GapFinderStudyVerdictEnum.FAIRLY_VALUED,
  GapFinderStudyVerdictEnum.UNDERVALUED,
  GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED,
];

export type VerdictScaleTone = 'destructive' | 'muted' | 'success';

export interface VerdictScaleBar {
  verdict: GapFinderStudyVerdictEnum;
  active: boolean;
  tone: VerdictScaleTone;
}

export interface VerdictScaleView {
  bars: VerdictScaleBar[];
  activeIndex: number;
  activeTone: VerdictScaleTone;
}

/** Semantic tone the ACTIVE bar takes when it represents this verdict (spec: overvalued=destructive,
 * undervalued=success). `FAIRLY_VALUED` has no strong direction, so it stays `muted` even when
 * active — there is no dedicated "neutral" token in the workbench palette (design.md tokens list). */
function toneForVerdict(verdict: GapFinderStudyVerdictEnum): VerdictScaleTone {
  switch (verdict) {
    case GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED:
    case GapFinderStudyVerdictEnum.OVERVALUED:
      return 'destructive';
    case GapFinderStudyVerdictEnum.UNDERVALUED:
    case GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED:
      return 'success';
    default:
      return 'muted';
  }
}

export function deriveVerdictScale(verdict: GapFinderStudyVerdictEnum): VerdictScaleView {
  const activeIndex = VERDICT_SCALE_ORDER.indexOf(verdict);
  const activeTone = toneForVerdict(verdict);

  const bars: VerdictScaleBar[] = VERDICT_SCALE_ORDER.map((barVerdict, index) => {
    const active = index === activeIndex;
    return { verdict: barVerdict, active, tone: active ? activeTone : 'muted' };
  });

  return { bars, activeIndex, activeTone };
}
