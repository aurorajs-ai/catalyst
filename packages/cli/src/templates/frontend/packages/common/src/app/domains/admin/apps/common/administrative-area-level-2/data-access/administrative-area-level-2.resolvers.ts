/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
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
import {
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../administrative-area-level-1';
import { COUNTRY_LIST_CONFIG } from '../../country';
import { getAdministrativeAreaLevel2StandaloneColumns } from '../administrative-area-level-2.columns';
import { ADMINISTRATIVE_AREA_LEVEL_2_DETAIL_CONFIG } from './administrative-area-level-2.detail-config';
import { ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG } from './administrative-area-level-2.list-config';
export const administrativeAreaLevel2ListResolver: ResolveFn<{
  pagination: DataTableData<CommonAdministrativeAreaLevel2>;
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
}> = () => {
  const { queryPagination, paginationKey } = ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG;
  const relations = getRelationsNode(getAdministrativeAreaLevel2StandaloneColumns());
  const pagination$ = queryPaginate<CommonAdministrativeAreaLevel2>(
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
  const administrativeAreaLevel1Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel1[]));
  return forkJoin({
    pagination: pagination$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
  });
};

export const administrativeAreaLevel2NewResolver: ResolveFn<{
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
}> = () => {
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  const administrativeAreaLevel1Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel1[]));
  return forkJoin({
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
  });
};

export const administrativeAreaLevel2DetailResolver: ResolveFn<
  {
    item: CommonAdministrativeAreaLevel2 | null;
    countryOptions: CommonCountry[];
    administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ADMINISTRATIVE_AREA_LEVEL_2_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as CommonAdministrativeAreaLevel2 | null),
  );
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  const administrativeAreaLevel1Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel1[]));
  return forkJoin({
    item: item$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
  });
};
