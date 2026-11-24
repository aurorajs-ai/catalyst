/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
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
import { map } from 'rxjs';
import { CUSTOM_FIELD_GROUP_DETAIL_CONFIG } from './custom-field-group.detail-config';
import { CUSTOM_FIELD_GROUP_LIST_CONFIG } from './custom-field-group.list-config';
export const customFieldGroupListResolver: ResolveFn<DataTableData<ToolsCustomFieldGroup>> = () => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_GROUP_LIST_CONFIG;
  return queryPaginate<ToolsCustomFieldGroup>(queryPagination, paginationKey, {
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
    const { queryObject, objectKey } = CUSTOM_FIELD_GROUP_DETAIL_CONFIG;
    return queryFindById(queryObject, objectKey, id, {
      headers: { 'Content-Language': environment.lang.base },
    }).pipe(map((item) => (item ?? null) as ToolsCustomFieldGroup | null));
  }
  return true;
};

export const customFieldGroupDetailResolver: ResolveFn<ToolsCustomFieldGroup | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey } = CUSTOM_FIELD_GROUP_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    headers: langId ? { 'Content-Language': langId } : undefined,
  }).pipe(map((item) => (item ?? null) as ToolsCustomFieldGroup | null));
};
