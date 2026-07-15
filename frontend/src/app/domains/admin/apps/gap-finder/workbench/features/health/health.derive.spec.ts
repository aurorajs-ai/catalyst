import { GapFinderSourceRegistryHealthEnum } from '@src/src/app/aurora.types';
import type { FxFreshness, PipelineHealth } from '../../data-access/system-health.graphql';
import {
  deriveCronStatusLabelKey,
  deriveCronStatusTone,
  deriveHealthShellState,
  deriveLatencyLabel,
  derivePipelineIsClean,
  deriveQuarantineTone,
  deriveRelativeAgeEs,
  deriveSourceHealthLabelKey,
  deriveSourceHealthTone,
  deriveSourceType,
  sortFxFreshnessByPair,
  SOURCE_TYPE,
  truncateError,
} from './health.derive';

describe('deriveSourceHealthTone', () => {
  it('is "success" for an active HEALTHY source', () => {
    expect(deriveSourceHealthTone(GapFinderSourceRegistryHealthEnum.HEALTHY, true)).toBe('success');
  });

  it('is "warning" for an active DEGRADED source', () => {
    expect(deriveSourceHealthTone(GapFinderSourceRegistryHealthEnum.DEGRADED, true)).toBe(
      'warning',
    );
  });

  it('is "destructive" for an active DOWN source', () => {
    expect(deriveSourceHealthTone(GapFinderSourceRegistryHealthEnum.DOWN, true)).toBe(
      'destructive',
    );
  });

  it('is "muted" for an active UNKNOWN source (never checked — honest sin-dato)', () => {
    expect(deriveSourceHealthTone(GapFinderSourceRegistryHealthEnum.UNKNOWN, true)).toBe('muted');
  });

  it('is "muted" for an INACTIVE source regardless of its last measured health', () => {
    expect(deriveSourceHealthTone(GapFinderSourceRegistryHealthEnum.HEALTHY, false)).toBe('muted');
  });
});

describe('deriveSourceHealthLabelKey', () => {
  it('maps HEALTHY/active to StatusHealthy', () => {
    expect(deriveSourceHealthLabelKey(GapFinderSourceRegistryHealthEnum.HEALTHY, true)).toBe(
      'StatusHealthy',
    );
  });

  it('maps DOWN/active to StatusDown', () => {
    expect(deriveSourceHealthLabelKey(GapFinderSourceRegistryHealthEnum.DOWN, true)).toBe(
      'StatusDown',
    );
  });

  it('maps an inactive HEALTHY source to StatusUnknown (isActive wins over the stale reading)', () => {
    expect(deriveSourceHealthLabelKey(GapFinderSourceRegistryHealthEnum.HEALTHY, false)).toBe(
      'StatusUnknown',
    );
  });
});

describe('deriveLatencyLabel', () => {
  it('renders "—" when lastLatencyMs is null (never checked)', () => {
    expect(deriveLatencyLabel(null, GapFinderSourceRegistryHealthEnum.UNKNOWN, true)).toBe('—');
  });

  it('renders "—" for a DOWN source even if a stale latency value were present', () => {
    expect(deriveLatencyLabel(120, GapFinderSourceRegistryHealthEnum.DOWN, true)).toBe('—');
  });

  it('renders the es-ES formatted integer + " ms" for a HEALTHY active source', () => {
    // es-ES (real CLDR data) only groups from 5 integer digits onward — see es-number-format.spec.ts.
    expect(deriveLatencyLabel(12345, GapFinderSourceRegistryHealthEnum.HEALTHY, true)).toBe(
      '12.345 ms',
    );
  });

  it('renders the value for a DEGRADED active source too (real round-trip, just slow)', () => {
    expect(deriveLatencyLabel(250, GapFinderSourceRegistryHealthEnum.DEGRADED, true)).toBe(
      '250 ms',
    );
  });

  it('renders "—" for an INACTIVE source even with a real latency reading (F2 — stale, admin-disabled)', () => {
    expect(deriveLatencyLabel(250, GapFinderSourceRegistryHealthEnum.HEALTHY, false)).toBe('—');
  });
});

describe('deriveSourceType', () => {
  it('is FUNDAMENTALS when capabilities include any fundamentals-family capability', () => {
    expect(deriveSourceType(['fundamentals', 'estimates', 'peers', 'profile'])).toBe(
      SOURCE_TYPE.FUNDAMENTALS,
    );
    expect(deriveSourceType(['profile'])).toBe(SOURCE_TYPE.FUNDAMENTALS);
  });

  it('is FX for macro-series capability', () => {
    expect(deriveSourceType(['macro-series'])).toBe(SOURCE_TYPE.FX);
  });

  it('falls back to the raw first capability when it matches no known kind', () => {
    expect(deriveSourceType(['some-future-capability'])).toBe('some-future-capability');
  });

  it('is "—" when no capabilities are declared', () => {
    expect(deriveSourceType([])).toBe('—');
  });
});

