/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BusinessPartnerPortalFiscalPosition } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { FISCAL_POSITION_DETAIL_CONFIG } from './fiscal-position.detail-config';
import { FISCAL_POSITION_LIST_CONFIG } from './fiscal-position.list-config';
export const fiscalPositionListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalFiscalPosition>
> = () => {
  const { queryPagination, paginationKey } = FISCAL_POSITION_LIST_CONFIG;
  return queryPaginate<BusinessPartnerPortalFiscalPosition>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const fiscalPositionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const fiscalPositionDetailResolver: ResolveFn<BusinessPartnerPortalFiscalPosition | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = FISCAL_POSITION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalFiscalPosition | null),
  );
};
