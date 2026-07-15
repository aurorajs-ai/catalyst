/**
 * TDD spec for the V7 "Costes de IA" pure derives (design D7/D9/D10, add-gap-finder-ai-costs-view).
 * No DOM, no Apollo — pure functions over already-fetched data (calques `health.derive.spec.ts`).
 */
import {
  AI_BUDGET_THRESHOLD_PCT,
  deriveAiCostsState,
  deriveBudgetProgressPct,
  deriveBudgetThresholdActive,
  deriveCostDeltaTone,
} from './ai-costs.derive';

describe('deriveAiCostsState', () => {
  it('is "loading" while fetching, regardless of totalCalls', () => {
    expect(deriveAiCostsState({ loading: true, error: false, totalCalls: 0 })).toBe('loading');
  });

  it('is "error" after a failed fetch', () => {
    expect(deriveAiCostsState({ loading: false, error: true, totalCalls: 5 })).toBe('error');
  });

  it('is "empty" when totalCalls === 0 — a LEGITIMATE empty state (design D10, unlike health)', () => {
    expect(deriveAiCostsState({ loading: false, error: false, totalCalls: 0 })).toBe('empty');
  });

  it('is "normal" when there is at least one call', () => {
    expect(deriveAiCostsState({ loading: false, error: false, totalCalls: 1 })).toBe('normal');
  });
});

describe('deriveBudgetThresholdActive', () => {
  it('is false when the budget is unconfigured (null) — never a fabricated ratio (design D9)', () => {
    expect(deriveBudgetThresholdActive(50, null)).toBe(false);
  });

  it(`is false below the ${AI_BUDGET_THRESHOLD_PCT * 100}% threshold`, () => {
    expect(deriveBudgetThresholdActive(79, 100)).toBe(false);
  });

  it('is true AT and above the threshold (boundary inclusive)', () => {
    expect(deriveBudgetThresholdActive(80, 100)).toBe(true);
    expect(deriveBudgetThresholdActive(95, 100)).toBe(true);
  });

  it('is false for a zero/negative budget (never divides by zero)', () => {
    expect(deriveBudgetThresholdActive(10, 0)).toBe(false);
  });
});

describe('deriveBudgetProgressPct', () => {
  it('returns null when the budget is unconfigured — the bar renders indeterminate, never 0%/100% (design D9)', () => {
    expect(deriveBudgetProgressPct(50, null)).toBeNull();
  });

  it('computes the percentage, capped at 100 (overspend does not overflow the bar)', () => {
    expect(deriveBudgetProgressPct(50, 100)).toBe(50);
    expect(deriveBudgetProgressPct(150, 100)).toBe(100);
  });

  it('returns 0 (a real number, NOT null) when a budget IS configured and month-to-date spend is exactly 0 — F1 falsy-zero fix: the caller must distinguish this from "unconfigured"', () => {
    expect(deriveBudgetProgressPct(0, 100)).toBe(0);
  });

  it('returns null for a zero/negative budget (never a division by zero)', () => {
    expect(deriveBudgetProgressPct(10, 0)).toBeNull();
  });
});

describe('deriveCostDeltaTone', () => {
  it('is "muted" (no color) when the delta is null — under two months of data (design D4)', () => {
    expect(deriveCostDeltaTone(null)).toBe('muted');
  });

  it('is "success" (green) when the delta is negative — cost went DOWN, a saving', () => {
    expect(deriveCostDeltaTone(-5)).toBe('success');
  });

  it('is "destructive" (red) when the delta is positive — cost went UP', () => {
    expect(deriveCostDeltaTone(5)).toBe('destructive');
  });

  it('is "muted" for an exact zero delta (no change)', () => {
    expect(deriveCostDeltaTone(0)).toBe('muted');
  });
});
