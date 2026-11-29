/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  CUSTOM_FIELD_COLUMN_PREFIX,
  DEFAULT_PAGE_SIZE,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type FixtureCustomFieldParent } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { forkJoin, map, of } from 'rxjs';
import { getCustomFieldParentStandaloneColumns } from '../custom-field-parent.columns';
import { CUSTOM_FIELD_PARENT_DETAIL_CONFIG } from './custom-field-parent.detail-config';
import { CUSTOM_FIELD_PARENT_LIST_CONFIG } from './custom-field-parent.list-config';
export const customFieldParentListResolver: ResolveFn<{
  pagination: DataTableData<FixtureCustomFieldParent> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_PARENT_LIST_CONFIG;
  const columns = getCustomFieldParentStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'fixture.customFieldParent.list',
    metadata: buildWorkingStateMetadata(columns, {
      defaultPageSize: DEFAULT_PAGE_SIZE,
      deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX],
      deferSearch: true,
    }),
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
    : queryPaginate<FixtureCustomFieldParent>(queryPagination, paginationKey, {
        query,
        constraint: where
          ? { where, relations: { customFieldValues: true } }
          : { relations: { customFieldValues: true } },
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const customFieldParentNewResolver: ResolveFn<FixtureCustomFieldParent | null | boolean> = (
  route,
) => {
  const id = route.paramMap.get('id');
  const langId = route.paramMap.get('langId');
  if (id && langId) {
    const { queryObject, objectKey } = CUSTOM_FIELD_PARENT_DETAIL_CONFIG;
    return queryFindById(queryObject, objectKey, id, {
      headers: { 'Content-Language': environment.lang.base },
      constraint: { relations: { customFieldValues: true } },
    }).pipe(map((item) => (item ?? null) as FixtureCustomFieldParent | null));
  }
  return true;
};

export const customFieldParentDetailResolver: ResolveFn<FixtureCustomFieldParent | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey } = CUSTOM_FIELD_PARENT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    headers: langId ? { 'Content-Language': langId } : undefined,
    constraint: { relations: { customFieldValues: true } },
  }).pipe(map((item) => (item ?? null) as FixtureCustomFieldParent | null));
};
