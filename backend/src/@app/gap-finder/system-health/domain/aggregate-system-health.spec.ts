import { STALE_RUN_MINUTES } from '@app/gap-finder/shared/services';
import {
  aggregateFxFreshness,
  aggregateQuarantine,
  aggregateRecentFailures,
  aggregateStuckRuns,
  buildCronHealthRows,
  deriveCronLastStatus,
  mapSourceRegistryRow,
} from './aggregate-system-health';
import { GAP_FINDER_CRON_CATALOG } from './gap-finder-cron-catalog';

describe('mapSourceRegistryRow', () => {
  it('maps a source_registry row, defaulting nullable fields and coercing capabilities', () => {
    expect(
      mapSourceRegistryRow({
        code: 'fmp',
        isActive: true,
        health: 'UNKNOWN',
        lastHealthcheck: null,
        lastLatencyMs: null,
        capabilities: ['fundamentals', 'profile'],
      }),
    ).toEqual({
      code: 'fmp',
      isActive: true,
      health: 'UNKNOWN',
      lastHealthcheck: null,
      lastLatencyMs: null,
      capabilities: ['fundamentals', 'profile'],
    });
  });
});

describe('deriveCronLastStatus', () => {
  it('derives "ok" from an "ok:"-prefixed result', () => {
    expect(deriveCronLastStatus('ok: 2 healthy, 0 degraded, 0 down')).toBe('ok');
  });

  it('derives "error" from an "error:"-prefixed result', () => {
    expect(deriveCronLastStatus('error: boom')).toBe('error');
  });

  it('derives "unknown" for a null stamp (never ran) — never fabricated', () => {
    expect(deriveCronLastStatus(null)).toBe('unknown');
  });
});

describe('buildCronHealthRows', () => {
  it('joins the code catalogue with the read stamps; a null stamp still yields a present row', () => {
    const stamps = new Map([
      ['surveillance', { lastRunAt: '2026-07-14T06:00:00.000Z', lastResult: 'ok: 1 alerted' }],
    ]);

    const rows = buildCronHealthRows(GAP_FINDER_CRON_CATALOG, stamps, () => undefined);

    expect(rows).toHaveLength(GAP_FINDER_CRON_CATALOG.length);
    const surveillance = rows.find((r) => r.job === 'surveillance');
    expect(surveillance).toEqual({
      job: 'surveillance',
      cronExpression: '0 6 * * *',
      enabled: true,
      lastRunAt: '2026-07-14T06:00:00.000Z',
      lastResult: 'ok: 1 alerted',
      lastStatus: 'ok',
    });
    const neverRun = rows.find((r) => r.job === 'sourceHealthcheck');
    expect(neverRun).toEqual({
      job: 'sourceHealthcheck',
      cronExpression: '*/15 * * * *',
      enabled: true,
      lastRunAt: null,
      lastResult: null,
      lastStatus: 'unknown',
    });
  });

  it('enabled reflects the env gate — "false" disables, anything else (incl. unset) is ON by default', () => {
    const rows = buildCronHealthRows(GAP_FINDER_CRON_CATALOG, new Map(), (key) =>
      key === 'GAP_FINDER_SURVEILLANCE_ENABLED' ? 'false' : undefined,
    );

    expect(rows.find((r) => r.job === 'surveillance')?.enabled).toBe(false);
    expect(rows.find((r) => r.job === 'shadowReview')?.enabled).toBe(true);
  });
});

