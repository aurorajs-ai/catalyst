/**
 * Pure presentational derives for the V7 "Costes de IA" page (design D4/D7/D9/D10). The page owns
 * these (design.md convention: pages own strings/derives, children are dumb renderers) — mirrors
 * `health.derive.ts`'s pairing with its page.
 */
import type { WorkbenchState } from '../../ui/workbench-page-shell/workbench-page-shell.component';

// ─── Shell state (design D10) ───────────────────────────────────────────────

/**
 * `loading` while fetching; `error` after a failed fetch; `empty` when `totalCalls === 0` — UNLIKE
 * `health` (whose sources/crons are always seeded), the AI layer is legitimately inert until an
 * operator triggers AI-backed studies, so `empty` here is a REAL state, not a defect signal
 * (design D10). `normal` otherwise.
 */
export function deriveAiCostsState(args: {
  loading: boolean;
  error: boolean;
  totalCalls: number;
}): WorkbenchState {
  if (args.loading) return 'loading';
  if (args.error) return 'error';
  if (args.totalCalls === 0) return 'empty';
  return 'normal';
}

// ─── Budget threshold + progress (design D7/D9) ─────────────────────────────

/** Presentational constant (design D7) — no key-value, no server-side alert. */
export const AI_BUDGET_THRESHOLD_PCT = 0.8;

/**
 * The amber marker + bell activate only when a budget IS configured (`budgetUsd !== null`) AND
 * month-to-date spend has reached the threshold (design D7/D9). A zero/negative budget never
 * divides — treated the same as "no budget".
 */
export function deriveBudgetThresholdActive(
  monthToDateUsd: number,
  budgetUsd: number | null,
): boolean {
  if (budgetUsd === null || budgetUsd <= 0) return false;
  return monthToDateUsd / budgetUsd >= AI_BUDGET_THRESHOLD_PCT;
}

/**
 * `hlm-progress` percentage, capped at 100 so an overspend never overflows the bar. `null` (design
 * D9) when the budget is unconfigured — the bar renders indeterminate, NEVER a fabricated 0%/100%.
 */
export function deriveBudgetProgressPct(
  monthToDateUsd: number,
  budgetUsd: number | null,
): number | null {
  if (budgetUsd === null || budgetUsd <= 0) return null;
  return Math.min(100, (monthToDateUsd / budgetUsd) * 100);
}

// ─── Cost delta tone (design D4) ────────────────────────────────────────────

export type CostDeltaTone = 'success' | 'destructive' | 'muted';

/**
 * Color for the mean-cost-per-study delta (design D4): a NEGATIVE delta means cost went DOWN
 * (a saving, green/success); a POSITIVE delta means cost went UP (red/destructive). `null` (under
 * two months of data) and an exact `0` both render muted — no color signals a change that did not
 * happen or cannot be measured.
 */
export function deriveCostDeltaTone(delta: number | null): CostDeltaTone {
  if (delta === null || delta === 0) return 'muted';
  return delta < 0 ? 'success' : 'destructive';
}
