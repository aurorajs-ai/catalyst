/**
 * TDD spec for `BacktestingPage` — the V9 view (spec `backtesting-view`, "Backtesting view uses the
 * page-shell five states"). Mirrors the Apollo-mocking pattern of
 * `hub-launchpad.component.spec.ts`: real child components, mocked `Apollo` + `ActivatedRoute`, no
 * network. Assertions are behavioral (state derivation + retry re-fetch), not tautological.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { GapFinderBacktestRun } from '@src/src/app/aurora.types';
import { GapFinderBacktestRunStatusEnum } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { postMortemQuery } from '../../data-access/postmortem.graphql';
import BacktestingPage from './backtesting.page';

const EMPTY_POST_MORTEM_RESPONSE = {
  data: {
    gapFinderPostMortem: {
      omissionCostByCategory: [],
      waitEfficacy: { reachedExecuted: 0, reachedNotExecuted: 0, notReached: 0 },
      positionsPnl: {
        overall: { meanRealizedPnlPct: null, n: 0, alphaVsSectorPct: null, alphaVsMarketPct: null },
        byExitReason: [],
      },
      postSaleReturn: { meanDeltaPct: null, n: 0 },
      hitRateByVerdict: [],
    },
  },
};

/**
 * Wraps a `backtestRuns`-focused mock so a `gapFinderPostMortem` query (issued by the page's
 * OWN constructor, task 7.1's hit-rate light-up) never consumes a slot meant for the runs query —
 * routes by query document identity instead of call order.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function withPostMortemStub(runsQueryFn: any) {
  return vi.fn((options: { query: unknown }) => {
    if (options.query === postMortemQuery) {
      return of(EMPTY_POST_MORTEM_RESPONSE);
    }
    return runsQueryFn(options);
  });
}

// ─── Fixtures ──────────────────────────────────────────────────────────────────

function metrics(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    coverage: 40,
    bucketMeans: [
      { verdict: 'HIGHLY_OVERVALUED', mean: -0.05, n: 8 },
      { verdict: 'OVERVALUED', mean: -0.01, n: 8 },
      { verdict: 'FAIRLY_VALUED', mean: 0.02, n: 8 },
      { verdict: 'UNDERVALUED', mean: 0.06, n: 8 },
      { verdict: 'HIGHLY_UNDERVALUED', mean: 0.12, n: 8 },
    ],
    isMonotonic: true,
    quintileMeans: [],
    topBottomSpread: 0.17,
    subperiodStability: [
      {
        subperiod: 'first',
        bucketMeans: [
          { verdict: 'HIGHLY_OVERVALUED', mean: -0.06, n: 4 },
          { verdict: 'OVERVALUED', mean: -0.02, n: 4 },
          { verdict: 'FAIRLY_VALUED', mean: 0.01, n: 4 },
          { verdict: 'UNDERVALUED', mean: 0.05, n: 4 },
          { verdict: 'HIGHLY_UNDERVALUED', mean: 0.1, n: 4 },
        ],
        isMonotonic: true,
      },
    ],
    ...overrides,
  };
}

function makeRun(overrides: Partial<GapFinderBacktestRun> = {}): GapFinderBacktestRun {
  const report = {
    engineVersion: '1.1.0',
    coverage: { total: 50, computed: 40, skipped: 0 },
    horizons: { fwdReturn6M: metrics(), fwdReturn12M: metrics(), fwdReturn24M: metrics() },
  };

  return {
    __typename: 'GapFinderBacktestRun',
    id: 'run-1',
    rowId: 1,
    engineVersion: '1.1.0',
    universe: 'S&P 500',
    periodStart: '2016-01-01T00:00:00.000Z',
    periodEnd: '2024-01-01T00:00:00.000Z',
    rebalance: 'QUARTERLY',
    status: GapFinderBacktestRunStatusEnum.DONE,
    params: { report },
    startedAt: '2024-06-01T00:00:00.000Z',
    finishedAt: '2024-06-01T01:00:00.000Z',
    currentStep: null,
    error: null,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    backtestResults: null,
    ...overrides,
  };
}

function setupPage(
  routeData: unknown,
  apolloQueryFn: ReturnType<typeof vi.fn> = vi.fn().mockReturnValue(of({ data: {} })),
) {
  TestBed.configureTestingModule({
    imports: [
      BacktestingPage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      {
        provide: Apollo,
        useValue: {
          query: withPostMortemStub(apolloQueryFn),
          mutate: vi.fn().mockReturnValue(of({ data: {} })),
        },
      },
      { provide: ActivatedRoute, useValue: { snapshot: { data: routeData } } },
    ],
  });

  const fixture = TestBed.createComponent(BacktestingPage);
  return { fixture, component: fixture.componentInstance };
}

// ─── (a) Empty state ─────────────────────────────────────────────────────────

describe('BacktestingPage — empty state', () => {
  it('renders the shell "empty" state when the query returns zero runs', () => {
    const { component } = setupPage({ backtestRuns: { rows: [], total: 0, count: 0 } });

    expect(component.state()).toBe('empty');
  });
});

// ─── (b) Normal / degraded derivation from a real report ──────────────────────

describe('BacktestingPage — normal vs degraded derivation', () => {
  it('renders "normal" when a DONE run has a fully-covered report (skipped = 0)', () => {
    const { component } = setupPage({
      backtestRuns: { rows: [makeRun()], total: 1, count: 1 },
    });

    expect(component.state()).toBe('normal');
  });

  it('renders "degraded" when the selected report has partial coverage (skipped > 0)', () => {
    const partial = makeRun({
      params: {
        report: {
          engineVersion: '1.1.0',
          coverage: { total: 50, computed: 40, skipped: 10 },
          horizons: { fwdReturn6M: metrics(), fwdReturn12M: metrics(), fwdReturn24M: metrics() },
        },
      },
    });

    const { component } = setupPage({ backtestRuns: { rows: [partial], total: 1, count: 1 } });

    expect(component.state()).toBe('degraded');
  });
});

// ─── (b') Pending / failed-only runs (no DONE run yet) ─────────────────────────

describe('BacktestingPage — pending / failed-only runs (no DONE run yet)', () => {
  it('marks emptyVariant "zero" when there are no runs at all', () => {
    const { component } = setupPage({ backtestRuns: { rows: [], total: 0, count: 0 } });

    expect(component.state()).toBe('empty');
    expect(component.emptyVariant()).toBe('zero');
  });

  it('does NOT render degraded when every run is RUNNING (no partial-coverage claim)', () => {
    const running = makeRun({ status: GapFinderBacktestRunStatusEnum.RUNNING, params: null });
    const { component } = setupPage({ backtestRuns: { rows: [running], total: 1, count: 1 } });

    // Pre-fix: `report === null` (no DONE run -> selectedReport null) collapsed straight into
    // 'degraded', showing a false "cobertura parcial" banner over an empty table → this pins the fix.
    expect(component.state()).toBe('empty');
    expect(component.emptyVariant()).toBe('pending');
  });

  it('does NOT render degraded when every run is QUEUED', () => {
    const queued = makeRun({ status: GapFinderBacktestRunStatusEnum.QUEUED, params: null });
    const { component } = setupPage({ backtestRuns: { rows: [queued], total: 1, count: 1 } });

    expect(component.state()).toBe('empty');
    expect(component.emptyVariant()).toBe('pending');
  });

  it('does NOT render degraded when every run FAILED (distinct message from "pending")', () => {
    const failed = makeRun({ status: GapFinderBacktestRunStatusEnum.FAILED, params: null });
    const { component } = setupPage({ backtestRuns: { rows: [failed], total: 1, count: 1 } });

    expect(component.state()).toBe('empty');
    expect(component.emptyVariant()).toBe('failedOnly');
  });

  it('still renders "degraded" for a DONE run whose report genuinely fails to parse', () => {
    const doneButUnparsable = makeRun({
      status: GapFinderBacktestRunStatusEnum.DONE,
      params: null,
    });
    const { component } = setupPage({
      backtestRuns: { rows: [doneButUnparsable], total: 1, count: 1 },
    });

    expect(component.state()).toBe('degraded');
    expect(component.emptyVariant()).toBeNull();
  });

  it('renders "normal" (not "empty") once a DONE run with a valid report is mixed in with pending ones', () => {
    const running = makeRun({
      id: 'run-running',
      status: GapFinderBacktestRunStatusEnum.RUNNING,
      params: null,
      startedAt: '2024-07-01T00:00:00.000Z',
    });
    const done = makeRun({ id: 'run-done', startedAt: '2024-06-01T00:00:00.000Z' });
    const { component } = setupPage({
      backtestRuns: { rows: [running, done], total: 2, count: 2 },
    });

    expect(component.state()).toBe('normal');
  });
});

// ─── (c) Retry re-issues the query ─────────────────────────────────────────────

describe('BacktestingPage — retry', () => {
  it('sets error state when retry() fails, then leaves it on a successful retry', () => {
    const failingThenSucceeding = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('network error')))
      .mockReturnValueOnce(of({ data: { pagination: { rows: [makeRun()], total: 1, count: 1 } } }));

    const { component } = setupPage(
      { backtestRuns: { rows: [], total: 0, count: 0 } },
      failingThenSucceeding,
    );

    // Starts empty (zero runs from the resolver pre-load).
    expect(component.state()).toBe('empty');

    TestBed.runInInjectionContext(() => component.retry());
    // If retry() did not catch the error and set the error signal, this stays 'empty' → FAILS.
    expect(component.state()).toBe('error');

    TestBed.runInInjectionContext(() => component.retry());
    // A successful retry must clear the error AND pick up the newly-fetched run.
    expect(component.state()).toBe('normal');
    expect(failingThenSucceeding).toHaveBeenCalledTimes(2);
  });
});
