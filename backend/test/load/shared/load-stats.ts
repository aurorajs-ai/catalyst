export interface LoadStats {
  count: number;
  min: number;
  p50: number;
  p95: number;
  max: number;
}

export interface LabelledLoadStats {
  label: string;
  stats: LoadStats;
}

/** Nearest-rank percentile: the value at rank ceil(p/100 * n) of the sorted sample. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) {
    throw new RangeError('Cannot compute a percentile of an empty sample');
  }
  if (p < 0 || p > 100) {
    throw new RangeError(`Percentile must be between 0 and 100, got ${p}`);
  }

  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil((p / 100) * sorted.length));

  return sorted[rank - 1];
}

export function summarize(values: readonly number[]): LoadStats {
  return {
    count: values.length,
    min: percentile(values, 0),
    p50: percentile(values, 50),
    p95: percentile(values, 95),
    max: percentile(values, 100),
  };
}

const oneDecimal = (value: number): string => value.toFixed(1);

/** Fixed-width text table, figures in milliseconds rounded to one decimal. */
export function formatStatsTable(rows: readonly LabelledLoadStats[]): string {
  const labelWidth = Math.max('scenario'.length, ...rows.map((row) => row.label.length));
  const header = [
    'scenario'.padEnd(labelWidth),
    'runs'.padStart(6),
    'min'.padStart(10),
    'p50'.padStart(10),
    'p95'.padStart(10),
    'max'.padStart(10),
  ].join('  ');

  const body = rows.map(({ label, stats }) =>
    [
      label.padEnd(labelWidth),
      String(stats.count).padStart(6),
      oneDecimal(stats.min).padStart(10),
      oneDecimal(stats.p50).padStart(10),
      oneDecimal(stats.p95).padStart(10),
      oneDecimal(stats.max).padStart(10),
    ].join('  '),
  );

  return [header, ...body].join('\n');
}
