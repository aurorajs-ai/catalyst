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
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BusinessPartnerPortalBusinessPartner } from '@src/src/app/aurora.types';
import { getBusinessPartnerStandaloneColumns } from '../business-partner.columns';
import { BUSINESS_PARTNER_DETAIL_CONFIG } from './business-partner.detail-config';
import { BUSINESS_PARTNER_LIST_CONFIG } from './business-partner.list-config';
export const businessPartnerListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalBusinessPartner>
> = () => {
  const { queryPagination, paginationKey, fields } = BUSINESS_PARTNER_LIST_CONFIG;
  const relations = getRelationsNode(getBusinessPartnerStandaloneColumns());
  return queryPaginate<BusinessPartnerPortalBusinessPartner>(
    queryPagination,
    paginationKey,
    fields,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
};

export const businessPartnerNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const businessPartnerDetailResolver: ResolveFn<
  BusinessPartnerPortalBusinessPartner | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = BUSINESS_PARTNER_DETAIL_CONFIG;
  const relations = getRelationsNode(getBusinessPartnerStandaloneColumns());
  return queryFindById<BusinessPartnerPortalBusinessPartner>(queryObject, objectKey, id, fields, {
    constraint: { relations },
  });
};
