/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type IamBoundedContext } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { BOUNDED_CONTEXT_DETAIL_CONFIG } from './bounded-context.detail-config';
import { BOUNDED_CONTEXT_LIST_CONFIG } from './bounded-context.list-config';
export const boundedContextListResolver: ResolveFn<DataTableData<IamBoundedContext>> = () => {
  const { queryPagination, paginationKey } = BOUNDED_CONTEXT_LIST_CONFIG;
  return queryPaginate<IamBoundedContext>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const boundedContextNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const boundedContextDetailResolver: ResolveFn<IamBoundedContext | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BOUNDED_CONTEXT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as IamBoundedContext | null),
  );
};