describe('deriveCronStatusTone', () => {
  it('is "success" for "ok"', () => {
    expect(deriveCronStatusTone('ok')).toBe('success');
  });

  it('is "destructive" for "error"', () => {
    expect(deriveCronStatusTone('error')).toBe('destructive');
  });

  it('is "muted" for "unknown" (never ran)', () => {
    expect(deriveCronStatusTone('unknown')).toBe('muted');
  });
});

describe('deriveCronStatusLabelKey', () => {
  it('maps "ok"/"error"/"unknown" to their i18n key suffixes', () => {
    expect(deriveCronStatusLabelKey('ok')).toBe('CronStatusOk');
    expect(deriveCronStatusLabelKey('error')).toBe('CronStatusError');
    expect(deriveCronStatusLabelKey('unknown')).toBe('CronStatusUnknown');
  });
});

describe('deriveHealthShellState', () => {
  it('is "loading" while fetching, regardless of error', () => {
    expect(deriveHealthShellState({ loading: true, error: true })).toBe('loading');
  });

  it('is "error" after a failed fetch', () => {
    expect(deriveHealthShellState({ loading: false, error: true })).toBe('error');
  });

  it('is "normal" once fetched successfully', () => {
    expect(deriveHealthShellState({ loading: false, error: false })).toBe('normal');
  });
});

describe('deriveRelativeAgeEs', () => {
  const NOW = new Date('2026-07-14T12:00:00.000Z').getTime();

  it('renders "hace 45 min" for a run updated 45 minutes ago', () => {
    const updatedAt = new Date(NOW - 45 * 60_000).toISOString();
    expect(deriveRelativeAgeEs(updatedAt, NOW)).toBe('hace 45 min');
  });

  it('renders "hace instantes" for a run updated less than a minute ago', () => {
    const updatedAt = new Date(NOW - 10_000).toISOString();
    expect(deriveRelativeAgeEs(updatedAt, NOW)).toBe('hace instantes');
  });

  it('renders hours once past 60 minutes', () => {
    const updatedAt = new Date(NOW - 3 * 60 * 60_000).toISOString();
    expect(deriveRelativeAgeEs(updatedAt, NOW)).toBe('hace 3 h');
  });

  it('renders days once past 24 hours', () => {
    const updatedAt = new Date(NOW - 2 * 24 * 60 * 60_000).toISOString();
    expect(deriveRelativeAgeEs(updatedAt, NOW)).toBe('hace 2 d');
  });
});

describe('truncateError', () => {
  it('returns null when there is no error', () => {
    expect(truncateError(null)).toBeNull();
  });

  it('returns the error as-is when it fits within maxLength', () => {
    expect(truncateError('short error', 80)).toBe('short error');
  });

  it('truncates a long error and appends an ellipsis', () => {
    const long = 'x'.repeat(100);
    const result = truncateError(long, 80);
    expect(result?.length).toBe(80);
    expect(result?.endsWith('…')).toBe(true);
  });
});

describe('sortFxFreshnessByPair', () => {
  it('sorts rows alphabetically by pair without mutating the input array', () => {
    const rows: FxFreshness[] = [
      { pair: 'USD/JPY', rateDate: '2026-07-10', ingestedAt: '2026-07-10T00:00:00.000Z' },
      { pair: 'EUR/USD', rateDate: '2026-07-11', ingestedAt: '2026-07-11T00:00:00.000Z' },
    ];
    const original = [...rows];

    const sorted = sortFxFreshnessByPair(rows);

    expect(sorted.map((r) => r.pair)).toEqual(['EUR/USD', 'USD/JPY']);
    expect(rows).toEqual(original);
  });
});

describe('deriveQuarantineTone', () => {
  it('is "success" for a real 0 (empty tray is a positive reading)', () => {
    expect(deriveQuarantineTone(0)).toBe('success');
  });

  it('is "warning" for any pending count', () => {
    expect(deriveQuarantineTone(3)).toBe('warning');
  });
});

describe('derivePipelineIsClean', () => {
  const CLEAN: Pick<PipelineHealth, 'stuckRuns' | 'recentFailures'> = {
    stuckRuns: [],
    recentFailures: { count: 0, lastError: null },
  };

  it('is true when there are no stuck runs and no recent failures', () => {
    expect(derivePipelineIsClean(CLEAN)).toBe(true);
  });

  it('is false when there is at least one stuck run', () => {
    expect(
      derivePipelineIsClean({
        ...CLEAN,
        stuckRuns: [
          {
            id: '1',
            ticker: 'AAPL',
            status: 'RUNNING' as never,
            currentStep: null,
            updatedAt: '2026-07-14T00:00:00.000Z',
          },
        ],
      }),
    ).toBe(false);
  });

  it('is false when there are recent failures even with no stuck runs', () => {
    expect(
      derivePipelineIsClean({ ...CLEAN, recentFailures: { count: 1, lastError: 'boom' } }),
    ).toBe(false);
  });
});
