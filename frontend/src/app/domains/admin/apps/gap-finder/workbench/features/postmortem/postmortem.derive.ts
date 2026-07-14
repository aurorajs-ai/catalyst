/**
 * Pure presentational derives for the V6 "Post-mortem" page (design D7). The page owns these
 * (design D5/D7: pages own strings/derives, children are dumb renderers).
 */
import type { PostMortem } from '../../data-access/postmortem.graphql';
import type { WorkbenchState } from '../../ui/workbench-page-shell/workbench-page-shell.component';

export type HitRateTone = 'success' | 'chart-2' | 'warning';
export type OmissionCostTone = 'destructive' | 'success';

/** Hit-rate por cubo del baremo: ≥60 verde, ≥50 chart-2, <50 ámbar (design D7 mockup thresholds). */
export function deriveHitRateTone(rate: number | null): HitRateTone | null {
  if (rate === null) return null;
  if (rate >= 60) return 'success';
  if (rate >= 50) return 'chart-2';
  return 'warning';
}

/**
 * Coste de omisión: retorno positivo = te costó descartar (rojo); retorno ≤0 = el descarte fue
 * correcto (verde). `null` (sin matured review) renders no bar at all.
 */
export function deriveOmissionCostTone(meanReturnPct: number | null): OmissionCostTone | null {
  if (meanReturnPct === null) return null;
  return meanReturnPct > 0 ? 'destructive' : 'success';
}

/** Total sample size across every bucket — drives the honest "empty" state (design, Risks). */
export function derivePostMortemTotalN(postMortem: PostMortem): number {
  const { waitEfficacy } = postMortem;
  return (
    postMortem.omissionCostByCategory.reduce((sum, b) => sum + b.n, 0) +
    postMortem.hitRateByVerdict.reduce((sum, b) => sum + b.n, 0) +
    postMortem.positionsPnl.overall.n +
    postMortem.postSaleReturn.n +
    waitEfficacy.reachedExecuted +
    waitEfficacy.reachedNotExecuted +
    waitEfficacy.notReached
  );
}

/**
 * `loading` while fetching; `error` after a failed fetch; `empty` when NO bucket has any data yet
 * (honest "aún no hay horizontes madurados" — not an error, design Risks); `normal` otherwise.
 */
export function derivePostMortemState(args: {
  loading: boolean;
  error: boolean;
  postMortem: PostMortem;
}): WorkbenchState {
  if (args.loading) return 'loading';
  if (args.error) return 'error';
  if (derivePostMortemTotalN(args.postMortem) === 0) return 'empty';
  return 'normal';
}
