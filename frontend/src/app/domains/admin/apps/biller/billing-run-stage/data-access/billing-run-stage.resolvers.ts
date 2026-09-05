/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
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
import { type BillerBillingRunStage } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getBillingRunStageStandaloneColumns } from '../billing-run-stage.columns';
import { BILLING_RUN_STAGE_DETAIL_CONFIG } from './billing-run-stage.detail-config';
import { BILLING_RUN_STAGE_LIST_CONFIG } from './billing-run-stage.list-config';
export const billingRunStageListResolver: ResolveFn<DataTableData<BillerBillingRunStage>> = () => {
  const { queryPagination, paginationKey } = BILLING_RUN_STAGE_LIST_CONFIG;
  const relations = getRelationsNode(getBillingRunStageStandaloneColumns());
  return queryPaginate<BillerBillingRunStage>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const billingRunStageNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const billingRunStageDetailResolver: ResolveFn<BillerBillingRunStage | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BILLING_RUN_STAGE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerBillingRunStage | null),
  );
};
