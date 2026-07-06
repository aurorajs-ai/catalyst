/** One fiscal year of a metric series (revenue, EPS, ND/EBITDA...), used by CAGR and median helpers. */
export interface YearlyValue {
  fiscalYear: number;
  value: number;
}

/**
 * Median of a numeric array — resistant to outliers, which is why §4/§7 use it instead of the
 * mean for peer comparisons. Even-length arrays average the two middle values.
 */
export function median(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const midIndex = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[midIndex - 1] + sorted[midIndex]) / 2;
  }

  return sorted[midIndex];
}

/**
 * Percentile via linear interpolation between closest ranks (the common "R-7"/numpy-default
 * method) — used by §5's bull scenario (percentile 75 of peer forward PEs). `p` is 0-100.
 */
export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((a, b) => a - b);

  if (sorted.length === 1) {
    return sorted[0];
  }

  const rank = (p / 100) * (sorted.length - 1);
  const lowerIndex = Math.floor(rank);
  const upperIndex = Math.ceil(rank);

  if (lowerIndex === upperIndex) {
    return sorted[lowerIndex];
  }

  const fraction = rank - lowerIndex;
  return sorted[lowerIndex] + fraction * (sorted[upperIndex] - sorted[lowerIndex]);
}

/**
 * CAGR over an EXACT window: requires a data point at the latest fiscal year AND one exactly
 * `windowYears` earlier (design D4 — CAGR only needs the two endpoints, not every intervening
 * year). Returns null when either endpoint is missing or the start value is not strictly
 * positive (CAGR is undefined for a non-positive base).
 */
export function computeCagrForWindow(series: YearlyValue[], windowYears: number): number | null {
  if (series.length === 0) {
    return null;
  }

  const latestYear = Math.max(...series.map((point) => point.fiscalYear));
  const latestPoint = series.find((point) => point.fiscalYear === latestYear);
  const startPoint = series.find((point) => point.fiscalYear === latestYear - windowYears);

  if (!latestPoint || !startPoint || startPoint.value <= 0 || latestPoint.value <= 0) {
    return null;
  }

  return Math.pow(latestPoint.value / startPoint.value, 1 / windowYears) - 1;
}

/**
 * §4 border (design D4): tries each window in the given order (10/5/3) and returns the first
 * one that can be computed. Returns null only when none of the windows have a matching start
 * year — i.e. fewer than the shortest window's years of history exist.
 */
export function computeBestAvailableCagr(
  series: YearlyValue[],
  windows: readonly number[],
): { windowYears: number; cagr: number } | null {
  for (const windowYears of windows) {
    const cagr = computeCagrForWindow(series, windowYears);

    if (cagr !== null) {
      return { windowYears, cagr };
    }
  }

  return null;
}
