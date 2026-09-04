/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BillerTariff } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { TARIFF_DETAIL_CONFIG } from './tariff.detail-config';
import { TARIFF_LIST_CONFIG } from './tariff.list-config';
export const tariffListResolver: ResolveFn<DataTableData<BillerTariff>> = () => {
  const { queryPagination, paginationKey } = TARIFF_LIST_CONFIG;
  return queryPaginate<BillerTariff>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const tariffNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const tariffDetailResolver: ResolveFn<BillerTariff | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = TARIFF_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerTariff | null),
  );
};
