/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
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
import { type BillerDevice, type BillerPromotion } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { DEVICE_LIST_CONFIG } from '../../device';
import { getPromotionStandaloneColumns } from '../promotion.columns';
import { PROMOTION_DETAIL_CONFIG } from './promotion.detail-config';
import { PROMOTION_LIST_CONFIG } from './promotion.list-config';
export const promotionListResolver: ResolveFn<{
  pagination: DataTableData<BillerPromotion>;
  deviceOptions: BillerDevice[];
}> = () => {
  const { queryPagination, paginationKey } = PROMOTION_LIST_CONFIG;
  const relations = getRelationsNode(getPromotionStandaloneColumns());
  const pagination$ = queryPaginate<BillerPromotion>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({ pagination: pagination$, deviceOptions: deviceOptions$ });
};

export const promotionNewResolver: ResolveFn<{
  deviceOptions: BillerDevice[];
}> = () => {
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({ deviceOptions: deviceOptions$ });
};

export const promotionDetailResolver: ResolveFn<
  {
    item: BillerPromotion | null;
    deviceOptions: BillerDevice[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PROMOTION_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerPromotion | null),
  );
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({ item: item$, deviceOptions: deviceOptions$ });
};
