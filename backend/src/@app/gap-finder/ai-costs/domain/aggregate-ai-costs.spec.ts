import { roundToScale } from '@app/gap-finder/judgment/domain/evaluators';
import {
  aggregateTaskCosts,
  bucketMonthlyProviderCosts,
  computeMeanCostPerStudy,
  computeMeanDelta,
  computeMonthSpend,
  deriveAvailableModels,
} from './aggregate-ai-costs';

const MONTHS = [
  '2026-05-01T00:00:00.000Z',
  '2026-06-01T00:00:00.000Z',
  '2026-07-01T00:00:00.000Z',
];

describe('bucketMonthlyProviderCosts', () => {
  it('groups rows by (month, provider) using the SAME UTC boundaries as BudgetCheckService — the current-month total must equal checkBudget().monthToDateUsd to the cent', () => {
    const rows = [
      { calledAt: '2026-07-05T00:00:00.000Z', provider: 'anthropic', costUsd: '10.000000' },
      { calledAt: '2026-07-20T00:00:00.000Z', provider: 'anthropic', costUsd: '20.000000' },
      { calledAt: '2026-07-10T00:00:00.000Z', provider: 'openai', costUsd: '5.000000' },
      { calledAt: '2026-06-01T00:00:00.000Z', provider: 'anthropic', costUsd: '1.000000' },
    ];

    const buckets = bucketMonthlyProviderCosts(rows, MONTHS);

    const julyAnthropic = buckets.find((b) => b.month === '2026-07-01T00:00:00.000Z' && b.provider === 'anthropic');
    const julyOpenai = buckets.find((b) => b.month === '2026-07-01T00:00:00.000Z' && b.provider === 'openai');
    // Mirrors budget-check.service.spec.ts's fixture math (10 + 20 = 30) — if bucketing desynced
    // from BudgetCheckService's month boundaries, this would silently drift off 30.
    expect(julyAnthropic?.costUsd).toBe(30);
    expect(julyOpenai?.costUsd).toBe(5);
  });

  it('fills EVERY (month, provider) pair for the whole window — a month with zero rows for a provider seen elsewhere yields a REAL 0, never a gap', () => {
    const rows = [
      { calledAt: '2026-05-15T00:00:00.000Z', provider: 'anthropic', costUsd: '10.000000' },
      { calledAt: '2026-07-15T00:00:00.000Z', provider: 'openai', costUsd: '4.000000' },
    ];

    const buckets = bucketMonthlyProviderCosts(rows, MONTHS);

    // 3 months x 2 distinct providers (anthropic, openai) = 6 buckets total.
    expect(buckets).toHaveLength(6);
    const juneAnthropic = buckets.find((b) => b.month === '2026-06-01T00:00:00.000Z' && b.provider === 'anthropic');
    expect(juneAnthropic).toEqual({ month: '2026-06-01T00:00:00.000Z', provider: 'anthropic', costUsd: 0, unpricedCalls: 0 });
    const mayOpenai = buckets.find((b) => b.month === '2026-05-01T00:00:00.000Z' && b.provider === 'openai');
    expect(mayOpenai).toEqual({ month: '2026-05-01T00:00:00.000Z', provider: 'openai', costUsd: 0, unpricedCalls: 0 });
  });

  it('excludes null-cost rows from the sum but COUNTS them into unpricedCalls (BR-GAPFINDER-029) — never coerced to 0 in the sum', () => {
    const rows = [
      { calledAt: '2026-07-05T00:00:00.000Z', provider: 'anthropic', costUsd: '10.000000' },
      { calledAt: '2026-07-06T00:00:00.000Z', provider: 'anthropic', costUsd: null },
      { calledAt: '2026-07-07T00:00:00.000Z', provider: 'anthropic', costUsd: null },
    ];

    const buckets = bucketMonthlyProviderCosts(rows, MONTHS);
    const julyAnthropic = buckets.find((b) => b.month === '2026-07-01T00:00:00.000Z' && b.provider === 'anthropic');

    expect(julyAnthropic?.costUsd).toBe(10);
    expect(julyAnthropic?.unpricedCalls).toBe(2);
  });

  it('an entirely empty input yields an empty bucket list (no providers seen, nothing to fabricate)', () => {
    expect(bucketMonthlyProviderCosts([], MONTHS)).toEqual([]);
  });

  it('does NOT round each bucket individually (F3 fix) — rounding only happens at presentation, never at the aggregate level', () => {
    const rows = [{ calledAt: '2026-07-05T00:00:00.000Z', provider: 'anthropic', costUsd: '0.334' }];
    const buckets = bucketMonthlyProviderCosts(rows, MONTHS);
    const julyAnthropic = buckets.find(
      (b) => b.month === '2026-07-01T00:00:00.000Z' && b.provider === 'anthropic',
    );
    // Pre-fix this was rounded to 0.33 at the bucket level — the raw value must pass through.
    expect(julyAnthropic?.costUsd).toBe(0.334);
  });

  it('sums to the SAME rounded total as BudgetCheckService.monthToDateUsd would, even for sub-cent-diverging per-provider splits (F3 fix: Σround(providers) previously != round(Σraw))', () => {
    const rows = [
      { calledAt: '2026-07-05T00:00:00.000Z', provider: 'a', costUsd: '0.334' },
      { calledAt: '2026-07-06T00:00:00.000Z', provider: 'b', costUsd: '0.333' },
      { calledAt: '2026-07-07T00:00:00.000Z', provider: 'c', costUsd: '0.333' },
    ];

    const julyBuckets = bucketMonthlyProviderCosts(rows, MONTHS).filter(
      (b) => b.month === '2026-07-01T00:00:00.000Z',
    );
    const rawSumOfBuckets = julyBuckets.reduce((sum, b) => sum + b.costUsd, 0);

    // Raw total (0.334 + 0.333 + 0.333 = 1.000) rounds to 1.00 — the SAME rounded total the
    // "gasto del mes" stat would report for this month. Pre-fix, each bucket was pre-rounded to
    // .33 individually and Σround = 0.99, one cent short of the stat.
    expect(roundToScale(rawSumOfBuckets, 2)).toBe(1);
  });
});

