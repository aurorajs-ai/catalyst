/**
 * Route resolver for the triage inbox (design.md D7; pattern of `investment-idea.resolvers.ts`):
 * pre-loads the first page so the view opens with data already in `route.snapshot.data`. Uses the
 * composed FETCHER (`paginateTriageRows`), never a composable — resolvers have no lifecycle for
 * signals (catalyst-data-layer). Mirrors `usePaginatedDataTable`'s `buildFetchInput` shape: the
 * base filter goes in BOTH `query.where` and `constraint.where` so the returned `total` reflects
 * the filtered count.
 */
import { type ResolveFn } from '@angular/router';
import { DEFAULT_PAGE_SIZE, type DataTableData } from '@aurora';
import { type Observable } from 'rxjs';
import { type TriageRow } from './triage.derive';
import { paginateTriageRows, TRIAGE_BASE_WHERE } from './triage.graphql';

export const triageResolver: ResolveFn<DataTableData<TriageRow>> = (): Observable<
  DataTableData<TriageRow>
> =>
  paginateTriageRows({
    // No `order` here: `paginateTriageRows` applies the documented default (`capturedAt DESC`,
    // design.md D6) whenever the caller has not sorted explicitly.
    query: { where: TRIAGE_BASE_WHERE, offset: 0, limit: DEFAULT_PAGE_SIZE },
    constraint: { where: TRIAGE_BASE_WHERE },
  });
