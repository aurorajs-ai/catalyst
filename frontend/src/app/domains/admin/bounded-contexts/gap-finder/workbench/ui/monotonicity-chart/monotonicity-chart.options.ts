/**
 * Pure builder: `bucketMeans -> EChartsCoreOption` (spec `backtesting-view`, "Monotonicity chart
 * shows verdict-bucket bars with semantic ramp"). Deliberately DOM-free and DI-free — the resolved
 * theme colors are passed in already computed (the component reads them from `getComputedStyle`,
 * the same rasterization approach as `@aurora/components/chart`), so this function stays testable
 * without a browser.
 */
import type { EChartsCoreOption } from 'echarts/core';
import type { VerdictBucketMean } from '../../data-access/backtesting.types';
import { VERDICT_ORDER } from '../../data-access/backtesting.types';
import { formatEsNumber } from '../nullable-value/es-number-format';

export interface MonotonicityChartTheme {
  destructive: string;
  muted: string;
  success: string;
}

/**
 * Fixed per-bucket color role, aligned index-for-index with `VERDICT_ORDER` (5 buckets):
 * HIGHLY_OVERVALUED/OVERVALUED lean destructive (red), FAIRLY_VALUED is neutral (muted),
 * UNDERVALUED/HIGHLY_UNDERVALUED lean success (green). Resolves to the project's `--success`
 * semantic token (`styles.css`) — the component reads it via `getComputedStyle`; this builder
 * only consumes the already-resolved value.
 */
const BUCKET_COLOR_ROLE: readonly (keyof MonotonicityChartTheme)[] = [
  'destructive',
  'destructive',
  'muted',
  'success',
  'success',
];

export function buildMonotonicityOption(
  bucketMeans: VerdictBucketMean[],
  theme: MonotonicityChartTheme,
): EChartsCoreOption {
  const byVerdict = new Map(bucketMeans.map((bucket) => [bucket.verdict, bucket]));
  const orderedBuckets = VERDICT_ORDER.map(
    (verdict) => byVerdict.get(verdict) ?? { verdict, mean: null, n: 0 },
  );

  const data = orderedBuckets.map((bucket, index) => ({
    // A `null` mean is passed through as-is — ECharts renders a gap for a null bar value,
    // never a fabricated zero (spec: "a null mean is not plotted as 0"). A non-null mean is
    // converted from the persisted FRACTION (e.g. `0.12` = 12%) to a percent value (×100,
    // rounded to 1 decimal to absorb float drift) so the label `formatter` below renders
    // "12,0%", not "0,12%".
    value: bucket.mean === null ? null : Math.round(bucket.mean * 1000) / 10,
    itemStyle: { color: theme[BUCKET_COLOR_ROLE[index]] },
  }));

  return {
    xAxis: {
      type: 'category',
      data: orderedBuckets.map((bucket) => bucket.verdict),
    },
    yAxis: { type: 'value' },
    series: [
      {
        type: 'bar',
        data,
        label: {
          show: true,
          position: 'top',
          fontFamily: 'monospace',
          // `fwdReturn*` is persisted as a FRACTION (e.g. `0.123` = 12.3%), NOT as a percentage
          // already — the ×100 conversion happens above, when `data` is built. A JS function
          // formatter (not the `'{c}%'` template) is required here: ECharts renders on canvas, so
          // there is no DOM/pipe to apply es-ES locale formatting — this is the one JS-function
          // escape hatch, mirroring how `NullableValue` formats the same kind of value elsewhere.
          formatter: (params: { value?: number | string | null }): string => {
            const value = params.value;
            if (value === null || value === undefined) return '';
            return `${formatEsNumber(Number(value), 1)}%`;
          },
        },
      },
    ],
  };
}
