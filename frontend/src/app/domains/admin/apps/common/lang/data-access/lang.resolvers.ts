/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type CommonLang } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { LANG_DETAIL_CONFIG } from './lang.detail-config';
import { LANG_LIST_CONFIG } from './lang.list-config';
export const langListResolver: ResolveFn<DataTableData<CommonLang>> = () => {
  const { queryPagination, paginationKey } = LANG_LIST_CONFIG;
  return queryPaginate<CommonLang>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const langNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const langDetailResolver: ResolveFn<CommonLang | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = LANG_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as CommonLang | null),
  );
};
