/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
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
  type BusinessPartnerPortalPartnerAddress,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../../common/administrative-area-level-1';
import { ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG } from '../../../common/administrative-area-level-2';
import { ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG } from '../../../common/administrative-area-level-3';
import { COUNTRY_LIST_CONFIG } from '../../../common/country';
import { getPartnerAddressStandaloneColumns } from '../partner-address.columns';
import { PARTNER_ADDRESS_DETAIL_CONFIG } from './partner-address.detail-config';
import { PARTNER_ADDRESS_LIST_CONFIG } from './partner-address.list-config';
export const partnerAddressListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPartnerAddress>;
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
  administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
  administrativeAreaLevel3Options: CommonAdministrativeAreaLevel3[];
}> = () => {
  const { queryPagination, paginationKey } = PARTNER_ADDRESS_LIST_CONFIG;
  const relations = getRelationsNode(getPartnerAddressStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalPartnerAddress>(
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
  const administrativeAreaLevel3Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel3[]));
  return forkJoin({
    pagination: pagination$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
    administrativeAreaLevel3Options: administrativeAreaLevel3Options$,
  });
};

export const partnerAddressNewResolver: ResolveFn<{
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
  administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
  administrativeAreaLevel3Options: CommonAdministrativeAreaLevel3[];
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
  const administrativeAreaLevel3Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel3[]));
  return forkJoin({
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
    administrativeAreaLevel3Options: administrativeAreaLevel3Options$,
  });
};

export const partnerAddressDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalPartnerAddress | null;
    countryOptions: CommonCountry[];
    administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
    administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
    administrativeAreaLevel3Options: CommonAdministrativeAreaLevel3[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PARTNER_ADDRESS_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPartnerAddress | null),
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
  const administrativeAreaLevel3Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel3[]));
  return forkJoin({
    item: item$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
    administrativeAreaLevel3Options: administrativeAreaLevel3Options$,
  });
};
