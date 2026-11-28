/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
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
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type FiscalTaxGroup } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getTaxGroupStandaloneColumns } from '../tax-group.columns';
import { TAX_GROUP_DETAIL_CONFIG } from './tax-group.detail-config';
import { TAX_GROUP_LIST_CONFIG } from './tax-group.list-config';
export const taxGroupListResolver: ResolveFn<{
  pagination: DataTableData<FiscalTaxGroup> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = TAX_GROUP_LIST_CONFIG;
  const columns = getTaxGroupStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'fiscal.taxGroup.list',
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
    : queryPaginate<FiscalTaxGroup>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const taxGroupNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const taxGroupDetailResolver: ResolveFn<FiscalTaxGroup | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = TAX_GROUP_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as FiscalTaxGroup | null),
  );
};
