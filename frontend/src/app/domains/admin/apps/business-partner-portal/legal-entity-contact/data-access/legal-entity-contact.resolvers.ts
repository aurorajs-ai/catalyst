/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity-contact.aurora.yaml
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
import { type BusinessPartnerPortalLegalEntityContact } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getLegalEntityContactStandaloneColumns } from '../legal-entity-contact.columns';
import { LEGAL_ENTITY_CONTACT_DETAIL_CONFIG } from './legal-entity-contact.detail-config';
import { LEGAL_ENTITY_CONTACT_LIST_CONFIG } from './legal-entity-contact.list-config';
export const legalEntityContactListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalLegalEntityContact>
> = () => {
  const { queryPagination, paginationKey } = LEGAL_ENTITY_CONTACT_LIST_CONFIG;
  const relations = getRelationsNode(getLegalEntityContactStandaloneColumns());
  return queryPaginate<BusinessPartnerPortalLegalEntityContact>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const legalEntityContactNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const legalEntityContactDetailResolver: ResolveFn<
  BusinessPartnerPortalLegalEntityContact | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = LEGAL_ENTITY_CONTACT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalLegalEntityContact | null),
  );
};
