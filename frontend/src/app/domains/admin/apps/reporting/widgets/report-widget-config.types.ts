/**
 * Report widget configuration shape (design D7).
 *
 * `{ version, reportId, filters, mapping }` — `mapping` is the only part specific
 * to a widget's visualization. No sort, fixed date, cube key or selection lives
 * here (spec: "Report widget configuration shape").
 *
 * No Angular imports — pure types, shared by the validators, the editor and the
 * three widget components (group 4).
 */
import type { FilterDescriptor, ReportColumnMeta } from '@aurora';
import type { PeriodUnit, RelativePeriod } from './relative-period';

export type { PeriodUnit, RelativePeriod };

/** Maps a cube filter key (e.g. `createdAt`) to the relative period applied to it. */
export type ReportWidgetFilters = Record<string, RelativePeriod>;

interface ReportWidgetConfigBase {
  version: number;
  reportId: string;
  filters: ReportWidgetFilters;
}

export interface ValueWidgetMapping {
  /** At least one column key. */
  columns: string[];
  /** Row to read from the result, 0-based. Defaults to 0 (the first row). */
  rowIndex: number;
  /** Whether to execute a second, shifted-period run and show the delta. */
  compare: boolean;
}

export interface ValueWidgetConfig extends ReportWidgetConfigBase {
  mapping: ValueWidgetMapping;
}

export const SERIES_CHART_TYPE = { LINE: 'line', BAR: 'bar' } as const;
export type SeriesChartType = (typeof SERIES_CHART_TYPE)[keyof typeof SERIES_CHART_TYPE];

export interface SeriesWidgetMapping {
  /** Dimension column plotted on the X axis. */
  x: string;
  /** At least one measure column, one series each. */
  y: string[];
  chartType: SeriesChartType;
}

export interface SeriesWidgetConfig extends ReportWidgetConfigBase {
  mapping: SeriesWidgetMapping;
}

export interface TableWidgetMapping {
  /** At least one column key. */
  columns: string[];
  /** Row cap, 1..50. */
  limit: number;
}

export interface TableWidgetConfig extends ReportWidgetConfigBase {
  mapping: TableWidgetMapping;
}

export type ReportWidgetConfig = ValueWidgetConfig | SeriesWidgetConfig | TableWidgetConfig;

/**
 * Semantic context a `validateConfig` call MAY receive (design D3's `context`
 * parameter, specialized for report widgets). Both fields are optional and
 * independent — a caller supplies exactly the ones its phase produced:
 *   - `resultColumns`: supplied by the WIDGET after execution, for the
 *     column-role check (phase 3, D7). The widget never fetches the catalog, so
 *     it never supplies `filterDescriptors`.
 *   - `filterDescriptors`: supplied ONLY by the EDITOR, which is the one place
 *     that reads the catalog (D7) — checks a configured filter key against the
 *     cube's declared date filters.
 */
export interface ReportWidgetValidationContext {
  resultColumns?: ReportColumnMeta[];
  filterDescriptors?: FilterDescriptor[];
}
