/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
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
  type BusinessPartnerPortalTax,
  type BusinessPartnerPortalTaxGroup,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { COUNTRY_LIST_CONFIG } from '../../../common/country';
import { TAX_GROUP_LIST_CONFIG } from '../../tax-group';
import { getTaxStandaloneColumns } from '../tax.columns';
import { TAX_DETAIL_CONFIG } from './tax.detail-config';
import { TAX_LIST_CONFIG } from './tax.list-config';
export const taxListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalTax>;
  taxGroupOptions: BusinessPartnerPortalTaxGroup[];
  countryOptions: CommonCountry[];
}> = () => {
  const { queryPagination, paginationKey } = TAX_LIST_CONFIG;
  const relations = getRelationsNode(getTaxStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalTax>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const taxGroupOptions$ = queryGet(TAX_GROUP_LIST_CONFIG.queryGet, TAX_GROUP_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BusinessPartnerPortalTaxGroup[]));
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  return forkJoin({
    pagination: pagination$,
    taxGroupOptions: taxGroupOptions$,
    countryOptions: countryOptions$,
  });
};

export const taxNewResolver: ResolveFn<{
  taxGroupOptions: BusinessPartnerPortalTaxGroup[];
  countryOptions: CommonCountry[];
}> = () => {
  const taxGroupOptions$ = queryGet(TAX_GROUP_LIST_CONFIG.queryGet, TAX_GROUP_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BusinessPartnerPortalTaxGroup[]));
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  return forkJoin({ taxGroupOptions: taxGroupOptions$, countryOptions: countryOptions$ });
};

export const taxDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalTax | null;
    taxGroupOptions: BusinessPartnerPortalTaxGroup[];
    countryOptions: CommonCountry[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = TAX_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalTax | null),
  );
  const taxGroupOptions$ = queryGet(TAX_GROUP_LIST_CONFIG.queryGet, TAX_GROUP_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BusinessPartnerPortalTaxGroup[]));
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  return forkJoin({
    item: item$,
    taxGroupOptions: taxGroupOptions$,
    countryOptions: countryOptions$,
  });
};
