/**
 * Apollo fetcher for the `reportingGetReportingCatalogReport` query.
 *
 * This is an escape-hatch fetcher (inject Apollo directly) following the same
 * pattern as execute-report.fetcher.ts. The catalog query returns a dedicated
 * read-model shape (ReportingCatalogReport[], design D8 — not ReportingReport)
 * that does not go through the generic CRUD layer.
 *
 * MUST be called from an Angular injection context (component constructor,
 * field initializer, or `runInInjectionContext`).
 *
 * Pure mapping logic lives in `report-catalog.mappers.ts` (no Angular imports)
 * so it can be unit-tested without the JIT compiler.
 */

import { inject } from '@angular/core';
import type { ReportDefinition } from '@aurora';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import { GET_REPORT_CATALOG_QUERY } from './report-catalog.graphql';
import { mapGqlCatalogToReportDefinitions, type GqlCatalogReport } from './report-catalog.mappers';

/**
 * Returns an Observable that fetches the full report catalog from the backend
 * and maps it to `ReportDefinition[]`.
 *
 * MUST be called from an Angular injection context.
 */
export function queryReportCatalog(): Observable<ReportDefinition[]> {
  const apollo = inject(Apollo);

  return apollo
    .query<Record<string, GqlCatalogReport[]>>({
      query: GET_REPORT_CATALOG_QUERY,
      variables: {
        query: {},
        constraint: {},
      },
    })
    .pipe(
      map((result) => {
        const rows = result.data?.['reportingGetReportingCatalogReport'] ?? [];
        return mapGqlCatalogToReportDefinitions(rows);
      }),
    );
}
