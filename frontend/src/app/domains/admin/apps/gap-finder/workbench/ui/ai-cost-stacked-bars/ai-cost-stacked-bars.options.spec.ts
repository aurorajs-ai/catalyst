/**
 * TDD spec for `buildAiCostStackedBarsOption` — the pure ECharts option builder for the V7 "Costes
 * de IA" monthly-per-provider stacked bars (design D2/D5, add-gap-finder-ai-costs-view). No DOM, no
 * `<aurora-chart>` — the component reads `--chart-1..5` via `getComputedStyle` and hands the
 * RESOLVED ramp in as `theme`; this function only maps data (calques `monotonicity-chart.options.spec.ts`).
 */
import type { AiCostsMonthlyProvider } from '../../data-access/ai-costs.graphql';
import { buildAiCostStackedBarsOption } from './ai-cost-stacked-bars.options';

const THEME = ['rgb(1,1,1)', 'rgb(2,2,2)', 'rgb(3,3,3)', 'rgb(4,4,4)', 'rgb(5,5,5)'];

function bucket(overrides: Partial<AiCostsMonthlyProvider> = {}): AiCostsMonthlyProvider {
  return {
    month: '2026-07-01T00:00:00.000Z',
    provider: 'anthropic',
    costUsd: 10,
    unpricedCalls: 0,
    ...overrides,
  };
}

