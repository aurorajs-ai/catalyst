/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type GapFinderAiPrice } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { AI_PRICE_DETAIL_CONFIG } from './ai-price.detail-config';
import { AI_PRICE_LIST_CONFIG } from './ai-price.list-config';
export const aiPriceListResolver: ResolveFn<DataTableData<GapFinderAiPrice>> = () => {
  const { queryPagination, paginationKey } = AI_PRICE_LIST_CONFIG;
  return queryPaginate<GapFinderAiPrice>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const aiPriceNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const aiPriceDetailResolver: ResolveFn<GapFinderAiPrice | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = AI_PRICE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderAiPrice | null),
  );
};
