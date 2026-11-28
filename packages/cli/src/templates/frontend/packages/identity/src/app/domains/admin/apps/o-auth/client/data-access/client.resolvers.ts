/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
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
  queryGet,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type OAuthApplication, type OAuthClient } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { APPLICATION_LIST_CONFIG } from '../../application';
import { getClientStandaloneColumns } from '../client.columns';
import { CLIENT_DETAIL_CONFIG } from './client.detail-config';
import { CLIENT_LIST_CONFIG } from './client.list-config';
export const clientListResolver: ResolveFn<{
  pagination: DataTableData<OAuthClient> | undefined;
  workingState: ResolvedWorkingState;
  applicationOptions: OAuthApplication[];
}> = (route) => {
  const { queryPagination, paginationKey } = CLIENT_LIST_CONFIG;
  const columns = getClientStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'oAuth.client.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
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
    : queryPaginate<OAuthClient>(queryPagination, paginationKey, {
        query,
        constraint: where
          ? { where, relations: { applications: true } }
          : { relations: { applications: true } },
      });
  const applicationOptions$ = queryGet(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as OAuthApplication[]));
  return forkJoin({
    pagination: pagination$,
    workingState: of(workingState),
    applicationOptions: applicationOptions$,
  });
};

export const clientNewResolver: ResolveFn<{
  applicationOptions: OAuthApplication[];
}> = () => {
  const applicationOptions$ = queryGet(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as OAuthApplication[]));
  return forkJoin({ applicationOptions: applicationOptions$ });
};

export const clientDetailResolver: ResolveFn<
  {
    item: OAuthClient | null;
    applicationOptions: OAuthApplication[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = CLIENT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { applications: true } },
  }).pipe(map((item) => (item ?? null) as OAuthClient | null));
  const applicationOptions$ = queryGet(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as OAuthApplication[]));
  return forkJoin({ item: item$, applicationOptions: applicationOptions$ });
};
