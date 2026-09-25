import type { Observable } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import type {
  ReportDefinition,
  ReportFilter,
  ReportResultFE,
  ReportSort,
} from './report-viewer.types';

export interface ExecuteReportParams {
  pagination?: { page: number; pageSize: number };
  sort?: ReportSort[];
  filters?: ReportFilter[];
}

export type ExecuteReportFn = (params: ExecuteReportParams) => Observable<ReportResultFE>;

/**
 * Page size options offered by the viewer's `au-table-pagination` selector.
 * `REPORT_DEFAULT_PAGE_SIZE` below MUST be one of these — enforced by
 * `report-viewer.component.spec.ts`, not by the type system, since `input<number[]>`
 * on `TablePagination` does not accept a narrowed literal-tuple type.
 */
export const REPORT_PAGE_SIZES: number[] = [10, 25, 50, 100];

/**
 * Single source of truth for the server-mode page size: the initial/Apply fetch
 * (below) and the table's own pagination state (`usePaginatedDataTable`'s
 * `defaultPageSize` in `ReportViewerComponent`) MUST agree, or the table starts
 * on a page size different from the one page 1 was fetched with, and page 2
 * re-requests rows already shown on page 1. MUST be one of `REPORT_PAGE_SIZES`
 * above, and matches the backend's own default when `pagination` is omitted
 * (`DEFAULT_PAGE_SIZE` in `report-engine/result-modes/server-mode.ts`).
 */
export const REPORT_DEFAULT_PAGE_SIZE = 25;

/**
 * Fetch adapter for the report viewer (T11).
 *
 * - Client mode: single fetch, page/sort changes do NOT re-fetch (TanStack handles in-memory).
 * - Server mode: re-fetches on every page / sort / filter change.
 *
 * The `executeReport` function is injectable for testing (mock) and will be
 * replaced with a real Apollo call in Phase 3.
 *
 * Re-fetch on page/sort is NOT triggered by calling methods on this adapter —
 * it is driven by the `usePaginatedDataTable` `paginate` closure in
 * `ReportViewerComponent.rebuildPaginatedTable()`, which calls `adapter.fetch()`
 * directly on every TanStack page/sort change.
 */
export class ReportFetchAdapter {
  private _report: ReportDefinition | null = null;
  private _executeFn: ExecuteReportFn | null = null;
  private _result: ReportResultFE | null = null;
  private _loading = false;

  get result(): ReportResultFE | null {
    return this._result;
  }

  get loading(): boolean {
    return this._loading;
  }

  setReport(report: ReportDefinition): void {
    this._report = report;
  }

  setExecuteFn(fn: ExecuteReportFn): void {
    this._executeFn = fn;
  }

  async fetch(extraParams: Partial<ExecuteReportParams>): Promise<ReportResultFE | null> {
    if (!this._executeFn || !this._report) return null;

    const params: ExecuteReportParams = {
      pagination: { page: 1, pageSize: REPORT_DEFAULT_PAGE_SIZE },
      sort: [],
      filters: [],
      ...extraParams,
    };

    this._loading = true;
    try {
      const result = await firstValueFrom(this._executeFn(params));
      this._result = result;
      return result;
    } finally {
      this._loading = false;
    }
  }
}
