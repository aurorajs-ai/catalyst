/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type OAuthAuthorizationCode } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getAuthorizationCodeStandaloneColumns } from '../authorization-code.columns';
import { AUTHORIZATION_CODE_DETAIL_CONFIG } from './authorization-code.detail-config';
import { AUTHORIZATION_CODE_LIST_CONFIG } from './authorization-code.list-config';
export const authorizationCodeListResolver: ResolveFn<{
  pagination: DataTableData<OAuthAuthorizationCode> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = AUTHORIZATION_CODE_LIST_CONFIG;
  const columns = getAuthorizationCodeStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'oAuth.authorizationCode.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const relations = getRelationsNode(columns);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
    relations,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<OAuthAuthorizationCode>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const authorizationCodeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const authorizationCodeDetailResolver: ResolveFn<OAuthAuthorizationCode | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = AUTHORIZATION_CODE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as OAuthAuthorizationCode | null),
  );
};
