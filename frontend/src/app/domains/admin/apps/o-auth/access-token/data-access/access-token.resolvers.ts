/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type OAuthAccessToken } from '@src/src/app/aurora.types';
import { getAccessTokenStandaloneColumns } from '../access-token.columns';
import { ACCESS_TOKEN_LIST_CONFIG } from './access-token.list-config';
export const accessTokenListResolver: ResolveFn<DataTableData<OAuthAccessToken>> = () => {
  const { queryPagination, paginationKey } = ACCESS_TOKEN_LIST_CONFIG;
  const relations = getRelationsNode(getAccessTokenStandaloneColumns());
  return queryPaginate<OAuthAccessToken>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const accessTokenNewResolver: ResolveFn<boolean> = () => {
  return true;
};
