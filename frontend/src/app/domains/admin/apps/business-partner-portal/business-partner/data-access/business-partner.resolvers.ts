/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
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
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalLegalEntity,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity';
import { getBusinessPartnerStandaloneColumns } from '../business-partner.columns';
import { BUSINESS_PARTNER_DETAIL_CONFIG } from './business-partner.detail-config';
import { BUSINESS_PARTNER_LIST_CONFIG } from './business-partner.list-config';
export const businessPartnerListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalBusinessPartner>;
  legalEntityOptions: BusinessPartnerPortalLegalEntity[];
}> = () => {
  const { queryPagination, paginationKey } = BUSINESS_PARTNER_LIST_CONFIG;
  const relations = getRelationsNode(getBusinessPartnerStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalBusinessPartner>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
      constraint: { relations: { legalEntities: true } },
    },
  );
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  return forkJoin({ pagination: pagination$, legalEntityOptions: legalEntityOptions$ });
};

export const businessPartnerNewResolver: ResolveFn<{
  legalEntityOptions: BusinessPartnerPortalLegalEntity[];
}> = () => {
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  return forkJoin({ legalEntityOptions: legalEntityOptions$ });
};

export const businessPartnerDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalBusinessPartner | null;
    legalEntityOptions: BusinessPartnerPortalLegalEntity[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BUSINESS_PARTNER_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { legalEntities: true } },
  }).pipe(map((item) => (item ?? null) as BusinessPartnerPortalBusinessPartner | null));
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  return forkJoin({ item: item$, legalEntityOptions: legalEntityOptions$ });
};
