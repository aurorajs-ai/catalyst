/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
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
  type BusinessPartnerPortalLegalEntity,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { COUNTRY_LIST_CONFIG } from '../../../common/country';
import { getLegalEntityStandaloneColumns } from '../legal-entity.columns';
import { LEGAL_ENTITY_DETAIL_CONFIG } from './legal-entity.detail-config';
import { LEGAL_ENTITY_LIST_CONFIG } from './legal-entity.list-config';
export const legalEntityListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalLegalEntity>;
  countryOptions: CommonCountry[];
}> = () => {
  const { queryPagination, paginationKey } = LEGAL_ENTITY_LIST_CONFIG;
  const relations = getRelationsNode(getLegalEntityStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalLegalEntity>(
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

export const legalEntityNewResolver: ResolveFn<{
  countryOptions: CommonCountry[];
}> = () => {
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  return forkJoin({ countryOptions: countryOptions$ });
};

export const legalEntityDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalLegalEntity | null;
    countryOptions: CommonCountry[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = LEGAL_ENTITY_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalLegalEntity | null),
  );
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  return forkJoin({ item: item$, countryOptions: countryOptions$ });
};
