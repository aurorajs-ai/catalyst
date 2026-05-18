/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type OAuthApplication, type OAuthClient } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { APPLICATION_LIST_CONFIG } from '../../application/data-access/application.list-config';
import { CLIENT_DETAIL_CONFIG } from './client.detail-config';
import { CLIENT_LIST_CONFIG } from './client.list-config';
export const clientListResolver: ResolveFn<{
  pagination: DataTableData<OAuthClient>;
  applicationOptions: OAuthApplication[];
}> = () => {
  const { queryPagination, paginationKey, fields } = CLIENT_LIST_CONFIG;
  const pagination$ = queryPaginate<OAuthClient>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
    constraint: { include: [{ association: 'applications' }] },
  });
  const applicationOptions$ = queryGet<OAuthApplication>(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    APPLICATION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ pagination: pagination$, applicationOptions: applicationOptions$ });
};

export const clientNewResolver: ResolveFn<{
  applicationOptions: OAuthApplication[];
}> = () => {
  const applicationOptions$ = queryGet<OAuthApplication>(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    APPLICATION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ applicationOptions: applicationOptions$ });
};

export const clientDetailResolver: ResolveFn<
  {
    item: OAuthClient | null;
    applicationOptions: OAuthApplication[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = CLIENT_DETAIL_CONFIG;
  const item$ = queryFindById<OAuthClient>(queryObject, objectKey, id, fields, {
    constraint: { include: [{ association: 'applications' }] },
  });
  const applicationOptions$ = queryGet<OAuthApplication>(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    APPLICATION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, applicationOptions: applicationOptions$ });
};
