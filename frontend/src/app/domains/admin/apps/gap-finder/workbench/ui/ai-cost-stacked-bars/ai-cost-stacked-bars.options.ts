/**
 * Pure builder: `monthlyProviderCosts -> EChartsCoreOption` (design D2/D5, spec
 * add-gap-finder-ai-costs-view: "one bar series per provider, common stack, months on the X axis,
 * ramp colors, euro tooltip"). Deliberately DOM-free and DI-free — the resolved `--chart-1..5` ramp
 * is passed in already computed by the component (via `getComputedStyle` + canvas rasterization,
 * same approach as `@aurora/components/chart` itself), so this function stays testable without a
 * browser (calques `monotonicity-chart.options.ts`).
 */
import type { EChartsCoreOption } from 'echarts/core';
import type { AiCostsMonthlyProvider } from '../../data-access/ai-costs.graphql';
import { formatEsNumber } from '../nullable-value/es-number-format';

const STACK_ID = 'ai-cost-stacked-bars';

// Same convention as `triage.columns.ts`/`positions.columns.ts`: any raw string reaching an
// HTML sink gets entity-escaped.
function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** `2026-07-01T00:00:00.000Z` -> `'07/2026'` (es-ES month/year, UTC — matches the backend's UTC bucket). */
function formatMonthLabel(monthIso: string): string {
  const date = new Date(monthIso);
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${month}/${date.getUTCFullYear()}`;
}

export function buildAiCostStackedBarsOption(
  data: readonly AiCostsMonthlyProvider[],
  theme: readonly string[],
): EChartsCoreOption {
  // Distinct months, chronological (ISO strings sort lexicographically), and distinct providers,
  // alphabetical — both derived from the data itself so an empty payload yields empty axes/series,
  // never a fabricated month or provider.
  const months = Array.from(new Set(data.map((row) => row.month))).sort();
  const providers = Array.from(new Set(data.map((row) => row.provider))).sort();

  const byMonthProvider = new Map<string, AiCostsMonthlyProvider>();
  for (const row of data) {
    byMonthProvider.set(`${row.month}::${row.provider}`, row);
  }

  const series = providers.map((provider, index) => ({
    name: provider,
    type: 'bar' as const,
    stack: STACK_ID,
    itemStyle: { color: theme[index % theme.length] },
    // A (month, provider) combination absent from `data` renders a REAL 0 — never a gap/null,
    // which would visually break a stacked series (design D2).
    data: months.map((month) => byMonthProvider.get(`${month}::${provider}`)?.costUsd ?? 0),
  }));

  return {
    legend: { top: 'top', data: providers },
    tooltip: {
      trigger: 'axis',
      // ECharts renders on canvas — the tooltip needs a JS function formatter (not a template
      // string) to apply es-ES locale formatting, same escape hatch as `monotonicity-chart`.
      // The tooltip is an HTML sink: seriesName is a DB string (ai_usage.provider) and
      // axisValueLabel is ECharts-rendered text — both are escaped.
      formatter: (
        params: { seriesName: string; value: number; axisValueLabel?: string }[],
      ): string => {
        const header = params[0]?.axisValueLabel;
        // Zero-value series lines add noise without information (a provider untouched that
        // month) — filtered for readability; the month header is kept regardless.
        const lines = params
          .filter((p) => p.value !== 0)
          .map((p) => `${escapeHtml(p.seriesName)}: ${formatEsNumber(p.value, 2)} €`);
        return header ? [escapeHtml(header), ...lines].join('<br/>') : lines.join('<br/>');
      },
    },
    xAxis: { type: 'category', data: months.map(formatMonthLabel) },
    yAxis: { type: 'value' },
    series,
  };
}
