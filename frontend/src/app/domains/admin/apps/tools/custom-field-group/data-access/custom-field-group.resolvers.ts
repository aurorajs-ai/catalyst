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
import { environment } from 'environments/environment';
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

export const customFieldGroupNewResolver: ResolveFn<ToolsCustomFieldGroup | null | boolean> = (
  route,
) => {
  const id = route.paramMap.get('id');
  const langId = route.paramMap.get('langId');
  if (id && langId) {
    const { queryObject, objectKey, fields } = CUSTOM_FIELD_GROUP_DETAIL_CONFIG;
    return queryFindById<ToolsCustomFieldGroup>(queryObject, objectKey, id, fields, {
      headers: { 'Content-Language': environment.lang.base },
    });
  }
  return true;
};

export const customFieldGroupDetailResolver: ResolveFn<ToolsCustomFieldGroup | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey, fields } = CUSTOM_FIELD_GROUP_DETAIL_CONFIG;
  return queryFindById<ToolsCustomFieldGroup>(queryObject, objectKey, id, fields, {
    headers: langId ? { 'Content-Language': langId } : undefined,
  });
};
