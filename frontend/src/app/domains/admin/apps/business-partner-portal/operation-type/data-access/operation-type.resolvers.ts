/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BusinessPartnerPortalOperationType } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { OPERATION_TYPE_DETAIL_CONFIG } from './operation-type.detail-config';
import { OPERATION_TYPE_LIST_CONFIG } from './operation-type.list-config';
export const operationTypeListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalOperationType>
> = () => {
  const { queryPagination, paginationKey } = OPERATION_TYPE_LIST_CONFIG;
  return queryPaginate<BusinessPartnerPortalOperationType>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const operationTypeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const operationTypeDetailResolver: ResolveFn<BusinessPartnerPortalOperationType | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = OPERATION_TYPE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalOperationType | null),
  );
};