describe('buildAiCostStackedBarsOption', () => {
  it('produces one bar series per DISTINCT provider, sharing a common stack', () => {
    const data: AiCostsMonthlyProvider[] = [
      bucket({ month: '2026-06-01T00:00:00.000Z', provider: 'anthropic', costUsd: 5 }),
      bucket({ month: '2026-06-01T00:00:00.000Z', provider: 'openai', costUsd: 3 }),
      bucket({ month: '2026-07-01T00:00:00.000Z', provider: 'anthropic', costUsd: 10 }),
      bucket({ month: '2026-07-01T00:00:00.000Z', provider: 'openai', costUsd: 7 }),
    ];

    const option = buildAiCostStackedBarsOption(data, THEME);
    const series = option['series'] as { type: string; stack: string; name: string }[];

    expect(series).toHaveLength(2);
    expect(series.every((s) => s.type === 'bar')).toBe(true);
    expect(new Set(series.map((s) => s.stack)).size).toBe(1); // ONE shared stack id
    expect(series.map((s) => s.name).sort()).toEqual(['anthropic', 'openai']);
  });

  it('puts the months on the X axis in chronological order, formatted MM/AAAA', () => {
    const data: AiCostsMonthlyProvider[] = [
      bucket({ month: '2026-07-01T00:00:00.000Z' }),
      bucket({ month: '2026-05-01T00:00:00.000Z' }),
      bucket({ month: '2026-06-01T00:00:00.000Z' }),
    ];

    const option = buildAiCostStackedBarsOption(data, THEME);
    const xAxis = option['xAxis'] as { data: string[] };

    expect(xAxis.data).toEqual(['05/2026', '06/2026', '07/2026']);
  });

  it('assigns ramp colors per series, cycling the theme array by series order', () => {
    const data: AiCostsMonthlyProvider[] = [
      bucket({ provider: 'anthropic' }),
      bucket({ provider: 'openai' }),
    ];

    const option = buildAiCostStackedBarsOption(data, THEME);
    const series = option['series'] as { name: string; itemStyle: { color: string } }[];
    const byName = new Map(series.map((s) => [s.name, s.itemStyle.color]));

    // Deterministic assignment — same providers in the same (sorted) order always get the same slots.
    expect(byName.get('anthropic')).toBe(THEME[0]);
    expect(byName.get('openai')).toBe(THEME[1]);
  });

  it('a missing (month, provider) combination renders a REAL 0 segment, never a gap in the stack', () => {
    const data: AiCostsMonthlyProvider[] = [
      bucket({ month: '2026-06-01T00:00:00.000Z', provider: 'anthropic', costUsd: 5 }),
      bucket({ month: '2026-07-01T00:00:00.000Z', provider: 'anthropic', costUsd: 10 }),
      // openai has NO row at all for June — must still render a 0, not a gap/null.
      bucket({ month: '2026-07-01T00:00:00.000Z', provider: 'openai', costUsd: 7 }),
    ];

    const option = buildAiCostStackedBarsOption(data, THEME);
    const series = option['series'] as { name: string; data: number[] }[];
    const openaiSeries = series.find((s) => s.name === 'openai')!;

    expect(openaiSeries.data[0]).toBe(0); // June
    expect(openaiSeries.data[1]).toBe(7); // July
  });

  it('formats the tooltip in es-ES with a euro suffix via a JS formatter (canvas has no DOM/pipe)', () => {
    const option = buildAiCostStackedBarsOption([bucket({ costUsd: 12345.6 })], THEME);
    const tooltip = option['tooltip'] as {
      formatter: (params: { seriesName: string; value: number; axisValueLabel?: string }[]) => string;
    };

    // es-ES (real CLDR data) only groups from 5 integer digits onward — same documented gotcha as
    // `es-number-format.spec.ts`; 12345.6 is used here (not 1234.5) so grouping actually triggers.
    const rendered = tooltip.formatter([{ seriesName: 'anthropic', value: 12345.6 }]);
    expect(rendered).toContain('12.345,60');
    expect(rendered).toContain('€');
  });

  it('escapes the provider name in the HTML tooltip — a DB string is an XSS sink here', () => {
    const option = buildAiCostStackedBarsOption([bucket()], THEME);
    const tooltip = option['tooltip'] as {
      formatter: (params: { seriesName: string; value: number }[]) => string;
    };

    const rendered = tooltip.formatter([
      { seriesName: '<img src=x onerror=alert(1)>', value: 10 },
    ]);
    expect(rendered).not.toContain('<img');
    expect(rendered).toContain('&lt;img');
  });

  it('includes the month header (axisValueLabel) so hover keeps month context (trivia I2)', () => {
    const option = buildAiCostStackedBarsOption([bucket()], THEME);
    const tooltip = option['tooltip'] as {
      formatter: (params: { seriesName: string; value: number; axisValueLabel?: string }[]) => string;
    };

    const rendered = tooltip.formatter([
      { seriesName: 'anthropic', value: 10, axisValueLabel: '07/2026' },
    ]);
    expect(rendered).toContain('07/2026');
  });

  it('escapes the axisValueLabel too — it is also a rendered string reaching an HTML sink', () => {
    const option = buildAiCostStackedBarsOption([bucket()], THEME);
    const tooltip = option['tooltip'] as {
      formatter: (params: { seriesName: string; value: number; axisValueLabel?: string }[]) => string;
    };

    const rendered = tooltip.formatter([
      { seriesName: 'anthropic', value: 10, axisValueLabel: '<img src=x onerror=alert(1)>' },
    ]);
    expect(rendered).not.toContain('<img');
    expect(rendered).toContain('&lt;img');
  });

  it('filters zero-value series lines from the tooltip for readability, but keeps the month header', () => {
    const option = buildAiCostStackedBarsOption([bucket()], THEME);
    const tooltip = option['tooltip'] as {
      formatter: (params: { seriesName: string; value: number; axisValueLabel?: string }[]) => string;
    };

    const rendered = tooltip.formatter([
      { seriesName: 'anthropic', value: 10, axisValueLabel: '07/2026' },
      { seriesName: 'openai', value: 0, axisValueLabel: '07/2026' },
    ]);
    expect(rendered).toContain('07/2026');
    expect(rendered).toContain('anthropic');
    expect(rendered).not.toContain('openai');
  });

  it('positions the legend at the top (handoff §V7: "leyenda arriba")', () => {
    const option = buildAiCostStackedBarsOption([bucket()], THEME);
    const legend = option['legend'] as { top: string };
    expect(legend.top).toBe('top');
  });

  it('an entirely empty input yields an empty series list, never fabricated data', () => {
    const option = buildAiCostStackedBarsOption([], THEME);
    expect(option['series']).toEqual([]);
    expect((option['xAxis'] as { data: string[] }).data).toEqual([]);
  });
});
