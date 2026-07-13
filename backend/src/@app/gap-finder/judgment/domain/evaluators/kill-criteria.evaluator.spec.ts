import { evaluateKillCriteria } from './kill-criteria.evaluator';

describe('evaluateKillCriteria', () => {
  it('TRIGGERS an auto+complete criterion "above" against the latest study metric', () => {
    const result = evaluateKillCriteria(
      [
        {
          criterion: 'ND/EBITDA supera 4x',
          metric: 'netDebtEbitda',
          threshold: 4,
          direction: 'above',
          auto: true,
        },
      ],
      { netDebtEbitda: 4.5 },
      null,
    );

    expect(result).toEqual([
      {
        criterion: 'ND/EBITDA supera 4x',
        auto: true,
        status: 'TRIGGERED',
        metric: 'netDebtEbitda',
        threshold: 4,
        direction: 'above',
        triggeredAt: null,
      },
    ]);
  });

  it('resolves a study metric that arrives as a NUMERIC STRING (Drizzle returns `numeric` columns as strings)', () => {
    // Regression guard, found RED end-to-end: the read model delivers '4.5000', and narrowing
    // strictly to `typeof === 'number'` degraded EVERY study-based criterion to UNMEASURABLE.
    const result = evaluateKillCriteria(
      [
        {
          criterion: 'ND/EBITDA supera 4x',
          metric: 'netDebtEbitda',
          threshold: 4,
          direction: 'above',
          auto: true,
        },
      ],
      { netDebtEbitda: '4.5000' },
      null,
    );

    expect(result[0].status).toBe('TRIGGERED');
  });

  it('a NON-numeric string study metric stays UNMEASURABLE (never coerced into a fake number)', () => {
    const result = evaluateKillCriteria(
      [
        {
          criterion: 'ND/EBITDA supera 4x',
          metric: 'netDebtEbitda',
          threshold: 4,
          direction: 'above',
          auto: true,
        },
      ],
      { netDebtEbitda: 'n/a' },
      null,
    );

    expect(result[0].status).toBe('UNMEASURABLE');
  });

  it('does NOT trigger an auto+complete "above" criterion when the metric is below threshold', () => {
    const result = evaluateKillCriteria(
      [
        {
          criterion: 'ND/EBITDA supera 4x',
          metric: 'netDebtEbitda',
          threshold: 4,
          direction: 'above',
          auto: true,
        },
      ],
      { netDebtEbitda: 2 },
      null,
    );

    expect(result[0].status).toBe('OK');
  });

  it('TRIGGERS a "below" direction criterion when the metric falls under threshold', () => {
    const result = evaluateKillCriteria(
      [
        {
          criterion: 'FCF yield cae de 3%',
          metric: 'fcfYield',
          threshold: 3,
          direction: 'below',
          auto: true,
        },
      ],
      { fcfYield: 2.1 },
      null,
    );

    expect(result[0].status).toBe('TRIGGERED');
  });

  it('resolves metric "price" against the live quote, not the study', () => {
    const result = evaluateKillCriteria(
      [
        {
          criterion: 'Precio cae de 30',
          metric: 'price',
          threshold: 30,
          direction: 'below',
          auto: true,
        },
      ],
      { price: 999 }, // study also carries a "price" field — must be ignored for metric:'price'
      25,
    );

    expect(result[0].status).toBe('TRIGGERED');
  });

  it('a manual (auto: false) criterion is ALWAYS MANUAL, regardless of study or price data', () => {
    const result = evaluateKillCriteria(
      [{ criterion: 'Pierde el CEO fundador', auto: false }],
      { netDebtEbitda: 999 },
      999,
    );

    expect(result).toEqual([
      { criterion: 'Pierde el CEO fundador', auto: false, status: 'MANUAL', triggeredAt: null },
    ]);
  });

  it('an auto entry naming a metric ABSENT from the latest study is UNMEASURABLE, never fabricated', () => {
    const result = evaluateKillCriteria(
      [
        {
          criterion: 'X',
          metric: 'someUnknownMetric',
          threshold: 1,
          direction: 'above',
          auto: true,
        },
      ],
      { netDebtEbitda: 1 },
      null,
    );

    expect(result[0].status).toBe('UNMEASURABLE');
  });

  it('metric "price" with no live quote available is UNMEASURABLE', () => {
    const result = evaluateKillCriteria(
      [{ criterion: 'X', metric: 'price', threshold: 30, direction: 'below', auto: true }],
      null,
      null,
    );

    expect(result[0].status).toBe('UNMEASURABLE');
  });

  it('an auto entry missing threshold/direction is UNMEASURABLE (incomplete, never treated as manual)', () => {
    const result = evaluateKillCriteria(
      [{ criterion: 'X', metric: 'netDebtEbitda', auto: true }],
      { netDebtEbitda: 10 },
      null,
    );

    expect(result[0].status).toBe('UNMEASURABLE');
  });

  it('no latest study at all degrades a study-metric auto entry to UNMEASURABLE', () => {
    const result = evaluateKillCriteria(
      [{ criterion: 'X', metric: 'netDebtEbitda', threshold: 4, direction: 'above', auto: true }],
      null,
      null,
    );

    expect(result[0].status).toBe('UNMEASURABLE');
  });

  it('returns an empty array for null killCriteria', () => {
    expect(evaluateKillCriteria(null, null, null)).toEqual([]);
  });

  it('returns an empty array for undefined killCriteria', () => {
    expect(evaluateKillCriteria(undefined, null, null)).toEqual([]);
  });

  it('returns an empty array for an empty killCriteria array', () => {
    expect(evaluateKillCriteria([], { netDebtEbitda: 1 }, 1)).toEqual([]);
  });

  it('evaluates multiple entries independently, preserving order', () => {
    const result = evaluateKillCriteria(
      [
        { criterion: 'manual one', auto: false },
        {
          criterion: 'auto trigger',
          metric: 'netDebtEbitda',
          threshold: 4,
          direction: 'above',
          auto: true,
        },
        { criterion: 'auto ok', metric: 'peFwd', threshold: 30, direction: 'above', auto: true },
      ],
      { netDebtEbitda: 5, peFwd: 20 },
      null,
    );

    expect(result.map((r) => r.status)).toEqual(['MANUAL', 'TRIGGERED', 'OK']);
  });
});
