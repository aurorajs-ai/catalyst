/**
 * TDD spec for `deriveSubperiodSpread` — spec `backtesting-view`, "Spread Q5-Q1 microbars per
 * subperiod": spread = top verdict bucket mean (HIGHLY_UNDERVALUED) minus bottom verdict bucket
 * mean (HIGHLY_OVERVALUED), mirroring the backend's `computeTopBottomSpread` exactly, but per
 * subperiod instead of per horizon.
 */
import type { SubperiodBucketMeans, VerdictBucketMean } from '../../data-access/backtesting.types';
import { deriveSubperiodSpread } from './spread-microbars.derive';

function bucket(verdict: VerdictBucketMean['verdict'], mean: number | null): VerdictBucketMean {
  return { verdict, mean, n: 8 };
}

function subperiod(
  name: SubperiodBucketMeans['subperiod'],
  bucketMeans: VerdictBucketMean[],
): SubperiodBucketMeans {
  return { subperiod: name, bucketMeans, isMonotonic: true };
}

describe('deriveSubperiodSpread', () => {
  it('computes spread as HIGHLY_UNDERVALUED mean minus HIGHLY_OVERVALUED mean', () => {
    const input = [
      subperiod('first', [
        bucket('HIGHLY_OVERVALUED', -0.05),
        bucket('OVERVALUED', -0.01),
        bucket('FAIRLY_VALUED', 0.02),
        bucket('UNDERVALUED', 0.06),
        bucket('HIGHLY_UNDERVALUED', 0.1),
      ]),
    ];

    const result = deriveSubperiodSpread(input);

    // 0.1 - (-0.05) = 0.15 (toBeCloseTo to absorb float rounding). If the derivation used the
    // wrong buckets (e.g. first/last by array position instead of by verdict), a
    // differently-ordered input would silently produce the wrong spread — this test pins the
    // exact verdict semantics, not array position.
    expect(result[0].subperiod).toBe('first');
    expect(result[0].spreadPp).toBeCloseTo(0.15, 10);
  });

  it('is robust to bucket array order (looks up by verdict, not position)', () => {
    const input = [
      subperiod('second', [
        bucket('HIGHLY_UNDERVALUED', 0.2), // deliberately out of VERDICT_ORDER
        bucket('FAIRLY_VALUED', 0.02),
        bucket('HIGHLY_OVERVALUED', -0.1),
        bucket('OVERVALUED', -0.02),
        bucket('UNDERVALUED', 0.08),
      ]),
    ];

    const result = deriveSubperiodSpread(input);
    expect(result[0].subperiod).toBe('second');
    expect(result[0].spreadPp).toBeCloseTo(0.3, 10);
  });

  it('returns null (never a computed zero) when the top bucket mean is null', () => {
    const input = [
      subperiod('first', [
        bucket('HIGHLY_OVERVALUED', -0.05),
        bucket('OVERVALUED', -0.01),
        bucket('FAIRLY_VALUED', 0.02),
        bucket('UNDERVALUED', 0.06),
        bucket('HIGHLY_UNDERVALUED', null),
      ]),
    ];

    const result = deriveSubperiodSpread(input);
    expect(result[0].spreadPp).toBeNull();
  });

  it('returns null (never a computed zero) when the bottom bucket mean is null', () => {
    const input = [
      subperiod('second', [
        bucket('HIGHLY_OVERVALUED', null),
        bucket('OVERVALUED', -0.01),
        bucket('FAIRLY_VALUED', 0.02),
        bucket('UNDERVALUED', 0.06),
        bucket('HIGHLY_UNDERVALUED', 0.1),
      ]),
    ];

    const result = deriveSubperiodSpread(input);
    expect(result[0].spreadPp).toBeNull();
  });

  it('returns null when a bucket is entirely absent from the array (not just null-mean)', () => {
    const input = [
      subperiod('first', [
        bucket('OVERVALUED', -0.01),
        bucket('FAIRLY_VALUED', 0.02),
        bucket('UNDERVALUED', 0.06),
        bucket('HIGHLY_UNDERVALUED', 0.1),
        // HIGHLY_OVERVALUED missing entirely
      ]),
    ];

    const result = deriveSubperiodSpread(input);
    expect(result[0].spreadPp).toBeNull();
  });

  it('maps multiple subperiods independently, preserving order', () => {
    const input = [
      subperiod('first', [bucket('HIGHLY_OVERVALUED', -0.05), bucket('HIGHLY_UNDERVALUED', 0.1)]),
      subperiod('second', [bucket('HIGHLY_OVERVALUED', -0.02), bucket('HIGHLY_UNDERVALUED', 0.14)]),
    ];

    const result = deriveSubperiodSpread(input);

    expect(result).toHaveLength(2);
    expect(result[0].subperiod).toBe('first');
    expect(result[0].spreadPp).toBeCloseTo(0.15, 10);
    expect(result[1].subperiod).toBe('second');
    expect(result[1].spreadPp).toBeCloseTo(0.16, 10);
  });
});
