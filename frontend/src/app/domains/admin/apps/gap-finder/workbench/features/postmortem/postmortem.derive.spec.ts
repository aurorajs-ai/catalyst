import type { PostMortem } from '../../data-access/postmortem.graphql';
import {
  deriveHitRateTone,
  deriveOmissionCostTone,
  derivePostMortemState,
  derivePostMortemTotalN,
} from './postmortem.derive';

const EMPTY_POST_MORTEM: PostMortem = {
  omissionCostByCategory: [],
  waitEfficacy: { reachedExecuted: 0, reachedNotExecuted: 0, notReached: 0 },
  positionsPnl: {
    overall: { meanRealizedPnlPct: null, n: 0, alphaVsSectorPct: null, alphaVsMarketPct: null },
    byExitReason: [],
  },
  postSaleReturn: { meanDeltaPct: null, n: 0 },
  hitRateByVerdict: [],
};

describe('deriveHitRateTone', () => {
  it('is "success" at and above 60%', () => {
    expect(deriveHitRateTone(60)).toBe('success');
    expect(deriveHitRateTone(75)).toBe('success');
  });

  it('is "chart-2" between 50% (inclusive) and 60%', () => {
    expect(deriveHitRateTone(50)).toBe('chart-2');
    expect(deriveHitRateTone(59.9)).toBe('chart-2');
  });

  it('is "warning" below 50%', () => {
    expect(deriveHitRateTone(49.9)).toBe('warning');
    expect(deriveHitRateTone(0)).toBe('warning');
  });

  it('is null (sin-dato, no color) when the rate itself is null', () => {
    expect(deriveHitRateTone(null)).toBeNull();
  });
});

describe('deriveOmissionCostTone', () => {
  it('is "destructive" (red) when the discard cost you money (positive return)', () => {
    expect(deriveOmissionCostTone(15)).toBe('destructive');
  });

  it('is "success" (green) when the discard was correct (negative return)', () => {
    expect(deriveOmissionCostTone(-8)).toBe('success');
  });

  it('is "success" for exactly a 0% return (no cost, discard was fine)', () => {
    expect(deriveOmissionCostTone(0)).toBe('success');
  });

  it('is null (no bar) when there is no matured review', () => {
    expect(deriveOmissionCostTone(null)).toBeNull();
  });
});

describe('derivePostMortemTotalN', () => {
  it('is 0 for a completely empty post-mortem', () => {
    expect(derivePostMortemTotalN(EMPTY_POST_MORTEM)).toBe(0);
  });

  it('sums n across every bucket (omission cost, hit rate, positions, post-sale, wait efficacy)', () => {
    const postMortem: PostMortem = {
      ...EMPTY_POST_MORTEM,
      omissionCostByCategory: [{ discardCategory: 'DEBT' as never, meanReturnPct: 10, n: 2 }],
      hitRateByVerdict: [{ verdict: 'UNDERVALUED' as never, rate: 50, n: 3 }],
      positionsPnl: {
        ...EMPTY_POST_MORTEM.positionsPnl,
        overall: { meanRealizedPnlPct: 5, n: 4, alphaVsSectorPct: null, alphaVsMarketPct: null },
      },
      postSaleReturn: { meanDeltaPct: 1, n: 1 },
      waitEfficacy: { reachedExecuted: 1, reachedNotExecuted: 1, notReached: 1 },
    };

    expect(derivePostMortemTotalN(postMortem)).toBe(2 + 3 + 4 + 1 + 3);
  });
});

describe('derivePostMortemState', () => {
  it('is "loading" while fetching, regardless of data', () => {
    expect(
      derivePostMortemState({ loading: true, error: false, postMortem: EMPTY_POST_MORTEM }),
    ).toBe('loading');
  });

  it('is "error" after a failed fetch', () => {
    expect(
      derivePostMortemState({ loading: false, error: true, postMortem: EMPTY_POST_MORTEM }),
    ).toBe('error');
  });

  it('is "empty" when every bucket has n: 0 (no horizons matured yet — honest, not an error)', () => {
    expect(
      derivePostMortemState({ loading: false, error: false, postMortem: EMPTY_POST_MORTEM }),
    ).toBe('empty');
  });

  it('is "normal" once at least one bucket has data', () => {
    const postMortem: PostMortem = {
      ...EMPTY_POST_MORTEM,
      omissionCostByCategory: [{ discardCategory: 'DEBT' as never, meanReturnPct: 10, n: 1 }],
    };
    expect(derivePostMortemState({ loading: false, error: false, postMortem })).toBe('normal');
  });
});
