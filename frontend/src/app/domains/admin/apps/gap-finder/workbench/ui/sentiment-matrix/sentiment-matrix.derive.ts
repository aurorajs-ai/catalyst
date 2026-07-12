/**
 * Pure derivation: `study.verdict` (5-enum) -> the SentimentMatrix ROW (3-bucket valuation axis).
 * V3 report layout, "Matriz valoración × sentimiento" (design_handoff_valuation_gap_finder/README.md
 * §V3): rows = Sobrevalorada / En precio / Infravalorada, collapsing the 5-level verdict scale the
 * same way `VerdictScale`'s tone mapping does (HIGHLY_OVERVALUED+OVERVALUED, FAIRLY_VALUED,
 * UNDERVALUED+HIGHLY_UNDERVALUED) — see `verdict-scale.derive.ts` `toneForVerdict`.
 *
 * The COLUMN (sentiment bucket: Negativo/Neutro/Positivo) has NO derivation here on purpose: the
 * percentile -> bucket mapping does not exist anywhere in the engine or the business-rules catalog
 * today, and `marketSentimentPct`/`sectorSentimentPct`/`assetSentimentPct` are `null` in this phase
 * (sentiment layer not built — ADR-005 / BR-GAPFINDER-012, same note as `SentimentPercentiles`).
 * Inventing a threshold here would fabricate a signal the engine never gave. The
 * `SentimentMatrix` component therefore takes the column as an opaque, always-null input today and
 * renders the grid honestly with a "sin dato de sentimiento" note instead of a highlighted cell.
 */
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';

export type ValuationRow = 'overvalued' | 'fair' | 'undervalued';

export function deriveValuationRow(
  verdict: GapFinderStudyVerdictEnum | null,
): ValuationRow | null {
  switch (verdict) {
    case GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED:
    case GapFinderStudyVerdictEnum.OVERVALUED:
      return 'overvalued';
    case GapFinderStudyVerdictEnum.FAIRLY_VALUED:
      return 'fair';
    case GapFinderStudyVerdictEnum.UNDERVALUED:
    case GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED:
      return 'undervalued';
    default:
      return null;
  }
}
