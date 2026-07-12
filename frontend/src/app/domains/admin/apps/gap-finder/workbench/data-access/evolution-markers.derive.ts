/**
 * Pure study/decision -> marker projections (design.md TC5, tasks.md 1.2). Feed the two `scatter`
 * series `buildEvolutionOption` overlays on the price line — no DOM, no ECharts here, only the data
 * mapping, so this stays testable without a browser (mirrors `monotonicity-chart.options.ts`'s
 * DOM-free convention).
 */
import {
  GapFinderDecisionOutcomeEnum,
  GapFinderStudyVerdictEnum,
  type GapFinderDecision,
  type GapFinderStudy,
} from '@src/src/app/aurora.types';

/** Semantic color role, resolved to an actual token value by the component (TC5). */
export type MarkerColorRole = 'destructive' | 'muted' | 'success';

export interface StudyMarker {
  readonly date: string;
  readonly price: number;
  readonly colorRole: MarkerColorRole;
  /** `S1..Sn`, assigned in chronological (studyDate ascending) order. */
  readonly label: string;
}

export interface DecisionMarker {
  readonly date: string;
  readonly price: number;
  readonly label: string;
}

/**
 * Spanish defaults for each decision outcome's marker label ("Etiqueta por desenlace" — a WAIT or
 * DISCARD decision must never render as "Entrada"; the label is the ONLY visual distinction between
 * outcomes on the chart — the diamond symbol and `--foreground` color stay the same for all three,
 * per design). The page overrides this via i18n (`gap-finder.evolution.DecisionOutcome*`); this
 * constant is the fallback `mapDecisionMarkers` uses when no translated map is supplied, following
 * the same default-labels-object convention as `DEFAULT_VERDICT_LABELS`/`DEFAULT_COMPARISON_ROW_LABELS`
 * elsewhere in this workbench.
 */
export const DEFAULT_DECISION_OUTCOME_LABELS: Record<GapFinderDecisionOutcomeEnum, string> = {
  [GapFinderDecisionOutcomeEnum.ENTER]: 'Entrada',
  [GapFinderDecisionOutcomeEnum.WAIT]: 'Espera',
  [GapFinderDecisionOutcomeEnum.DISCARD]: 'Descarte',
};

/**
 * Same semantic ramp `monotonicity-chart.options.ts` uses for the 5-value verdict enum:
 * HIGHLY_OVERVALUED/OVERVALUED lean destructive, FAIRLY_VALUED is neutral, UNDERVALUED/
 * HIGHLY_UNDERVALUED lean success.
 */
const VERDICT_COLOR_ROLE: Record<GapFinderStudyVerdictEnum, MarkerColorRole> = {
  [GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED]: 'destructive',
  [GapFinderStudyVerdictEnum.OVERVALUED]: 'destructive',
  [GapFinderStudyVerdictEnum.FAIRLY_VALUED]: 'muted',
  [GapFinderStudyVerdictEnum.UNDERVALUED]: 'success',
  [GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED]: 'success',
};

/**
 * Projects each study to a circle marker at `[studyDate, price]`, labeled `S1..Sn` in CHRONOLOGICAL
 * order regardless of input order (the resolver fetches ascending already, but this function does
 * not trust that — it sorts defensively so the labeling is correct even if the caller changes).
 */
export function mapStudyMarkers(studies: GapFinderStudy[]): StudyMarker[] {
  const sorted = [...studies].sort((a, b) => a.studyDate.localeCompare(b.studyDate));

  return sorted.map((study, index) => ({
    date: study.studyDate,
    price: study.price,
    colorRole: VERDICT_COLOR_ROLE[study.verdict],
    label: `S${index + 1}`,
  }));
}

/**
 * Projects each decision to a diamond marker anchored at the MOTIVATING study's `studyDate`
 * (BR-GAPFINDER-001: point-in-time anchor, never "today") x `priceAtDecision`. Reads the eager-loaded
 * `decision.study` first; if absent (design.md TC2's degraded case — the nested relation did not
 * come back populated), falls back to cross-referencing the already-fetched studies by `studyId` via
 * the optional `studiesById` map. A decision that resolves neither way is DROPPED, never plotted at a
 * fabricated coordinate (e.g. "today").
 *
 * Labels EACH marker BY ITS REAL OUTCOME ("Etiqueta por desenlace") via `outcomeLabels`, defaulting
 * to `DEFAULT_DECISION_OUTCOME_LABELS` — a WAIT or DISCARD decision must never render as "Entrada".
 * An outcome missing from the supplied map degrades to an empty label, never a fabricated one.
 */
export function mapDecisionMarkers(
  decisions: GapFinderDecision[],
  studiesById?: ReadonlyMap<string, GapFinderStudy>,
  outcomeLabels: Record<GapFinderDecisionOutcomeEnum, string> = DEFAULT_DECISION_OUTCOME_LABELS,
): DecisionMarker[] {
  const markers: DecisionMarker[] = [];

  for (const decision of decisions) {
    const date = decision.study?.studyDate ?? studiesById?.get(decision.studyId)?.studyDate ?? null;
    const price = decision.priceAtDecision;

    if (date === null || price === null || price === undefined) continue;

    markers.push({ date, price, label: outcomeLabels[decision.outcome] ?? '' });
  }

  return markers;
}
