import { KillCriterionEntry, KillCriterionEvaluation, StudyMetrics } from '../judgment.types';
import { toFiniteNumber } from './to-finite-number';

/**
 * Pure evaluator (design D3) — the single source of truth for kill-criteria evaluation, consumed
 * by BOTH `SurveillanceSnapshotHandler` (live view) and `GapFinderSurveillanceService` (daily
 * cron): the view and the scheduler can never disagree because they call the SAME function.
 *
 * Only `auto: true` entries with a COMPLETE `{metric, threshold, direction}` are evaluated:
 * `metric === 'price'` resolves against `livePrice`; any other metric resolves against the
 * matching field of `latestStudy` (read-only — BR-GAPFINDER-004, the study is never mutated here).
 * An `auto: false` entry is always MANUAL (never evaluated). An entry that cannot be resolved
 * (missing/incomplete auto fields, unknown study metric, or no live price for `metric: 'price'`)
 * is UNMEASURABLE — an evaluation MUST never be fabricated.
 */
export function evaluateKillCriteria(
  criteria: KillCriterionEntry[] | null | undefined,
  latestStudy: StudyMetrics | null,
  livePrice: number | null,
): KillCriterionEvaluation[] {
  if (!criteria || criteria.length === 0) {
    return [];
  }

  return criteria.map((entry) => evaluateEntry(entry, latestStudy, livePrice));
}

function evaluateEntry(
  entry: KillCriterionEntry,
  latestStudy: StudyMetrics | null,
  livePrice: number | null,
): KillCriterionEvaluation {
  const triggeredAt = entry.triggeredAt ?? null;

  if (!entry.auto) {
    return { criterion: entry.criterion, auto: false, status: 'MANUAL', triggeredAt };
  }

  const base = {
    criterion: entry.criterion,
    auto: true as const,
    metric: entry.metric,
    threshold: entry.threshold,
    direction: entry.direction,
    triggeredAt,
  };

  if (
    entry.metric === undefined ||
    entry.threshold === undefined ||
    entry.direction === undefined
  ) {
    return { ...base, status: 'UNMEASURABLE' };
  }

  const rawValue = entry.metric === 'price' ? livePrice : latestStudy?.[entry.metric];
  // Normalize at the point of use (HR-ACL-001): Drizzle delivers `numeric` study columns as
  // STRINGS ('4.5000'), which must still evaluate; anything missing, null or non-numeric
  // degrades to the SAME honest UNMEASURABLE outcome (never a coerced fake number).
  const value = toFiniteNumber(rawValue);

  if (value === null) {
    return { ...base, status: 'UNMEASURABLE' };
  }

  const triggered = entry.direction === 'above' ? value > entry.threshold : value < entry.threshold;

  return { ...base, status: triggered ? 'TRIGGERED' : 'OK' };
}
