/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type FixtureStatefulItem } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getStatefulItemStandaloneColumns } from '../stateful-item.columns';
import { STATEFUL_ITEM_DETAIL_CONFIG } from './stateful-item.detail-config';
import { STATEFUL_ITEM_LIST_CONFIG } from './stateful-item.list-config';
export const statefulItemListResolver: ResolveFn<DataTableData<FixtureStatefulItem>> = () => {
  const { queryPagination, paginationKey } = STATEFUL_ITEM_LIST_CONFIG;
  const relations = getRelationsNode(getStatefulItemStandaloneColumns());
  return queryPaginate<FixtureStatefulItem>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const statefulItemNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const statefulItemDetailResolver: ResolveFn<FixtureStatefulItem | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = STATEFUL_ITEM_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as FixtureStatefulItem | null),
  );
};
