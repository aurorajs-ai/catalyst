/**
 * TDD spec for `buildMonotonicityOption` — the pure ECharts option builder for the monotonicity
 * chart (design.md Decision 4/5, spec `backtesting-view`: "Chart option builder is a pure,
 * testable function"). No DOM, no `<aurora-chart>` — the component reads CSS custom properties via
 * `getComputedStyle` and hands the RESOLVED colors in as `theme`; this function only maps data.
 */
import type { VerdictBucketMean } from '../../data-access/backtesting.types';
import { buildMonotonicityOption, type MonotonicityChartTheme } from './monotonicity-chart.options';

const THEME: MonotonicityChartTheme = {
  destructive: 'rgb(200, 0, 0)',
  muted: 'rgb(120, 120, 120)',
  success: 'rgb(0, 150, 0)',
};

function bucket(
  verdict: VerdictBucketMean['verdict'],
  mean: number | null,
  n = 8,
): VerdictBucketMean {
  return { verdict, mean, n };
}

describe('buildMonotonicityOption', () => {
  it('orders bars by VERDICT_ORDER regardless of input order', () => {
    const shuffled: VerdictBucketMean[] = [
      bucket('HIGHLY_UNDERVALUED', 0.12),
      bucket('HIGHLY_OVERVALUED', -0.05),
      bucket('UNDERVALUED', 0.06),
      bucket('OVERVALUED', -0.01),
      bucket('FAIRLY_VALUED', 0.02),
    ];

    const option = buildMonotonicityOption(shuffled, THEME);
    const xAxis = option['xAxis'] as { data: string[] };

    // If ordering were input-order (not VERDICT_ORDER), this would read the shuffled sequence → FAILS.
    expect(xAxis.data).toEqual([
      'HIGHLY_OVERVALUED',
      'OVERVALUED',
      'FAIRLY_VALUED',
      'UNDERVALUED',
      'HIGHLY_UNDERVALUED',
    ]);
  });

  it('does NOT coerce a null mean to 0 — the data point stays null', () => {
    const bucketMeans: VerdictBucketMean[] = [
      bucket('HIGHLY_OVERVALUED', -0.05),
      bucket('OVERVALUED', null, 0),
      bucket('FAIRLY_VALUED', 0.02),
      bucket('UNDERVALUED', 0.06),
      bucket('HIGHLY_UNDERVALUED', 0.12),
    ];

    const option = buildMonotonicityOption(bucketMeans, THEME);
    const series = option['series'] as { data: { value: number | null }[] }[];

    // If a null mean were coerced to 0, this assertion would see `0`, not `null` → FAILS.
    expect(series[0].data[1].value).toBeNull();
    // The engine persists `mean` as a FRACTION (-0.05 = -5%); the chart value must be the
    // PERCENT-converted number (-5), not the raw fraction, so `{c}%` renders "-5%" not "-0.05%".
    expect(series[0].data[0].value).toBeCloseTo(-5, 10);
  });

  it('converts the fraction mean to a percent value (×100) so "{c}%" renders the correct magnitude', () => {
    // Backend-verified magnitudes (backtest-metrics.spec.ts golden set): -0.20, 0.12, 0.25 are
    // fractions (-20%, 12%, 25%). If the chart passed these through unconverted, the rendered
    // label would misleadingly read "0.12%" instead of "12%" — the ~100x unit bug this test pins.
    const bucketMeans: VerdictBucketMean[] = [
      bucket('HIGHLY_OVERVALUED', -0.2),
      bucket('OVERVALUED', -0.04),
      bucket('FAIRLY_VALUED', 0.3),
      bucket('UNDERVALUED', 0.12),
      bucket('HIGHLY_UNDERVALUED', 0.25),
    ];

    const option = buildMonotonicityOption(bucketMeans, THEME);
    const series = option['series'] as { data: { value: number | null }[] }[];
    const values = series[0].data.map((d) => d.value);

    expect(values[0]).toBeCloseTo(-20, 10);
    expect(values[1]).toBeCloseTo(-4, 10);
    // 0.30 fraction -> 30 (percent value fed to ECharts, rendered as "30%" via the `{c}%` formatter).
    expect(values[2]).toBeCloseTo(30, 10);
    expect(values[3]).toBeCloseTo(12, 10);
    expect(values[4]).toBeCloseTo(25, 10);
  });

  it('applies the semantic ramp (destructive -> muted -> success) per bucket, not the chart-N palette', () => {
    const bucketMeans: VerdictBucketMean[] = [
      bucket('HIGHLY_OVERVALUED', -0.05),
      bucket('OVERVALUED', -0.01),
      bucket('FAIRLY_VALUED', 0.02),
      bucket('UNDERVALUED', 0.06),
      bucket('HIGHLY_UNDERVALUED', 0.12),
    ];

    const option = buildMonotonicityOption(bucketMeans, THEME);
    const series = option['series'] as { data: { itemStyle: { color: string } }[] }[];
    const colors = series[0].data.map((d) => d.itemStyle.color);

    expect(colors).toEqual([
      THEME.destructive,
      THEME.destructive,
      THEME.muted,
      THEME.success,
      THEME.success,
    ]);
  });

  it('renders monospaced value labels on top of each bar', () => {
    const bucketMeans: VerdictBucketMean[] = [
      bucket('HIGHLY_OVERVALUED', -0.05),
      bucket('OVERVALUED', -0.01),
      bucket('FAIRLY_VALUED', 0.02),
      bucket('UNDERVALUED', 0.06),
      bucket('HIGHLY_UNDERVALUED', 0.12),
    ];

    const option = buildMonotonicityOption(bucketMeans, THEME);
    const series = option['series'] as {
      label: { show: boolean; position: string; fontFamily: string };
    }[];

    expect(series[0].label.show).toBe(true);
    expect(series[0].label.position).toBe('top');
    expect(series[0].label.fontFamily).toBe('monospace');
  });

  it('formats the bar label with es-ES locale (comma decimal), not the raw period decimal', () => {
    // ECharts renders on canvas — the label needs a JS function formatter (not the `'{c}%'`
    // template) to apply es-ES formatting. If the formatter fell back to the raw number, this
    // would read "12.3%" (period) instead of "12,3%" (comma) → FAILS.
    const bucketMeans: VerdictBucketMean[] = [bucket('UNDERVALUED', 0.123)];

    const option = buildMonotonicityOption(bucketMeans, THEME);
    const series = option['series'] as {
      label: { formatter: (params: { value?: number | string | null }) => string };
    }[];
    const formatter = series[0].label.formatter;

    expect(formatter({ value: 12.3 })).toBe('12,3%');
    // A null value (missing bucket) must not render a fabricated string.
    expect(formatter({ value: null })).toBe('');
  });

  it('fills in a missing bucket (not present in input) as null, never as a fabricated 0', () => {
    // Only 4 of the 5 buckets are present in the input.
    const bucketMeans: VerdictBucketMean[] = [
      bucket('HIGHLY_OVERVALUED', -0.05),
      bucket('OVERVALUED', -0.01),
      bucket('UNDERVALUED', 0.06),
      bucket('HIGHLY_UNDERVALUED', 0.12),
    ];

    const option = buildMonotonicityOption(bucketMeans, THEME);
    const series = option['series'] as { data: { value: number | null }[] }[];
    const xAxis = option['xAxis'] as { data: string[] };

    const fairlyValuedIndex = xAxis.data.indexOf('FAIRLY_VALUED');
    expect(series[0].data[fairlyValuedIndex].value).toBeNull();
  });
});
