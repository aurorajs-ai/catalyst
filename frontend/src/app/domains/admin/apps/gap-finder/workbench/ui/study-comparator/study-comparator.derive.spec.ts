/**
 * TDD spec for `deriveStudyComparison` — the comparator's Δ math (design.md TC4, tasks.md 1.4). Pure
 * and DOM-free: the component formats the numbers (`formatEsNumber`/`NullableValue`) and translates
 * the row labels; this function only computes the rows and the signed delta.
 */
import '@angular/compiler';
import { GapFinderStudyVerdictEnum, type GapFinderStudy } from '@src/src/app/aurora.types';
import { deriveStudyComparison, twoMostRecentStudies } from './study-comparator.derive';

function makeStudy(overrides: Partial<GapFinderStudy> = {}): GapFinderStudy {
  return {
    __typename: 'GapFinderStudy',
    id: 'study-1',
    rowId: 1,
    companyId: 'company-1',
    studyDate: '2024-01-01T00:00:00.000Z',
    price: 100,
    compositeScore: 10,
    verdict: GapFinderStudyVerdictEnum.FAIRLY_VALUED,
    fairValueLow: 90,
    fairValueBase: 100,
    fairValueHigh: 110,
    upsideBasePct: 0,
    netDebtEbitda: null,
    peerMedianNetDebtEbitda: null,
    debtEquity: null,
    interestCoverage: null,
    marketSentimentPct: null,
    sectorSentimentPct: null,
    assetSentimentPct: null,
    fullReport: null,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  } as GapFinderStudy;
}

describe('deriveStudyComparison', () => {
  it('yields exactly the 5 rows: verdict, fairValueBase, fairValueRange, price, sentiment', () => {
    const rows = deriveStudyComparison(makeStudy(), makeStudy());
    expect(rows.map((r) => r.kind)).toEqual([
      'verdict',
      'fairValueBase',
      'fairValueRange',
      'price',
      'sentiment',
    ]);
  });

  it('computes Δ = B − A for fairValueBase and price, with the correct sign classification', () => {
    const a = makeStudy({ fairValueBase: 100, price: 90 });
    const b = makeStudy({ fairValueBase: 120, price: 80 });

    const rows = deriveStudyComparison(a, b);
    const fairValueBaseRow = rows.find((r) => r.kind === 'fairValueBase')!;
    const priceRow = rows.find((r) => r.kind === 'price')!;

    expect(fairValueBaseRow.delta).toBe(20);
    expect(fairValueBaseRow.deltaSign).toBe('positive');
    expect(priceRow.delta).toBe(-10);
    expect(priceRow.deltaSign).toBe('negative');
  });

  it('classifies a zero delta as "zero", not "positive" or "negative"', () => {
    const rows = deriveStudyComparison(makeStudy({ price: 100 }), makeStudy({ price: 100 }));
    const priceRow = rows.find((r) => r.kind === 'price')!;

    expect(priceRow.delta).toBe(0);
    expect(priceRow.deltaSign).toBe('zero');
  });

  it('yields a no-data delta (never 0) when either side is null for a numeric row', () => {
    const a = makeStudy({ fairValueBase: null });
    const b = makeStudy({ fairValueBase: 120 });

    const rows = deriveStudyComparison(a, b);
    const fairValueBaseRow = rows.find((r) => r.kind === 'fairValueBase')!;

    expect(fairValueBaseRow.delta).toBeNull();
    expect(fairValueBaseRow.deltaSign).toBe('no-data');
  });

  it('always renders Sentimiento as no-data (Phase 6 — percentiles are NULL today)', () => {
    const rows = deriveStudyComparison(makeStudy(), makeStudy());
    const sentimentRow = rows.find((r) => r.kind === 'sentiment')!;

    expect(sentimentRow.valueA).toBeNull();
    expect(sentimentRow.valueB).toBeNull();
    expect(sentimentRow.delta).toBeNull();
    expect(sentimentRow.deltaSign).toBe('no-data');
  });

  it('carries the verdict enum values through without a delta (not a numeric row)', () => {
    const a = makeStudy({ verdict: GapFinderStudyVerdictEnum.OVERVALUED });
    const b = makeStudy({ verdict: GapFinderStudyVerdictEnum.UNDERVALUED });

    const rows = deriveStudyComparison(a, b);
    const verdictRow = rows.find((r) => r.kind === 'verdict')!;

    expect(verdictRow.valueA).toBe(GapFinderStudyVerdictEnum.OVERVALUED);
    expect(verdictRow.valueB).toBe(GapFinderStudyVerdictEnum.UNDERVALUED);
    expect(verdictRow.delta).toBeNull();
    expect(verdictRow.deltaSign).toBe('no-data');
  });

  it('carries the bear/base/bull range through per side, with no delta for the paired range', () => {
    const a = makeStudy({ fairValueLow: 80, fairValueHigh: 120 });
    const b = makeStudy({ fairValueLow: 90, fairValueHigh: 130 });

    const rows = deriveStudyComparison(a, b);
    const rangeRow = rows.find((r) => r.kind === 'fairValueRange')!;

    expect(rangeRow.valueA).toEqual({ low: 80, high: 120 });
    expect(rangeRow.valueB).toEqual({ low: 90, high: 130 });
    expect(rangeRow.delta).toBeNull();
    expect(rangeRow.deltaSign).toBe('no-data');
  });

  it('a null fairValueLow/High on either side is passed through as null, never a fabricated 0', () => {
    const a = makeStudy({ fairValueLow: null, fairValueHigh: null });
    const rows = deriveStudyComparison(a, makeStudy());
    const rangeRow = rows.find((r) => r.kind === 'fairValueRange')!;

    expect(rangeRow.valueA).toEqual({ low: null, high: null });
  });
});

describe('twoMostRecentStudies', () => {
  it('returns [secondMostRecent, mostRecent] sorted by studyDate, REGARDLESS of input array order', () => {
    // Input deliberately shuffled — if the function trusted array position instead of studyDate,
    // this would return the wrong pair.
    const studies = [
      makeStudy({ id: 's-3', studyDate: '2024-01-01T00:00:00.000Z' }),
      makeStudy({ id: 's-1', studyDate: '2022-01-01T00:00:00.000Z' }),
      makeStudy({ id: 's-2', studyDate: '2023-01-01T00:00:00.000Z' }),
    ];

    const pair = twoMostRecentStudies(studies);

    expect(pair?.[0].id).toBe('s-2');
    expect(pair?.[1].id).toBe('s-3');
  });

  it('returns null when fewer than two studies (nothing to default)', () => {
    expect(twoMostRecentStudies([])).toBeNull();
    expect(twoMostRecentStudies([makeStudy()])).toBeNull();
  });
});