describe('aggregateStuckRuns', () => {
  const NOW = new Date('2026-07-14T12:00:00.000Z');

  function minutesAgo(minutes: number): string {
    return new Date(NOW.getTime() - minutes * 60_000).toISOString();
  }

  it('includes ONLY runs older than staleRunMinutes (a fresh run is excluded)', () => {
    const rows = aggregateStuckRuns(
      [
        {
          id: 'stale',
          ticker: 'AAPL',
          status: 'RUNNING',
          currentStep: 'CALCULATION',
          updatedAt: minutesAgo(31),
        },
        {
          id: 'fresh',
          ticker: 'MSFT',
          status: 'RUNNING',
          currentStep: 'PEERS',
          updatedAt: minutesAgo(5),
        },
      ],
      30,
      NOW,
    );

    expect(rows).toEqual([
      {
        id: 'stale',
        ticker: 'AAPL',
        status: 'RUNNING',
        currentStep: 'CALCULATION',
        updatedAt: minutesAgo(31),
      },
    ]);
  });

  it('FAILS if the threshold were duplicated/desynced from the janitor (regression guard)', () => {
    // Imports the janitor's REAL exported constant — a literal `30` here would pass even if the
    // janitor's own STALE_RUN_MINUTES drifted to a different value, defeating the guard's purpose.
    const rows = aggregateStuckRuns(
      [
        {
          id: 'r',
          ticker: 'A',
          status: 'QUEUED',
          currentStep: null,
          updatedAt: minutesAgo(STALE_RUN_MINUTES),
        },
      ],
      STALE_RUN_MINUTES,
      NOW,
    );
    expect(rows).toEqual([]);
  });
});

describe('aggregateRecentFailures', () => {
  const NOW = new Date('2026-07-14T12:00:00.000Z');

  function daysAgo(days: number): string {
    return new Date(NOW.getTime() - days * 24 * 60 * 60_000).toISOString();
  }

  it('counts only failures within the window and exposes the MOST RECENT error', () => {
    const result = aggregateRecentFailures(
      [
        { finishedAt: daysAgo(1), error: 'network timeout' },
        { finishedAt: daysAgo(3), error: 'rate limited' },
        { finishedAt: daysAgo(10), error: 'stale, outside window' },
      ],
      7,
      NOW,
    );

    expect(result).toEqual({ count: 2, lastError: 'network timeout' });
  });

  it('an empty failure set yields a real 0, lastError null (not sin-dato ambiguity)', () => {
    expect(aggregateRecentFailures([], 7, NOW)).toEqual({ count: 0, lastError: null });
  });
});

describe('aggregateQuarantine', () => {
  it('groups by (ruleViolated, source) with correct counts and a real total', () => {
    const result = aggregateQuarantine([
      { ruleViolated: 'revenue must be >= 0', source: 'fmp' },
      { ruleViolated: 'revenue must be >= 0', source: 'fmp' },
      { ruleViolated: 'fiscalYear out of range', source: 'fred' },
    ]);

    expect(result.total).toBe(3);
    expect(result.groups).toEqual(
      expect.arrayContaining([
        { ruleViolated: 'revenue must be >= 0', source: 'fmp', count: 2 },
        { ruleViolated: 'fiscalYear out of range', source: 'fred', count: 1 },
      ]),
    );
  });

  it('an empty tray yields a real 0 total, not sin-dato (design D5)', () => {
    expect(aggregateQuarantine([])).toEqual({ total: 0, groups: [] });
  });
});

describe('aggregateFxFreshness', () => {
  it('returns the most recent row per pair by rateDate', () => {
    const result = aggregateFxFreshness([
      { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2026-07-10', ingestedAt: 't1' },
      { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2026-07-12', ingestedAt: 't2' },
      { baseCurrency: 'JPY', quoteCurrency: 'USD', rateDate: '2026-07-11', ingestedAt: 't3' },
    ]);

    expect(result).toEqual(
      expect.arrayContaining([
        { pair: 'EUR/USD', rateDate: '2026-07-12', ingestedAt: 't2' },
        { pair: 'JPY/USD', rateDate: '2026-07-11', ingestedAt: 't3' },
      ]),
    );
    expect(result).toHaveLength(2);
  });

  it('an empty fx_rate table yields [] — never a fabricated pair', () => {
    expect(aggregateFxFreshness([])).toEqual([]);
  });
});
