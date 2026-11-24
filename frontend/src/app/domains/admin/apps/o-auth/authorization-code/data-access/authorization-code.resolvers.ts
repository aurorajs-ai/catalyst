/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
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
import { type OAuthAuthorizationCode } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getAuthorizationCodeStandaloneColumns } from '../authorization-code.columns';
import { AUTHORIZATION_CODE_DETAIL_CONFIG } from './authorization-code.detail-config';
import { AUTHORIZATION_CODE_LIST_CONFIG } from './authorization-code.list-config';
export const authorizationCodeListResolver: ResolveFn<
  DataTableData<OAuthAuthorizationCode>
> = () => {
  const { queryPagination, paginationKey } = AUTHORIZATION_CODE_LIST_CONFIG;
  const relations = getRelationsNode(getAuthorizationCodeStandaloneColumns());
  return queryPaginate<OAuthAuthorizationCode>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const authorizationCodeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const authorizationCodeDetailResolver: ResolveFn<OAuthAuthorizationCode | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = AUTHORIZATION_CODE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as OAuthAuthorizationCode | null),
  );
};
