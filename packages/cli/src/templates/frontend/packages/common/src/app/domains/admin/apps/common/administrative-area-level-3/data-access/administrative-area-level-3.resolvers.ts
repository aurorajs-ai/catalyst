/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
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
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../administrative-area-level-1';
import { ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG } from '../../administrative-area-level-2';
import { COUNTRY_LIST_CONFIG } from '../../country';
import { getAdministrativeAreaLevel3StandaloneColumns } from '../administrative-area-level-3.columns';
import { ADMINISTRATIVE_AREA_LEVEL_3_DETAIL_CONFIG } from './administrative-area-level-3.detail-config';
import { ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG } from './administrative-area-level-3.list-config';
export const administrativeAreaLevel3ListResolver: ResolveFn<{
  pagination: DataTableData<CommonAdministrativeAreaLevel3>;
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
  administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
}> = () => {
  const { queryPagination, paginationKey } = ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG;
  const relations = getRelationsNode(getAdministrativeAreaLevel3StandaloneColumns());
  const pagination$ = queryPaginate<CommonAdministrativeAreaLevel3>(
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
  const administrativeAreaLevel2Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel2[]));
  return forkJoin({
    pagination: pagination$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
  });
};

export const administrativeAreaLevel3NewResolver: ResolveFn<{
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
  administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
}> = () => {
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  const administrativeAreaLevel1Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel1[]));
  const administrativeAreaLevel2Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel2[]));
  return forkJoin({
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
  });
};

export const administrativeAreaLevel3DetailResolver: ResolveFn<
  {
    item: CommonAdministrativeAreaLevel3 | null;
    countryOptions: CommonCountry[];
    administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
    administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ADMINISTRATIVE_AREA_LEVEL_3_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as CommonAdministrativeAreaLevel3 | null),
  );
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  const administrativeAreaLevel1Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel1[]));
  const administrativeAreaLevel2Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel2[]));
  return forkJoin({
    item: item$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
  });
};
