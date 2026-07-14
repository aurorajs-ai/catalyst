import { StudyVerdict } from '../judgment.types';
import { roundToScale } from './round-to-scale';

const VERDICTS: StudyVerdict[] = [
  'HIGHLY_OVERVALUED',
  'OVERVALUED',
  'FAIRLY_VALUED',
  'UNDERVALUED',
  'HIGHLY_UNDERVALUED',
];

export interface HitRateBucket {
  verdict: StudyVerdict;
  /** % of matured ENTER decisions whose 12m `assetReturnPct` was strictly positive. */
  rate: number | null;
  n: number;
}

interface HitRateInput {
  verdict: StudyVerdict;
  /** `decision-review.assetReturnPct` for `horizonMonths: 12`, `null` if not matured yet. */
  assetReturnPct12m: number | null;
}

/**
 * Hit-rate por cubo del baremo (design D5) — exactly the metric V9's `EngineVersionTable`
 * declares DEFERRED. Buckets ALL 5 verdict cubes always; a cube with no matured 12m review stays
 * `n: 0` / `rate: null` (sin-dato), never a fabricated 0%. `> 0` is the "hit" threshold (a return
 * of exactly 0 counts as not positive).
 */
export function computeHitRateByVerdict(enters: HitRateInput[]): HitRateBucket[] {
  return VERDICTS.map((verdict) => {
    const matured = enters.filter((e) => e.verdict === verdict && e.assetReturnPct12m !== null);
    const n = matured.length;
    const rate =
      n === 0
        ? null
        : roundToScale((matured.filter((e) => e.assetReturnPct12m > 0).length / n) * 100, 4);

    return { verdict, rate, n };
  });
}
