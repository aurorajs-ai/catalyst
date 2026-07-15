/**
 * Pure cost aggregators for `gapFinderAiCosts` (design D1/D3/D4/D6, add-gap-finder-ai-costs-view).
 * `ai-usage.aurora.yaml` excludes `sum`/`count` (append-only accounting invariant, D6 of Fase 4A),
 * so every total here is computed in application code from `Get*Handler` rows — exactly the same
 * decision `BudgetCheckService.computeMonthToDate` already made. DOM-free, DI-free, deterministic.
 *
 * Honesty invariant threaded through every function (BR-GAPFINDER-029): a row with `costUsd: null`
 * (no tariff vigente) is EXCLUDED from every sum but COUNTED into `unpricedCalls` — never coerced
 * to `0`, never hidden.
 */
import { roundToScale, toFiniteNumber } from '@app/gap-finder/judgment/domain/evaluators';

// ─── Monthly x provider bucketing (design D2/D3) ────────────────────────────

export interface MonthlyProviderCostBucket {
  month: string;
  provider: string;
  costUsd: number;
  unpricedCalls: number;
}

interface UsageRowForBucketing {
  calledAt: string;
  provider: string;
  costUsd?: unknown;
}

/**
 * Groups rows by `(month, provider)` over the FULL `months` window (ascending UTC month-starts,
 * `ai-costs-window.ts`), filling every combination — including months with zero rows for a
 * provider seen elsewhere in the window — with a real `0`/`0` (design D2: a real zero, never a gap
 * in the stacked-bars series). Providers are derived from the rows themselves; an entirely empty
 * `rows` yields an empty bucket list (nothing to plot, nothing fabricated).
 */
export function bucketMonthlyProviderCosts(
  rows: readonly UsageRowForBucketing[],
  months: readonly string[],
): MonthlyProviderCostBucket[] {
  const providers = Array.from(new Set(rows.map((row) => row.provider))).sort();
  if (providers.length === 0) return [];

  const monthSet = new Set(months);
  const sums = new Map<string, { costUsd: number; unpricedCalls: number }>();

  for (const row of rows) {
    const month = monthStartOfCalledAt(row.calledAt, months);
    if (month === null || !monthSet.has(month)) continue; // outside the window — defensive, the handler already bounds the read

    const key = `${month}::${row.provider}`;
    const bucket = sums.get(key) ?? { costUsd: 0, unpricedCalls: 0 };
    const cost = toFiniteNumber(row.costUsd);

    if (cost === null) {
      bucket.unpricedCalls += 1;
    } else {
      bucket.costUsd += cost;
    }
    sums.set(key, bucket);
  }

  const result: MonthlyProviderCostBucket[] = [];
  for (const month of months) {
    for (const provider of providers) {
      const bucket = sums.get(`${month}::${provider}`) ?? { costUsd: 0, unpricedCalls: 0 };
      result.push({
        month,
        provider,
        // UNROUNDED (F3 fix): rounding each bucket individually made Σround(providers) diverge
        // from round(Σraw) by cents — the chart's latest-month total could disagree with the
        // "gasto del mes" stat. Rounding now happens ONLY at presentation (the tooltip/labels
        // already format via `formatEsNumber`), so Σbuckets === the raw total the stat rounds
        // from, always to the cent.
        costUsd: bucket.costUsd,
        unpricedCalls: bucket.unpricedCalls,
      });
    }
  }
  return result;
}

/** Finds which window month a `calledAt` instant belongs to, or `null` if outside every bucket. */
function monthStartOfCalledAt(calledAt: string, months: readonly string[]): string | null {
  const calledAtMs = new Date(calledAt).getTime();
  let match: string | null = null;

  for (const month of months) {
    const monthMs = new Date(month).getTime();
    if (monthMs <= calledAtMs && (match === null || monthMs > new Date(match).getTime())) {
      match = month;
    }
  }
  return match;
}

// ─── Month spend (design D4 — previous-month priced spend, current month uses BudgetCheckService) ──

/** Sums priced (`costUsd !== null`) rows only — an empty month yields a real `0`, never sin-dato. */
export function computeMonthSpend(rows: readonly { costUsd?: unknown }[]): number {
  const total = rows.reduce((sum, row) => {
    const cost = toFiniteNumber(row.costUsd);
    return cost === null ? sum : sum + cost;
  }, 0);
  return roundToScale(total, 2);
}

