/**
 * Pure builder: `priceSeries + markers -> EChartsCoreOption` (design.md TC5, tasks.md 1.3). DOM-free
 * and DI-free — the component reads the semantic tokens via `getComputedStyle` (same rasterization
 * approach as `@aurora/components/chart`) and hands them in already-resolved as `theme`, mirroring
 * `monotonicity-chart.options.ts`.
 *
 * Markpoints are TWO overlaid `scatter` series, not `MarkPointComponent` (design.md TC5): the
 * `AuroraChart` wrapper registers `ScatterChart` but not `MarkPointComponent`/`MarkLineComponent`,
 * and adding those would mean editing `@aurora/components/chart` (framework mode, out of scope).
 * Scatter gives per-point `symbol`/`itemStyle.color`/`label` control anyway — exactly what studies
 * (circle, verdict-colored) and decisions (diamond, `--foreground`) need.
 *
 * No earnings series exists (design.md TC3 — no data source): this builder only ever emits the
 * three series below, on purpose.
 */
import type { EChartsCoreOption } from 'echarts/core';
import type {
  DecisionMarker,
  MarkerColorRole,
  StudyMarker,
} from '../../data-access/evolution-markers.derive';

export interface EvolutionChartTheme {
  readonly destructive: string;
  readonly muted: string;
  readonly success: string;
  readonly foreground: string;
  /** Resolved `--chart-2` — the price line's color (design.md "V4"). */
  readonly line: string;
}

export interface EvolutionChartLabels {
  readonly priceSeriesName: string;
  readonly studySeriesName: string;
  readonly decisionSeriesName: string;
}

export interface EvolutionPricePoint {
  readonly date: string;
  readonly close: number;
}

const COLOR_BY_ROLE: Record<MarkerColorRole, keyof EvolutionChartTheme> = {
  destructive: 'destructive',
  muted: 'muted',
  success: 'success',
};

/** Alternates `top`/`bottom` by index so adjacent markers' labels do not collide (design.md TC5). */
function staggeredPosition(index: number): 'top' | 'bottom' {
  return index % 2 === 0 ? 'top' : 'bottom';
}

export function buildEvolutionOption(
  priceSeries: EvolutionPricePoint[],
  studyPoints: StudyMarker[],
  decisionPoints: DecisionMarker[],
  theme: EvolutionChartTheme,
  labels: EvolutionChartLabels,
): EChartsCoreOption {
  const priceData = priceSeries.map((point): [number, number] => [
    Date.parse(point.date),
    point.close,
  ]);

  const studyData = studyPoints.map((point, index) => ({
    value: [Date.parse(point.date), point.price],
    itemStyle: { color: theme[COLOR_BY_ROLE[point.colorRole]] },
    label: {
      show: true,
      formatter: point.label,
      position: staggeredPosition(index),
      fontFamily: 'monospace',
    },
  }));

  const decisionData = decisionPoints.map((point, index) => ({
    value: [Date.parse(point.date), point.price],
    itemStyle: { color: theme.foreground },
    label: {
      show: true,
      formatter: point.label,
      position: staggeredPosition(index),
    },
  }));

  return {
    legend: { top: 0, right: 0 },
    grid: { left: 48, right: 48, top: 48, bottom: 40 },
    xAxis: { type: 'time' },
    yAxis: { type: 'value' },
    series: [
      {
        name: labels.priceSeriesName,
        type: 'line',
        data: priceData,
        showSymbol: false,
        sampling: 'lttb',
        lineStyle: { color: theme.line },
        areaStyle: { color: theme.line, opacity: 0.08 },
      },
      {
        name: labels.studySeriesName,
        type: 'scatter',
        symbol: 'circle',
        symbolSize: 10,
        data: studyData,
      },
      {
        name: labels.decisionSeriesName,
        type: 'scatter',
        symbol: 'diamond',
        symbolSize: 12,
        data: decisionData,
      },
    ],
  };
}
