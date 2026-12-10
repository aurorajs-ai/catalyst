/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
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
  queryGet,
  queryPaginate,
  resolveListWorkingState,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import {
  type FixtureLargeCatalogItem,
  type FixtureRelationHostView,
  type FixtureSmallCatalogItem,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { LARGE_CATALOG_ITEM_LIST_CONFIG } from '../../large-catalog-item/data-access';
import { SMALL_CATALOG_ITEM_LIST_CONFIG } from '../../small-catalog-item/data-access';
import { getRelationHostViewStandaloneColumns } from '../relation-host-view.columns';
import { RELATION_HOST_VIEW_DETAIL_CONFIG } from './relation-host-view.detail-config';
import { RELATION_HOST_VIEW_LIST_CONFIG } from './relation-host-view.list-config';
export const relationHostViewListResolver: ResolveFn<{
  pagination: DataTableData<FixtureRelationHostView> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = RELATION_HOST_VIEW_LIST_CONFIG;
  const columns = getRelationHostViewStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'fixture.relationHostView.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter, columns);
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
    : queryPaginate<FixtureRelationHostView>(queryPagination, paginationKey, {
        query,
        constraint: where
          ? {
              where,
              relations: {
                multipleSelectItems: true,
                multipleSearchItems: true,
                asyncMultipleItems: true,
              },
            }
          : {
              relations: {
                multipleSelectItems: true,
                multipleSearchItems: true,
                asyncMultipleItems: true,
              },
            },
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const relationHostViewNewResolver: ResolveFn<{
  selectItemOptions: FixtureSmallCatalogItem[];
  searchItemOptions: FixtureLargeCatalogItem[];
  asyncItemOptions: FixtureLargeCatalogItem[];
  gridItemOptions: FixtureLargeCatalogItem[];
  multipleSelectItemOptions: FixtureSmallCatalogItem[];
  multipleSearchItemOptions: FixtureLargeCatalogItem[];
  asyncMultipleItemOptions: FixtureLargeCatalogItem[];
}> = () => {
  const selectItemOptions$ = queryGet(
    SMALL_CATALOG_ITEM_LIST_CONFIG.queryGet,
    SMALL_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureSmallCatalogItem[]));
  const searchItemOptions$ = queryGet(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryGet,
    LARGE_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureLargeCatalogItem[]));
  const asyncItemOptions$ = queryPaginate<FixtureLargeCatalogItem>(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryPagination,
    LARGE_CATALOG_ITEM_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  const gridItemOptions$ = queryGet(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryGet,
    LARGE_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureLargeCatalogItem[]));
  const multipleSelectItemOptions$ = queryGet(
    SMALL_CATALOG_ITEM_LIST_CONFIG.queryGet,
    SMALL_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureSmallCatalogItem[]));
  const multipleSearchItemOptions$ = queryGet(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryGet,
    LARGE_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureLargeCatalogItem[]));
  const asyncMultipleItemOptions$ = queryPaginate<FixtureLargeCatalogItem>(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryPagination,
    LARGE_CATALOG_ITEM_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({
    selectItemOptions: selectItemOptions$,
    searchItemOptions: searchItemOptions$,
    asyncItemOptions: asyncItemOptions$,
    gridItemOptions: gridItemOptions$,
    multipleSelectItemOptions: multipleSelectItemOptions$,
    multipleSearchItemOptions: multipleSearchItemOptions$,
    asyncMultipleItemOptions: asyncMultipleItemOptions$,
  });
};

export const relationHostViewDetailResolver: ResolveFn<
  {
    item: FixtureRelationHostView | null;
    selectItemOptions: FixtureSmallCatalogItem[];
    searchItemOptions: FixtureLargeCatalogItem[];
    asyncItemOptions: FixtureLargeCatalogItem[];
    gridItemOptions: FixtureLargeCatalogItem[];
    multipleSelectItemOptions: FixtureSmallCatalogItem[];
    multipleSearchItemOptions: FixtureLargeCatalogItem[];
    asyncMultipleItemOptions: FixtureLargeCatalogItem[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RELATION_HOST_VIEW_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: {
      relations: { multipleSelectItems: true, multipleSearchItems: true, asyncMultipleItems: true },
    },
  }).pipe(map((item) => (item ?? null) as FixtureRelationHostView | null));
  const selectItemOptions$ = queryGet(
    SMALL_CATALOG_ITEM_LIST_CONFIG.queryGet,
    SMALL_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureSmallCatalogItem[]));
  const searchItemOptions$ = queryGet(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryGet,
    LARGE_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureLargeCatalogItem[]));
  const asyncItemOptions$ = queryPaginate<FixtureLargeCatalogItem>(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryPagination,
    LARGE_CATALOG_ITEM_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  const gridItemOptions$ = queryGet(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryGet,
    LARGE_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureLargeCatalogItem[]));
  const multipleSelectItemOptions$ = queryGet(
    SMALL_CATALOG_ITEM_LIST_CONFIG.queryGet,
    SMALL_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureSmallCatalogItem[]));
  const multipleSearchItemOptions$ = queryGet(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryGet,
    LARGE_CATALOG_ITEM_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FixtureLargeCatalogItem[]));
  const asyncMultipleItemOptions$ = queryPaginate<FixtureLargeCatalogItem>(
    LARGE_CATALOG_ITEM_LIST_CONFIG.queryPagination,
    LARGE_CATALOG_ITEM_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({
    item: item$,
    selectItemOptions: selectItemOptions$,
    searchItemOptions: searchItemOptions$,
    asyncItemOptions: asyncItemOptions$,
    gridItemOptions: gridItemOptions$,
    multipleSelectItemOptions: multipleSelectItemOptions$,
    multipleSearchItemOptions: multipleSearchItemOptions$,
    asyncMultipleItemOptions: asyncMultipleItemOptions$,
  });
};
