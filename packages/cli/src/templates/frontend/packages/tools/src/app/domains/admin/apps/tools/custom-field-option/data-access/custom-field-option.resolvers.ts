/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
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
import { type ToolsCustomFieldOption } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { forkJoin, map, of } from 'rxjs';
import { getCustomFieldOptionStandaloneColumns } from '../custom-field-option.columns';
import { CUSTOM_FIELD_OPTION_DETAIL_CONFIG } from './custom-field-option.detail-config';
import { CUSTOM_FIELD_OPTION_LIST_CONFIG } from './custom-field-option.list-config';
export const customFieldOptionListResolver: ResolveFn<{
  pagination: DataTableData<ToolsCustomFieldOption> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_OPTION_LIST_CONFIG;
  const columns = getCustomFieldOptionStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'tools.customFieldOption.list',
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
    : queryPaginate<ToolsCustomFieldOption>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const customFieldOptionNewResolver: ResolveFn<ToolsCustomFieldOption | null | boolean> = (
  route,
) => {
  const id = route.paramMap.get('id');
  const langId = route.paramMap.get('langId');
  if (id && langId) {
    const { queryObject, objectKey } = CUSTOM_FIELD_OPTION_DETAIL_CONFIG;
    return queryFindById(queryObject, objectKey, id, {
      headers: { 'Content-Language': environment.lang.base },
    }).pipe(map((item) => (item ?? null) as ToolsCustomFieldOption | null));
  }
  return true;
};

export const customFieldOptionDetailResolver: ResolveFn<ToolsCustomFieldOption | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey } = CUSTOM_FIELD_OPTION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    headers: langId ? { 'Content-Language': langId } : undefined,
  }).pipe(map((item) => (item ?? null) as ToolsCustomFieldOption | null));
};
