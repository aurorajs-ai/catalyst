/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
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
import { forkJoin, map } from 'rxjs';
import { APPLICATION_LIST_CONFIG } from '../../application';
import { CLIENT_DETAIL_CONFIG } from './client.detail-config';
import { CLIENT_LIST_CONFIG } from './client.list-config';
export const clientListResolver: ResolveFn<{
  pagination: DataTableData<OAuthClient>;
  applicationOptions: OAuthApplication[];
}> = () => {
  const { queryPagination, paginationKey } = CLIENT_LIST_CONFIG;
  const pagination$ = queryPaginate<OAuthClient>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
    constraint: { relations: { applications: true } },
  });
  const applicationOptions$ = queryGet(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as OAuthApplication[]));
  return forkJoin({ pagination: pagination$, applicationOptions: applicationOptions$ });
};

export const clientNewResolver: ResolveFn<{
  applicationOptions: OAuthApplication[];
}> = () => {
  const applicationOptions$ = queryGet(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as OAuthApplication[]));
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
  const { queryObject, objectKey } = CLIENT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { applications: true } },
  }).pipe(map((item) => (item ?? null) as OAuthClient | null));
  const applicationOptions$ = queryGet(
    APPLICATION_LIST_CONFIG.queryGet,
    APPLICATION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as OAuthApplication[]));
  return forkJoin({ item: item$, applicationOptions: applicationOptions$ });
};
