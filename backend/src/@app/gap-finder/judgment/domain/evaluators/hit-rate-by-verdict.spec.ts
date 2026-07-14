import { computeHitRateByVerdict } from './hit-rate-by-verdict';

describe('computeHitRateByVerdict', () => {
  it('returns all 5 verdict buckets even with no data', () => {
    const buckets = computeHitRateByVerdict([]);
    expect(buckets.map((b) => b.verdict)).toEqual([
      'HIGHLY_OVERVALUED',
      'OVERVALUED',
      'FAIRLY_VALUED',
      'UNDERVALUED',
      'HIGHLY_UNDERVALUED',
    ]);
    expect(buckets.every((b) => b.n === 0 && b.rate === null)).toBe(true);
  });

  it('computes the fraction of positive 12m returns as a percentage', () => {
    const buckets = computeHitRateByVerdict([
      { verdict: 'UNDERVALUED', assetReturnPct12m: 5 },
      { verdict: 'UNDERVALUED', assetReturnPct12m: -3 },
      { verdict: 'UNDERVALUED', assetReturnPct12m: 8 },
      { verdict: 'UNDERVALUED', assetReturnPct12m: 1 },
    ]);
    const undervalued = buckets.find((b) => b.verdict === 'UNDERVALUED');
    expect(undervalued.n).toBe(4);
    expect(undervalued.rate).toBe(75); // 3 of 4 positive
  });

  it('a cube with no matured reviews stays "— sin dato" (n:0, rate null), never a fabricated 0%', () => {
    const buckets = computeHitRateByVerdict([
      { verdict: 'HIGHLY_UNDERVALUED', assetReturnPct12m: null },
    ]);
    const bucket = buckets.find((b) => b.verdict === 'HIGHLY_UNDERVALUED');
    expect(bucket.n).toBe(0);
    expect(bucket.rate).toBeNull();
  });

  it('a return of exactly 0 counts as NOT positive (strictly > 0)', () => {
    const buckets = computeHitRateByVerdict([{ verdict: 'FAIRLY_VALUED', assetReturnPct12m: 0 }]);
    const bucket = buckets.find((b) => b.verdict === 'FAIRLY_VALUED');
    expect(bucket.n).toBe(1);
    expect(bucket.rate).toBe(0);
  });
});
