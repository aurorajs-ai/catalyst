/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type GapFinderSourceRegistry } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { SOURCE_REGISTRY_DETAIL_CONFIG } from './source-registry.detail-config';
import { SOURCE_REGISTRY_LIST_CONFIG } from './source-registry.list-config';
export const sourceRegistryListResolver: ResolveFn<DataTableData<GapFinderSourceRegistry>> = () => {
  const { queryPagination, paginationKey } = SOURCE_REGISTRY_LIST_CONFIG;
  return queryPaginate<GapFinderSourceRegistry>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const sourceRegistryNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const sourceRegistryDetailResolver: ResolveFn<GapFinderSourceRegistry | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SOURCE_REGISTRY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderSourceRegistry | null),
  );
};
