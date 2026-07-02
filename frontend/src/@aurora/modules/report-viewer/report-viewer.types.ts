/**
 * Frontend mirror types for the report-engine contract.
 * The backend `@aurora/report-engine` is server-side; these types mirror the
 * ColumnMeta / ResultMeta / ExecuteReportResult shapes for the frontend.
 * HR-PORTS-001: no import from the backend module.
 */
import type { ColumnAlign } from '../../components/data-table/types';

// ---------------------------------------------------------------------------
// Column display config (mirrors backend ColumnDisplay — serializable only)
// ---------------------------------------------------------------------------

/**
 * Column data type for display hints (mirrors backend ColumnDisplayType).
 * Uses string union so the frontend can extend it without coupling to the backend enum.
 */
export type ColumnDisplayType = 'BOOLEAN' | 'DATE' | 'ENUM' | 'NUMBER' | 'STRING' | 'TIMESTAMP';

/**
 * Serializable per-column presentation config received from the backend via GraphQL JSON.
 * The frontend `buildReportColumns` interprets this into the `DataTableColumnDef`.
 * All fields are optional (D5: absent display = current role-based rendering).
 *
 * Design principle: `DataTableColumnDef` is the source of truth; `display` is its
 * serializable projection. Non-serializable parts (functions like `cell`) are
 * referenced by name via `cellRenderer`.
 *
 * Excluded fields and rationale:
 * - `hidden`: removed — was never a `DataTableColumnDef` field and was never wired.
 *   The real mechanism is the table's `columnVisibility` (out of scope). Dead hint.
 * - `relation`: not applicable to reports. Report rows are positional `unknown[][]`
 *   with engine-assigned accessors by index; there is no Sequelize `include` to derive.
 * - `sticky`: deferred — depends on the column-pinning quirk; add when a wide report needs it.
 */
export interface ColumnDisplay {
  /**
   * Human-readable header label for this column.
   * Priority: display.label > meta.label > meta.key.
   */
  label?: string;
  /** Column data type for cell renderer selection. */
  columnType?: ColumnDisplayType;
  /** Preferred column width in pixels. */
  size?: number;
  /** Minimum column width in pixels. */
  minSize?: number;
  /** Whether the column is sortable. */
  sortable?: boolean;
  /** Whether the column is filterable. */
  filterable?: boolean;
  /** Whether the column is exportable. */
  exportable?: boolean;
  /** Whether the column participates in full-text search. Mirrors DataTableColumnDef.searchable. */
  searchable?: boolean;
  /**
   * Header and cell text alignment. Typed as `ColumnAlign` to stay in sync with
   * `DataTableColumnDef.align` — the single source of truth for alignment values.
   * Only 'left' and 'right' are supported; 'center' is not a data-table mechanism.
   */
  align?: ColumnAlign;
  /**
   * Key of a registered frontend cell renderer (D4).
   * Resolved via the report cell-renderer registry.
   * Falls back to columnType/role when not registered.
   */
  cellRenderer?: string;
}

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
  /** Optional serializable display config from the cube author (D1). Absent = role-based rendering (D5). */
  display?: ColumnDisplay;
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

/** Category color tokens — fallback for reports whose category is missing or null. */
export const CATEGORY_COLORS: Record<string, string> = {
  Ventas: '#f97316',
  Finanzas: '#16a34a',
  RRHH: '#8b5cf6',
  Operaciones: '#3b82f6',
  Marketing: '#ec4899',
};

export const FAVORITES_COLOR = '#f5b301';

/**
 * Category relation as returned by the catalog query (D4).
 * The color travels from the wire — the frontend no longer reads CATEGORY_COLORS
 * for the primary color path; that map is a fallback only.
 */
export interface ReportCategory {
  id: string;
  name: string;
  /** Hex color string, e.g. '#f97316'. */
  color: string;
}

/** A report in the catalog list. */
export interface ReportDefinition {
  id: string;
  /** Cube key, e.g. `reporting.pilot`. */
  definitionKey: string;
  name: string;
  description: string;
  /**
   * Category relation carrying id, name, and color from the wire (D4).
   * Nullable: the backend SDL does not declare it as non-null.
   * A report may have no category when its category was soft-deleted.
   * Use `categoryColorFromReport` (which has a null-safe fallback) for display.
   */
  category?: ReportCategory;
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
