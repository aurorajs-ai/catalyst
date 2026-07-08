/**
 * Apollo fetcher for the `reportingToggleReportFavoriteReport` mutation.
 *
 * Escape-hatch fetcher (inject Apollo directly), same pattern as
 * execute-report.fetcher.ts. The mutation payload only needs the report `id`;
 * the accountId is resolved server-side from the JWT (BR-REPORT-FAVORITE).
 *
 * MUST be called from an Angular injection context (component constructor,
 * field initializer, or `runInInjectionContext`).
 *
 * Returns an Observable<boolean> — true when the report is now favorited,
 * false when the favorite was removed.
 */

import { inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import { TOGGLE_REPORT_FAVORITE_MUTATION } from './toggle-favorite.graphql';

/**
 * Calls `reportingToggleReportFavoriteReport` for the given report id.
 *
 * MUST be called from an Angular injection context.
 *
 * @param reportId - The report's UUID (sent as `id` per `ReportingUpdateReportByIdInput`).
 * @returns Observable<boolean> emitting the new favorite state (true = favorited, false = removed).
 */
export function toggleReportFavorite(reportId: string): Observable<boolean> {
  const apollo = inject(Apollo);

  return apollo
    .mutate<Record<string, boolean>>({
      mutation: TOGGLE_REPORT_FAVORITE_MUTATION,
      variables: {
        payload: { id: reportId },
      },
    })
    .pipe(
      map((result) => {
        return result.data?.['reportingToggleReportFavoriteReport'] ?? false;
      }),
    );
}
