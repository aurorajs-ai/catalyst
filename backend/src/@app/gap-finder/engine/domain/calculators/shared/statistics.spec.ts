import { computeBestAvailableCagr, computeCagrForWindow, median, percentile } from './statistics';

describe('median', () => {
  it('returns the middle value for an odd-length array (hand: [3,1,2] sorted [1,2,3] -> 2)', () => {
    expect(median([3, 1, 2])).toBe(2);
  });

  it('returns the average of the two middle values for an even-length array (hand: [4,1,3,2] sorted [1,2,3,4] -> 2.5)', () => {
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it('returns null for an empty array', () => {
    expect(median([])).toBeNull();
  });

  it('returns the single value for a one-element array', () => {
    expect(median([42])).toBe(42);
  });
});

describe('percentile (linear interpolation method)', () => {
  it('computes the 75th percentile of an even-length array (hand: [10,20,30,40], rank=0.75*3=2.25 -> 30+0.25*10=32.5)', () => {
    expect(percentile([40, 10, 30, 20], 75)).toBeCloseTo(32.5, 10);
  });

  it('computes the 75th percentile of an odd-length array (hand: [10,20,30], rank=0.75*2=1.5 -> 20+0.5*10=25)', () => {
    expect(percentile([30, 10, 20], 75)).toBeCloseTo(25, 10);
  });

  it('the 50th percentile matches median (hand: [1,2,3,4] -> 2.5)', () => {
    expect(percentile([1, 2, 3, 4], 50)).toBeCloseTo(2.5, 10);
  });

  it('returns the single value for a one-element array regardless of p', () => {
    expect(percentile([42], 75)).toBe(42);
  });

  it('returns null for an empty array', () => {
    expect(percentile([], 75)).toBeNull();
  });
});

describe('computeCagrForWindow', () => {
  it('computes a 3-year CAGR by hand: 1000 grown at 10%/yr for 3 years -> 1000*1.1^3 = 1331, CAGR = 10%', () => {
    const series = [
      { fiscalYear: 2020, value: 1000 },
      { fiscalYear: 2023, value: 1331 },
    ];

    expect(computeCagrForWindow(series, 3)).toBeCloseTo(0.1, 10);
  });

  it('computes a 5-year CAGR by hand: 1000 grown at 8%/yr for 5 years -> 1000*1.08^5 = 1469.328077..., CAGR = 8%', () => {
    const series = [
      { fiscalYear: 2018, value: 1000 },
      { fiscalYear: 2023, value: 1469.328077 },
    ];

    expect(computeCagrForWindow(series, 5)).toBeCloseTo(0.08, 5);
  });

  it('computes a 10-year CAGR by hand: 1000 grown at 5%/yr for 10 years -> 1000*1.05^10 = 1628.894627, CAGR = 5%', () => {
    const series = [
      { fiscalYear: 2013, value: 1000 },
      { fiscalYear: 2023, value: 1628.894627 },
    ];

    expect(computeCagrForWindow(series, 10)).toBeCloseTo(0.05, 5);
  });

  it('returns null when the start-of-window fiscal year is missing (incomplete window)', () => {
    const series = [
      { fiscalYear: 2021, value: 1000 },
      { fiscalYear: 2023, value: 1331 },
    ];

    expect(computeCagrForWindow(series, 10)).toBeNull();
  });

  it('returns null when the start value is not strictly positive (CAGR undefined)', () => {
    const series = [
      { fiscalYear: 2020, value: -50 },
      { fiscalYear: 2023, value: 1331 },
    ];

    expect(computeCagrForWindow(series, 3)).toBeNull();
  });
});

describe('computeBestAvailableCagr', () => {
  it('picks the 10y window when all three windows are satisfiable, per D4 order', () => {
    const series = [
      { fiscalYear: 2013, value: 1000 },
      { fiscalYear: 2018, value: 1469.328077 },
      { fiscalYear: 2020, value: 1331 },
      { fiscalYear: 2023, value: 1628.894627 },
    ];

    const result = computeBestAvailableCagr(series, [10, 5, 3]);

    expect(result).not.toBeNull();
    expect(result!.windowYears).toBe(10);
    expect(result!.cagr).toBeCloseTo(0.05, 5);
  });

  it('falls back to the 3y window when only 3 years of history exist (D4 incomplete window)', () => {
    const series = [
      { fiscalYear: 2020, value: 1000 },
      { fiscalYear: 2023, value: 1331 },
    ];

    const result = computeBestAvailableCagr(series, [10, 5, 3]);

    expect(result).not.toBeNull();
    expect(result!.windowYears).toBe(3);
    expect(result!.cagr).toBeCloseTo(0.1, 10);
  });

  it('returns null when even the shortest (3y) window has no matching start year', () => {
    const series = [{ fiscalYear: 2023, value: 1000 }];

    expect(computeBestAvailableCagr(series, [10, 5, 3])).toBeNull();
  });
});
