/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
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
  type CommonCountry,
  type FiscalTax,
  type FiscalTaxGroup,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../../common/administrative-area-level-1';
import { COUNTRY_LIST_CONFIG } from '../../../common/country';
import { TAX_GROUP_LIST_CONFIG } from '../../tax-group';
import { getTaxStandaloneColumns } from '../tax.columns';
import { TAX_DETAIL_CONFIG } from './tax.detail-config';
import { TAX_LIST_CONFIG } from './tax.list-config';
export const taxListResolver: ResolveFn<{
  pagination: DataTableData<FiscalTax>;
  taxGroupOptions: FiscalTaxGroup[];
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
}> = () => {
  const { queryPagination, paginationKey } = TAX_LIST_CONFIG;
  const relations = getRelationsNode(getTaxStandaloneColumns());
  const pagination$ = queryPaginate<FiscalTax>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const taxGroupOptions$ = queryGet(TAX_GROUP_LIST_CONFIG.queryGet, TAX_GROUP_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as FiscalTaxGroup[]));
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
    taxGroupOptions: taxGroupOptions$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
  });
};

export const taxNewResolver: ResolveFn<{
  taxGroupOptions: FiscalTaxGroup[];
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
}> = () => {
  const taxGroupOptions$ = queryGet(TAX_GROUP_LIST_CONFIG.queryGet, TAX_GROUP_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as FiscalTaxGroup[]));
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  const administrativeAreaLevel1Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel1[]));
  return forkJoin({
    taxGroupOptions: taxGroupOptions$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
  });
};

export const taxDetailResolver: ResolveFn<
  {
    item: FiscalTax | null;
    taxGroupOptions: FiscalTaxGroup[];
    countryOptions: CommonCountry[];
    administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = TAX_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as FiscalTax | null),
  );
  const taxGroupOptions$ = queryGet(TAX_GROUP_LIST_CONFIG.queryGet, TAX_GROUP_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as FiscalTaxGroup[]));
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
    taxGroupOptions: taxGroupOptions$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
  });
};
