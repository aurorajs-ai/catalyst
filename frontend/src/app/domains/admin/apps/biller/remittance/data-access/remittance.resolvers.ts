/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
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
import { type BillerRemittance } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getRemittanceStandaloneColumns } from '../remittance.columns';
import { REMITTANCE_DETAIL_CONFIG } from './remittance.detail-config';
import { REMITTANCE_LIST_CONFIG } from './remittance.list-config';
export const remittanceListResolver: ResolveFn<DataTableData<BillerRemittance>> = () => {
  const { queryPagination, paginationKey } = REMITTANCE_LIST_CONFIG;
  const relations = getRelationsNode(getRemittanceStandaloneColumns());
  return queryPaginate<BillerRemittance>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const remittanceNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const remittanceDetailResolver: ResolveFn<BillerRemittance | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = REMITTANCE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerRemittance | null),
  );
};
