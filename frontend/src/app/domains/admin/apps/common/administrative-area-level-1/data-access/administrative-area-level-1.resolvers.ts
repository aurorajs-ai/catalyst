/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type CommonAdministrativeAreaLevel1, type CommonCountry } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { COUNTRY_LIST_CONFIG } from '../../country';
import { getAdministrativeAreaLevel1StandaloneColumns } from '../administrative-area-level-1.columns';
import { ADMINISTRATIVE_AREA_LEVEL_1_DETAIL_CONFIG } from './administrative-area-level-1.detail-config';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from './administrative-area-level-1.list-config';
export const administrativeAreaLevel1ListResolver: ResolveFn<{
  pagination: DataTableData<CommonAdministrativeAreaLevel1>;
  countryOptions: CommonCountry[];
}> = () => {
  const { queryPagination, paginationKey } = ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG;
  const relations = getRelationsNode(getAdministrativeAreaLevel1StandaloneColumns());
  const pagination$ = queryPaginate<CommonAdministrativeAreaLevel1>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  return forkJoin({ pagination: pagination$, countryOptions: countryOptions$ });
};

export const administrativeAreaLevel1NewResolver: ResolveFn<{
  countryOptions: CommonCountry[];
}> = () => {
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  return forkJoin({ countryOptions: countryOptions$ });
};

export const administrativeAreaLevel1DetailResolver: ResolveFn<
  {
    item: CommonAdministrativeAreaLevel1 | null;
    countryOptions: CommonCountry[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ADMINISTRATIVE_AREA_LEVEL_1_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as CommonAdministrativeAreaLevel1 | null),
  );
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  return forkJoin({ item: item$, countryOptions: countryOptions$ });
};
