/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsCustomFieldEntity } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { CUSTOM_FIELD_ENTITY_DETAIL_CONFIG } from './custom-field-entity.detail-config';
import { CUSTOM_FIELD_ENTITY_LIST_CONFIG } from './custom-field-entity.list-config';
export const customFieldEntityListResolver: ResolveFn<
  DataTableData<ToolsCustomFieldEntity>
> = () => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_ENTITY_LIST_CONFIG;
  return queryPaginate<ToolsCustomFieldEntity>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const customFieldEntityNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const customFieldEntityDetailResolver: ResolveFn<ToolsCustomFieldEntity | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = CUSTOM_FIELD_ENTITY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsCustomFieldEntity | null),
  );
};
