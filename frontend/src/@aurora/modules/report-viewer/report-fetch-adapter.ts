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
      pagination: { page: 1, pageSize: 20 },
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
