/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type AuditingHttpCommunication } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getHttpCommunicationStandaloneColumns } from '../http-communication.columns';
import { HTTP_COMMUNICATION_DETAIL_CONFIG } from './http-communication.detail-config';
import { HTTP_COMMUNICATION_LIST_CONFIG } from './http-communication.list-config';
export const httpCommunicationListResolver: ResolveFn<{
  pagination: DataTableData<AuditingHttpCommunication> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = HTTP_COMMUNICATION_LIST_CONFIG;
  const columns = getHttpCommunicationStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'auditing.httpCommunication.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter, columns);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<AuditingHttpCommunication>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const httpCommunicationDetailResolver: ResolveFn<AuditingHttpCommunication | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = HTTP_COMMUNICATION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AuditingHttpCommunication | null),
  );
};