describe('computeMonthSpend', () => {
  it('sums priced rows only, ignoring null costUsd', () => {
    expect(
      computeMonthSpend([{ costUsd: '10.000000' }, { costUsd: null }, { costUsd: '5.500000' }]),
    ).toBe(15.5);
  });

  it('an empty month yields a real 0, never sin-dato', () => {
    expect(computeMonthSpend([])).toBe(0);
  });
});

describe('computeMeanCostPerStudy', () => {
  it('divides the priced month-to-date spend by the count of DISTINCT non-null studyRunId', () => {
    const rows = [
      { studyRunId: 'run-1' },
      { studyRunId: 'run-1' }, // same run, two calls — counted once
      { studyRunId: 'run-2' },
      { studyRunId: null }, // out-of-study consumption (cron) — counts to spend elsewhere, not here
    ];

    expect(computeMeanCostPerStudy(30, rows)).toBe(15);
  });

  it('returns null (never divides by zero) when there are zero distinct study runs this month', () => {
    expect(computeMeanCostPerStudy(30, [{ studyRunId: null }, { studyRunId: null }])).toBeNull();
    expect(computeMeanCostPerStudy(0, [])).toBeNull();
  });
});

describe('computeMeanDelta', () => {
  it('is the signed difference (current - previous) when both means are known', () => {
    expect(computeMeanDelta(15, 20)).toBe(-5);
    expect(computeMeanDelta(20, 15)).toBe(5);
  });

  it('is null (never a fabricated 0 or +100%) when either mean is null — under-2-months / empty-previous-month honesty', () => {
    expect(computeMeanDelta(null, 20)).toBeNull();
    expect(computeMeanDelta(15, null)).toBeNull();
    expect(computeMeanDelta(null, null)).toBeNull();
  });
});

describe('aggregateTaskCosts', () => {
  it('joins each ai_task_config with its ai_usage aggregation by task (month cost, unit cost, unpricedCalls)', () => {
    const taskConfigs = [
      { id: 'cfg-1', task: 'narrative', provider: 'anthropic', model: 'claude-sonnet-4-5' },
      { id: 'cfg-2', task: 'peer-curation', provider: 'openai', model: 'gpt-5' },
    ];
    const currentMonthRows = [
      { task: 'narrative', costUsd: '10.000000' },
      { task: 'narrative', costUsd: '10.000000' },
      { task: 'narrative', costUsd: null },
    ];

    const result = aggregateTaskCosts(taskConfigs, currentMonthRows);

    expect(result).toEqual([
      {
        id: 'cfg-1',
        task: 'narrative',
        provider: 'anthropic',
        model: 'claude-sonnet-4-5',
        monthCostUsd: 20,
        unitCostUsd: expect.closeTo(20 / 3, 6),
        unpricedCalls: 1,
      },
      {
        id: 'cfg-2',
        task: 'peer-curation',
        provider: 'openai',
        model: 'gpt-5',
        monthCostUsd: 0,
        unitCostUsd: null,
        unpricedCalls: 0,
      },
    ]);
  });

  it('a task with zero calls this month yields a real 0 cost and a null (never 0/NaN) unit cost', () => {
    const result = aggregateTaskCosts(
      [{ id: 'cfg-1', task: 'narrative', provider: 'anthropic', model: 'claude-sonnet-4-5' }],
      [],
    );

    expect(result[0].monthCostUsd).toBe(0);
    expect(result[0].unitCostUsd).toBeNull();
  });
});

describe('deriveAvailableModels', () => {
  it('returns the DISTINCT (provider, model) pairs from ai_price rows, in first-seen order', () => {
    const priceRows = [
      { provider: 'anthropic', model: 'claude-sonnet-4-5' },
      { provider: 'openai', model: 'gpt-5' },
      { provider: 'anthropic', model: 'claude-sonnet-4-5' }, // duplicate (another validFrom row)
    ];

    expect(deriveAvailableModels(priceRows)).toEqual([
      { provider: 'anthropic', model: 'claude-sonnet-4-5' },
      { provider: 'openai', model: 'gpt-5' },
    ]);
  });

  it('an empty ai_price table yields an empty catalogue — the caller (selector) falls back to the current model only, never a fabricated option', () => {
    expect(deriveAvailableModels([])).toEqual([]);
  });
});
