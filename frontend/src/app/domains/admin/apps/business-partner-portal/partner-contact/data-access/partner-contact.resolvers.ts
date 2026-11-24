/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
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
import { type BusinessPartnerPortalPartnerContact } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getPartnerContactStandaloneColumns } from '../partner-contact.columns';
import { PARTNER_CONTACT_DETAIL_CONFIG } from './partner-contact.detail-config';
import { PARTNER_CONTACT_LIST_CONFIG } from './partner-contact.list-config';
export const partnerContactListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalPartnerContact>
> = () => {
  const { queryPagination, paginationKey } = PARTNER_CONTACT_LIST_CONFIG;
  const relations = getRelationsNode(getPartnerContactStandaloneColumns());
  return queryPaginate<BusinessPartnerPortalPartnerContact>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const partnerContactNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const partnerContactDetailResolver: ResolveFn<BusinessPartnerPortalPartnerContact | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PARTNER_CONTACT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPartnerContact | null),
  );
};
