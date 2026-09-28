/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BusinessPartnerPortalTaxGroup } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { TAX_GROUP_DETAIL_CONFIG } from './tax-group.detail-config';
import { TAX_GROUP_LIST_CONFIG } from './tax-group.list-config';
export const taxGroupListResolver: ResolveFn<DataTableData<BusinessPartnerPortalTaxGroup>> = () => {
  const { queryPagination, paginationKey } = TAX_GROUP_LIST_CONFIG;
  return queryPaginate<BusinessPartnerPortalTaxGroup>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const taxGroupNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const taxGroupDetailResolver: ResolveFn<BusinessPartnerPortalTaxGroup | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = TAX_GROUP_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalTaxGroup | null),
  );
};
