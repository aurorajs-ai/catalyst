/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type OAuthScope } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { SCOPE_DETAIL_CONFIG } from './scope.detail-config';
import { SCOPE_LIST_CONFIG } from './scope.list-config';
export const scopeListResolver: ResolveFn<DataTableData<OAuthScope>> = () => {
  const { queryPagination, paginationKey } = SCOPE_LIST_CONFIG;
  return queryPaginate<OAuthScope>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const scopeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const scopeDetailResolver: ResolveFn<OAuthScope | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SCOPE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as OAuthScope | null),
  );
};
