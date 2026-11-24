/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type FiscalPosition } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { POSITION_DETAIL_CONFIG } from './position.detail-config';
import { POSITION_LIST_CONFIG } from './position.list-config';
export const positionListResolver: ResolveFn<DataTableData<FiscalPosition>> = () => {
  const { queryPagination, paginationKey } = POSITION_LIST_CONFIG;
  return queryPaginate<FiscalPosition>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const positionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const positionDetailResolver: ResolveFn<FiscalPosition | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = POSITION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as FiscalPosition | null),
  );
};
