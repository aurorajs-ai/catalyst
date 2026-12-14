/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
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
import { type FixtureLargeCatalogItem } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getLargeCatalogItemStandaloneColumns } from '../large-catalog-item.columns';
import { LARGE_CATALOG_ITEM_DETAIL_CONFIG } from './large-catalog-item.detail-config';
import { LARGE_CATALOG_ITEM_LIST_CONFIG } from './large-catalog-item.list-config';
export const largeCatalogItemListResolver: ResolveFn<{
  pagination: DataTableData<FixtureLargeCatalogItem> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = LARGE_CATALOG_ITEM_LIST_CONFIG;
  const columns = getLargeCatalogItemStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'fixture.largeCatalogItem.list',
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
    : queryPaginate<FixtureLargeCatalogItem>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const largeCatalogItemNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const largeCatalogItemDetailResolver: ResolveFn<FixtureLargeCatalogItem | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = LARGE_CATALOG_ITEM_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as FixtureLargeCatalogItem | null),
  );
};
