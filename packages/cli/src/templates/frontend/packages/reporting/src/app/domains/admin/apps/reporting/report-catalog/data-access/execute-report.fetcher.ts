/**
 * Apollo fetcher for the `reportingExecuteReportReport` mutation.
 *
 * This is an escape-hatch fetcher (inject Apollo directly) because:
 *   - The operation returns a custom shape (ReportResult, not a CRUD entity).
 *   - The generic `mutateCreate` fetcher wraps variables under `{ payload }`
 *     but cannot extract `columns`, `rows`, `meta` from a non-standard return.
 *
 * The returned function signature matches `ExecuteReportFn` from
 * `report-fetch-adapter.ts`:
 *   (params: ExecuteReportParams) => Observable<ReportResultFE>
 *
 * Pure mapping logic lives in `execute-report.mappers.ts` (no Angular imports)
 * so it can be unit-tested without the JIT compiler. Execution is BY REPORT
 * INSTANCE (design D2) — the payload is `ReportingExecuteReportInput` from the
 * generated `aurora.types`, not a hand-rolled interface.
 */

import { inject } from '@angular/core';
import type { ExecuteReportParams, ReportDefinition, ReportResultFE } from '@aurora';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import { EXECUTE_REPORT_MUTATION } from './execute-report.graphql';
import {
  buildExecuteReportPayload,
  mapGqlResultToFE,
  type GqlReportResult,
} from './execute-report.mappers';

// Re-export the pure helpers so existing code that imported from this file
// continues to work without changes.
export {
  buildExecuteReportPayload,
  mapGqlResultToFE,
  type GqlReportResult,
} from './execute-report.mappers';

/**
 * Returns an `ExecuteReportFn` bound to a specific report.
 *
 * The `report` parameter is narrowed to `Pick<ReportDefinition, 'id'>` (task 4.1) —
 * `buildExecuteReportPayload` reads nothing else off it, and a report widget only
 * ever has the stored `reportId` (never a full `ReportDefinition`) for its probe
 * and refresh executions (task 4.2+). The catalog component keeps passing a full
 * `ReportDefinition`, which is structurally assignable — no cast either side.
 *
 * MUST be called from an Angular injection context (component constructor,
 * `inject()` call, or `runInInjectionContext`).
 *
 * @example
 * ```typescript
 * // Inside a component (or via runInInjectionContext):
 * const executeFn = makeExecuteReportFn(report);
 * viewerRef.setExecuteFn(executeFn);
 * ```
 */
export function makeExecuteReportFn(
  report: Pick<ReportDefinition, 'id'>,
): (params: ExecuteReportParams) => Observable<ReportResultFE> {
  const apollo = inject(Apollo);

  return (params: ExecuteReportParams): Observable<ReportResultFE> => {
    const payload = buildExecuteReportPayload(report, params);

    return apollo
      .mutate<Record<string, GqlReportResult>>({
        mutation: EXECUTE_REPORT_MUTATION,
        variables: { payload },
      })
      .pipe(
        map((result) => {
          const raw = result.data?.['reportingExecuteReportReport'];
          if (raw == null) {
            throw new Error('[executeReport] Server returned no data');
          }
          return mapGqlResultToFE(raw);
        }),
      );
  };
}
