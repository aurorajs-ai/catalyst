/**
 * Pure mapping functions for the executeReport GraphQL operation.
 *
 * Kept in a dedicated file with NO Angular or Apollo imports so they can be
 * unit-tested in a plain Vitest environment (no JIT compiler, no injection
 * context required).
 *
 * Used by execute-report.fetcher.ts (which does carry Angular/Apollo imports).
 */

import type {
  ColumnDisplay,
  ExecuteReportParams,
  ExecuteReportResultFE,
  ReportColumnMeta,
  ReportDefinition,
  ReportResultFE,
} from '@aurora';

// ---------------------------------------------------------------------------
// Raw GraphQL response shapes (mirror backend ReportingReportResult)
// ---------------------------------------------------------------------------

/** Raw column meta as returned by the GraphQL layer (ReportingColumnMeta). */
export interface GqlColumnMeta {
  key: string;
  label?: string | null;
  /** 'dimension' | 'measure' — matches column role from report-cube.types.ts */
  type: string;
  unit?: string | null;
  display?: unknown | null;
}

/** Raw result meta as returned by the GraphQL layer (ReportingResultMeta). */
export interface GqlResultMeta {
  total: number | null;
  /** 'client' | 'server' */
  mode: string;
}

/** Raw normal result from the mutation (ReportingReportResult). */
export interface GqlExecuteReportResult {
  columns: GqlColumnMeta[];
  rows: unknown[][];
  meta: GqlResultMeta;
  tooLarge?: null | false;
}

/** Raw too-large sentinel from the mutation. */
export interface GqlTooLargeResult {
  tooLarge: true;
  columns?: null;
  rows?: null;
  meta?: null;
}

export type GqlReportResult = GqlExecuteReportResult | GqlTooLargeResult;

// ---------------------------------------------------------------------------
// Payload shape sent to the backend (ReportingExecuteReportInput)
// ---------------------------------------------------------------------------

/**
 * Payload sent to `reportingExecuteReportReport`.
 *
 * Matches `ReportingExecuteReportInput` from the backend SDL:
 *   definitionKey: String!
 *   selection: JSON!
 *   params: JSON
 *   pagination: JSON
 *   sort: JSON
 *   filters: JSON
 *
 * No `id` field — the old id-sentinel was a workaround for the obsolete SDL stub
 * and has been removed.
 */
export interface GqlExecuteReportPayload {
  /** Key of the registered ReportCube, e.g. "reporting.pilot". */
  definitionKey: string;
  /** ReportSelection as JSON: { dimensions, measures, filters?, sort? } */
  selection: {
    dimensions: string[];
    measures: string[];
    filters?: Array<{ id: string; value: unknown }>;
    sort?: Array<{ id: string; desc: boolean }>;
  };
  /** Optional extra parameters forwarded to the engine (open-ended map). */
  params?: Record<string, unknown>;
  /** Optional server-mode pagination: { page, pageSize }. */
  pagination?: { page: number; pageSize: number };
  /** Optional sort override: [{ id, desc }]. */
  sort?: Array<{ id: string; desc: boolean }>;
  /** Optional client-side filter override: [{ id, value }]. */
  filters?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Response mapper
// ---------------------------------------------------------------------------

/**
 * Maps the raw GraphQL mutation result to `ReportResultFE`.
 *
 * Pure function — no DI, no side effects.
 */
export function mapGqlResultToFE(raw: GqlReportResult): ReportResultFE {
  if (raw.tooLarge === true) {
    return { tooLarge: true, columns: [], rows: [], meta: { total: null } };
  }

  const normal = raw as GqlExecuteReportResult;

  const columns: ReportColumnMeta[] = (normal.columns ?? []).map((c) => {
    const col: ReportColumnMeta = {
      key: c.key,
      role: c.type === 'measure' ? 'measure' : 'dimension',
      label: c.label ?? undefined,
      unit: c.unit ?? undefined,
    };
    if (c.display != null) {
      col.display = c.display as ColumnDisplay;
    }
    return col;
  });

  const meta: ExecuteReportResultFE['meta'] = {
    total: normal.meta?.total ?? null,
    mode: normal.meta?.mode === 'server' ? 'server' : 'client',
  };

  return { columns, rows: normal.rows ?? [], meta };
}

// ---------------------------------------------------------------------------
// Payload builder
// ---------------------------------------------------------------------------

/**
 * Builds the GraphQL payload from a `ReportDefinition` + `ExecuteReportParams`.
 *
 * Emits the V2 shape matching `ReportingExecuteReportInput`:
 *   { definitionKey, selection, params?, pagination?, sort?, filters? }
 *
 * No `id` field — the old id-sentinel has been removed along with the SDL fix.
 *
 * Pure function — no DI, no side effects.
 */
export function buildExecuteReportPayload(
  report: ReportDefinition,
  params: ExecuteReportParams,
): GqlExecuteReportPayload {
  return {
    definitionKey: report.definitionKey,
    selection: {
      dimensions: report.selection?.dimensions ?? [],
      measures: report.selection?.measures ?? [],
    },
    pagination: params.pagination,
    sort: params.sort,
    filters: params.filters,
  };
}
