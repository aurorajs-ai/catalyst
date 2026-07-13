/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsCustomFieldGroup } from '@src/src/app/aurora.types';
import { CUSTOM_FIELD_GROUP_DETAIL_CONFIG } from './custom-field-group.detail-config';
import { CUSTOM_FIELD_GROUP_LIST_CONFIG } from './custom-field-group.list-config';
export const customFieldGroupListResolver: ResolveFn<DataTableData<ToolsCustomFieldGroup>> = () => {
  const { queryPagination, paginationKey, fields } = CUSTOM_FIELD_GROUP_LIST_CONFIG;
  return queryPaginate<ToolsCustomFieldGroup>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const customFieldGroupNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const customFieldGroupDetailResolver: ResolveFn<ToolsCustomFieldGroup | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = CUSTOM_FIELD_GROUP_DETAIL_CONFIG;
  return queryFindById<ToolsCustomFieldGroup>(queryObject, objectKey, id, fields);
};
