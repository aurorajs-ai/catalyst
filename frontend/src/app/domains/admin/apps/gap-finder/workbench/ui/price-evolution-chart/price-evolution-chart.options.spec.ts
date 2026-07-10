/**
 * TDD spec for `buildEvolutionOption` — the pure ECharts option builder for the V4 price chart
 * (design.md TC5, tasks.md 1.3). DOM-free: the component resolves the semantic tokens via
 * `getComputedStyle` and hands them in already-resolved as `theme` (mirrors
 * `monotonicity-chart.options.spec.ts`'s convention).
 */
import type { DecisionMarker, StudyMarker } from '../../data-access/evolution-markers.derive';
import { buildEvolutionOption, type EvolutionChartTheme } from './price-evolution-chart.options';

const THEME: EvolutionChartTheme = {
  destructive: 'rgb(200, 0, 0)',
  muted: 'rgb(120, 120, 120)',
  success: 'rgb(0, 150, 0)',
  foreground: 'rgb(20, 20, 20)',
  line: 'rgb(30, 80, 200)',
};

const LABELS = {
  priceSeriesName: 'Cotización',
  studySeriesName: 'Estudios',
  decisionSeriesName: 'Decisiones',
};

function priceSeries() {
  return [
    { date: '2024-01-01T00:00:00.000Z', close: 100 },
    { date: '2024-01-02T00:00:00.000Z', close: 102 },
  ];
}

function studyPoint(overrides: Partial<StudyMarker> = {}): StudyMarker {
  return {
    date: '2024-01-01T00:00:00.000Z',
    price: 100,
    colorRole: 'success',
    label: 'S1',
    ...overrides,
  };
}

function decisionPoint(overrides: Partial<DecisionMarker> = {}): DecisionMarker {
  return { date: '2024-01-01T00:00:00.000Z', price: 100, label: 'Entrada', ...overrides };
}

describe('buildEvolutionOption', () => {
  it('renders the price series as a line with lttb sampling, no symbols, and the themed line color', () => {
    const option = buildEvolutionOption([], [], [], THEME, LABELS);
    const series = option['series'] as {
      type: string;
      sampling?: string;
      showSymbol?: boolean;
      lineStyle?: { color: string };
    }[];

    expect(series[0].type).toBe('line');
    expect(series[0].sampling).toBe('lttb');
    expect(series[0].showSymbol).toBe(false);
    expect(series[0].lineStyle?.color).toBe(THEME.line);
  });

  it('maps price rows to [timestamp, close] pairs, in order', () => {
    const option = buildEvolutionOption(priceSeries(), [], [], THEME, LABELS);
    const series = option['series'] as { data: [number, number][] }[];

    expect(series[0].data).toEqual([
      [Date.parse('2024-01-01T00:00:00.000Z'), 100],
      [Date.parse('2024-01-02T00:00:00.000Z'), 102],
    ]);
  });

  it('passes an empty/null price series through as a gap, never a fabricated zero point', () => {
    const option = buildEvolutionOption([], [], [], THEME, LABELS);
    const series = option['series'] as { data: unknown[] }[];

    expect(series[0].data).toEqual([]);
  });

  it('renders study markers as a circle scatter series colored per-point from the theme', () => {
    const studies = [
      studyPoint({ label: 'S1', colorRole: 'destructive' }),
      studyPoint({ label: 'S2', colorRole: 'muted' }),
      studyPoint({ label: 'S3', colorRole: 'success' }),
    ];

    const option = buildEvolutionOption([], studies, [], THEME, LABELS);
    const series = option['series'] as {
      type: string;
      symbol: string;
      data: { itemStyle: { color: string } }[];
    }[];

    expect(series[1].type).toBe('scatter');
    expect(series[1].symbol).toBe('circle');
    expect(series[1].data.map((d) => d.itemStyle.color)).toEqual([
      THEME.destructive,
      THEME.muted,
      THEME.success,
    ]);
  });

  it('renders decision markers as a diamond scatter series colored --foreground, labeled "Entrada"', () => {
    const option = buildEvolutionOption([], [], [decisionPoint(), decisionPoint()], THEME, LABELS);
    const series = option['series'] as {
      type: string;
      symbol: string;
      data: { itemStyle: { color: string }; label: { formatter: string } }[];
    }[];

    expect(series[2].type).toBe('scatter');
    expect(series[2].symbol).toBe('diamond');
    expect(series[2].data.every((d) => d.itemStyle.color === THEME.foreground)).toBe(true);
    expect(series[2].data.every((d) => d.label.formatter === 'Entrada')).toBe(true);
  });

  it('renders EXACTLY 3 series — line, study scatter, decision scatter — never an earnings series', () => {
    const option = buildEvolutionOption(
      priceSeries(),
      [studyPoint()],
      [decisionPoint()],
      THEME,
      LABELS,
    );
    const series = option['series'] as unknown[];

    expect(series).toHaveLength(3);
  });

  it('staggers scatter labels top/bottom by index to avoid collisions', () => {
    const studies = [
      studyPoint({ label: 'S1' }),
      studyPoint({ label: 'S2' }),
      studyPoint({ label: 'S3' }),
    ];
    const option = buildEvolutionOption([], studies, [], THEME, LABELS);
    const series = option['series'] as { data: { label: { position: string } }[] }[];

    const positions = series[1].data.map((d) => d.label.position);
    expect(positions[0]).not.toBe(positions[1]);
    expect(positions[0]).toBe(positions[2]);
  });

  it('gives the grid at least 44px of right margin for the staggered right-edge labels', () => {
    const option = buildEvolutionOption([], [], [], THEME, LABELS);
    const grid = option['grid'] as { right: number };

    expect(grid.right).toBeGreaterThanOrEqual(44);
  });

  it('places the legend top-right', () => {
    const option = buildEvolutionOption([], [], [], THEME, LABELS);
    const legend = option['legend'] as { top: number | string; right: number | string };

    expect(legend.top).toBeDefined();
    expect(legend.right).toBeDefined();
  });

  it('names each series from the labels object (legend entries)', () => {
    const option = buildEvolutionOption(
      priceSeries(),
      [studyPoint()],
      [decisionPoint()],
      THEME,
      LABELS,
    );
    const series = option['series'] as { name: string }[];

    expect(series.map((s) => s.name)).toEqual([
      LABELS.priceSeriesName,
      LABELS.studySeriesName,
      LABELS.decisionSeriesName,
    ]);
  });
});