// ─── Mean cost per study + delta (design D4) ────────────────────────────────

/**
 * `monthToDateUsd / distinct non-null studyRunId count`. Rows with `studyRunId: null` (cron/
 * out-of-study consumption) still count toward `monthToDateUsd` upstream but NOT toward this
 * denominator. Zero distinct study runs → `null` (never a division by zero, never a fabricated 0).
 */
export function computeMeanCostPerStudy(
  monthToDateUsd: number,
  rows: readonly { studyRunId?: string | null }[],
): number | null {
  const distinctStudyRuns = new Set(
    rows.filter((row) => row.studyRunId !== null && row.studyRunId !== undefined).map((row) => row.studyRunId),
  );
  if (distinctStudyRuns.size === 0) return null;

  return roundToScale(monthToDateUsd / distinctStudyRuns.size, 2);
}

/**
 * `mean(current) - mean(previous)`. `null` (never a fabricated `0`/`+100%`) when EITHER mean is
 * `null` — under two months of data, or a previous month with zero study runs.
 */
export function computeMeanDelta(
  currentMean: number | null,
  previousMean: number | null,
): number | null {
  if (currentMean === null || previousMean === null) return null;
  return roundToScale(currentMean - previousMean, 2);
}

// ─── Per-task breakdown (design D1/D6) ──────────────────────────────────────

export interface TaskCostRow {
  id: string;
  task: string;
  provider: string;
  model: string;
  monthCostUsd: number;
  unitCostUsd: number | null;
  unpricedCalls: number;
}

interface TaskConfigRow {
  id: string;
  task: string;
  provider: string;
  model: string;
}

interface UsageRowForTask {
  task: string;
  costUsd?: unknown;
}

/**
 * Joins each `ai_task_config` row with its `ai_usage` aggregation BY `task` (informative
 * reference, not FK — design.md "Fuentes verificadas"). `unitCostUsd = monthCostUsd / totalCalls`
 * (priced AND unpriced calls — "coste unitario (coste/llamadas)", design D1); a task with zero
 * calls this month yields a real `0` cost and a `null` (never `0`/`NaN`) unit cost.
 */
export function aggregateTaskCosts(
  taskConfigs: readonly TaskConfigRow[],
  currentMonthRows: readonly UsageRowForTask[],
): TaskCostRow[] {
  const byTask = new Map<string, { costUsd: number; unpricedCalls: number; totalCalls: number }>();

  for (const row of currentMonthRows) {
    const bucket = byTask.get(row.task) ?? { costUsd: 0, unpricedCalls: 0, totalCalls: 0 };
    bucket.totalCalls += 1;
    const cost = toFiniteNumber(row.costUsd);
    if (cost === null) {
      bucket.unpricedCalls += 1;
    } else {
      bucket.costUsd += cost;
    }
    byTask.set(row.task, bucket);
  }

  return taskConfigs.map((config) => {
    const bucket = byTask.get(config.task) ?? { costUsd: 0, unpricedCalls: 0, totalCalls: 0 };
    return {
      id: config.id,
      task: config.task,
      provider: config.provider,
      model: config.model,
      monthCostUsd: roundToScale(bucket.costUsd, 2),
      unitCostUsd: bucket.totalCalls === 0 ? null : roundToScale(bucket.costUsd / bucket.totalCalls, 6),
      unpricedCalls: bucket.unpricedCalls,
    };
  });
}

// ─── Available models (design D6) ───────────────────────────────────────────

export interface AiCostsModelOption {
  provider: string;
  model: string;
}

/**
 * DISTINCT `(provider, model)` pairs from `ai_price` rows, first-seen order (`ai_price` IS the
 * catalogue of models with a known tariff — design D6). An empty `ai_price` table yields an empty
 * catalogue: the frontend selector falls back to offering only the task's CURRENT model, never a
 * fabricated alternative.
 */
export function deriveAvailableModels(
  priceRows: readonly { provider: string; model: string }[],
): AiCostsModelOption[] {
  const seen = new Set<string>();
  const result: AiCostsModelOption[] = [];

  for (const row of priceRows) {
    const key = `${row.provider}::${row.model}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ provider: row.provider, model: row.model });
    }
  }
  return result;
}
