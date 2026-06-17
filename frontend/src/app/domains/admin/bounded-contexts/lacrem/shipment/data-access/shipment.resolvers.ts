/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type LacremShipment } from '@src/src/app/aurora.types';
import { SHIPMENT_DETAIL_CONFIG } from './shipment.detail-config';
import { SHIPMENT_LIST_CONFIG } from './shipment.list-config';
export const shipmentListResolver: ResolveFn<DataTableData<LacremShipment>> = () => {
  const { queryPagination, paginationKey, fields } = SHIPMENT_LIST_CONFIG;
  return queryPaginate<LacremShipment>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const shipmentNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const shipmentDetailResolver: ResolveFn<LacremShipment | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = SHIPMENT_DETAIL_CONFIG;
  return queryFindById<LacremShipment>(queryObject, objectKey, id, fields);
};
