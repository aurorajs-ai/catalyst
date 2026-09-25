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
  ReportFilterOperator,
  ReportResultFE,
} from '@aurora';
import {
  ReportingExecuteReportInput,
  ReportingReportFilterOperatorEnum,
} from '@src/src/app/aurora.types';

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
// Payload builder — execution BY REPORT INSTANCE (design D2)
// ---------------------------------------------------------------------------

/**
 * Operator literal (report-viewer.types.ts) -> generated GraphQL enum. The enum
 * VALUES already equal the literals ('eq' | 'gte' | 'within'), but the lookup
 * keeps the mapping explicit — the one place that would need a new case if the
 * two ever diverged.
 */
const OPERATOR_TO_GQL: Record<ReportFilterOperator, ReportingReportFilterOperatorEnum> = {
  eq: ReportingReportFilterOperatorEnum.eq,
  gte: ReportingReportFilterOperatorEnum.gte,
  within: ReportingReportFilterOperatorEnum.within,
};

/**
 * Builds the GraphQL payload from a `ReportDefinition` + `ExecuteReportParams`.
 *
 * Execution is BY REPORT INSTANCE (design D2): the payload carries only the
 * report's id plus runtime-only filters/sort/pagination — no definitionKey,
 * no selection, no id-sentinel workaround.
 *
 * The `report` parameter is narrowed to `Pick<ReportDefinition, 'id'>` (task 4.1):
 * this function reads nothing else off it, and a report widget's probe/refresh
 * execution (task 4.2+) only ever has the stored `reportId`, never a full
 * `ReportDefinition` — no cast, no catalog lookup to reconstruct one.
 *
 * Pure function — no DI, no side effects.
 */
export function buildExecuteReportPayload(
  report: Pick<ReportDefinition, 'id'>,
  params: ExecuteReportParams,
): ReportingExecuteReportInput {
  return {
    reportId: report.id,
    filters: params.filters?.map((filter) => ({
      id: filter.id,
      operator: OPERATOR_TO_GQL[filter.operator],
      value: filter.value,
    })),
    sort: params.sort,
    pagination: params.pagination,
  };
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
