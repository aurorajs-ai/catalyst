/**
 * Frontend mirror types for the report-engine contract.
 * The backend `@aurora/report-engine` is server-side; these types mirror the
 * ColumnMeta / ResultMeta / ExecuteReportResult shapes for the frontend.
 * HR-PORTS-001: no import from the backend module.
 */

// ---------------------------------------------------------------------------
// Column metadata (mirrors backend ColumnMeta)
// ---------------------------------------------------------------------------

export type ColumnRole = 'dimension' | 'measure';

/** Data types carried in ColumnMeta from the engine. */
export type ColumnDataTypeReporting =
  | 'STRING'
  | 'NUMBER'
  | 'DATE'
  | 'TIMESTAMP'
  | 'BOOLEAN'
  | 'UNKNOWN';

/** Metadata for a single column in the query result. */
export interface ReportColumnMeta {
  /** Dimension or measure key. */
  key: string;
  /** Role: dimension (group-by / text) or measure (aggregated number). */
  role: ColumnRole;
  /** Optional display label (falls back to key if absent). */
  label?: string;
  /** Unit suffix for measures (e.g. '€', '%'). */
  unit?: string;
  /** Data type hint for cell rendering. Defaults to STRING/NUMBER per role. */
  dataType?: ColumnDataTypeReporting;
}

// ---------------------------------------------------------------------------
// Filter descriptor (drives the generic filter form, T12)
// ---------------------------------------------------------------------------

export type FilterWidgetType = 'date-range' | 'select' | 'text';

/** Describes one filter control in the report's filter bar. */
export interface FilterDescriptor {
  /** Field key this filter applies to. */
  field: string;
  /** Human-readable label. */
  label: string;
  /** Widget type to render. */
  widget: FilterWidgetType;
  /** For 'select' widget: available options. */
  options?: { value: string; label: string }[];
}

/** The applied filter values emitted by the filter form. */
export type AppliedFilters = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Result shapes (mirrors backend ExecuteReportResult / TooLargeResult)
// ---------------------------------------------------------------------------

export interface ReportResultMeta {
  /** Total number of groups (server mode). null in client mode. */
  total: number | null;
  /** The result mode used. */
  mode: 'client' | 'server';
}

export interface ExecuteReportResultFE {
  columns: ReportColumnMeta[];
  rows: unknown[][];
  meta: ReportResultMeta;
}

export interface TooLargeResultFE {
  tooLarge: true;
  columns: [];
  rows: [];
  meta: { total: null };
}

export type ReportResultFE = ExecuteReportResultFE | TooLargeResultFE;

export function isTooLargeResult(r: ReportResultFE): r is TooLargeResultFE {
  return (r as TooLargeResultFE).tooLarge === true;
}

// ---------------------------------------------------------------------------
// Report definition (the "card" entity — Phase 3 will come from backend)
// ---------------------------------------------------------------------------

export type ReportResultMode = 'client' | 'server';

/** Category color tokens (intentional brand constants, theme-independent). */
export const CATEGORY_COLORS: Record<string, string> = {
  Ventas: '#f97316',
  Finanzas: '#16a34a',
  RRHH: '#8b5cf6',
  Operaciones: '#3b82f6',
  Marketing: '#ec4899',
};

export const FAVORITES_COLOR = '#f5b301';

/** A report in the catalog list. */
export interface ReportDefinition {
  id: string;
  /** Cube key, e.g. `reporting.pilot`. */
  definitionKey: string;
  name: string;
  description: string;
  category: string;
  /** Owner display name. */
  owner?: string;
  /** Human-readable update frequency. */
  updateFrequency?: string;
  /** ISO date string of last execution. */
  lastRunAt?: string;
  /** Row count from last execution. */
  lastRowCount?: number;
  /** Result mode of the underlying cube. */
  resultMode: ReportResultMode;
  /** Column metadata for the report. */
  columns: ReportColumnMeta[];
  /** Filter descriptors for the filter bar. */
  filterDescriptors?: FilterDescriptor[];
  /** Default selection (dimensions + measures). */
  selection?: {
    dimensions: string[];
    measures: string[];
  };
  /**
   * Whether the current account has favorited this report.
   * Derived from the catalog query `favorites` field: non-empty array ⟺ true.
   */
  isFavorite?: boolean;
}

// ---------------------------------------------------------------------------
// Viewer state machine (T13)
// ---------------------------------------------------------------------------

export type ViewerState =
  | { kind: 'no-selection' }
  | { kind: 'loading' }
  | { kind: 'populated'; result: ExecuteReportResultFE }
  | { kind: 'too-large' }
  | { kind: 'error'; message: string; code?: string }
  | { kind: 'forbidden' };
