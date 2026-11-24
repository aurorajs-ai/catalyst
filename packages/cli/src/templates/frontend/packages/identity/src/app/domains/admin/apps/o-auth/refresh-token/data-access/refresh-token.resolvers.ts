/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import { buildSortOrder, DEFAULT_PAGE_SIZE, queryPaginate, type DataTableData } from '@aurora';
import { type OAuthRefreshToken } from '@src/src/app/aurora.types';
import { REFRESH_TOKEN_LIST_CONFIG } from './refresh-token.list-config';
export const refreshTokenListResolver: ResolveFn<DataTableData<OAuthRefreshToken>> = () => {
  const { queryPagination, paginationKey } = REFRESH_TOKEN_LIST_CONFIG;
  return queryPaginate<OAuthRefreshToken>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const refreshTokenNewResolver: ResolveFn<boolean> = () => {
  return true;
};
