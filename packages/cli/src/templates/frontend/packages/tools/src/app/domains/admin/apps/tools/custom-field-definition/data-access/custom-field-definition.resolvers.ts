/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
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
import {
  type ToolsCustomFieldDefinition,
  type ToolsCustomFieldGroup,
} from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { forkJoin, map } from 'rxjs';
import { CUSTOM_FIELD_GROUP_LIST_CONFIG } from '../../custom-field-group';
import { getCustomFieldDefinitionStandaloneColumns } from '../custom-field-definition.columns';
import { CUSTOM_FIELD_DEFINITION_DETAIL_CONFIG } from './custom-field-definition.detail-config';
import { CUSTOM_FIELD_DEFINITION_LIST_CONFIG } from './custom-field-definition.list-config';
export const customFieldDefinitionListResolver: ResolveFn<{
  pagination: DataTableData<ToolsCustomFieldDefinition>;
  groupOptions: ToolsCustomFieldGroup[];
}> = () => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_DEFINITION_LIST_CONFIG;
  const relations = getRelationsNode(getCustomFieldDefinitionStandaloneColumns());
  const pagination$ = queryPaginate<ToolsCustomFieldDefinition>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const groupOptions$ = queryGet(
    CUSTOM_FIELD_GROUP_LIST_CONFIG.queryGet,
    CUSTOM_FIELD_GROUP_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ToolsCustomFieldGroup[]));
  return forkJoin({ pagination: pagination$, groupOptions: groupOptions$ });
};

export const customFieldDefinitionNewResolver: ResolveFn<{
  item?: ToolsCustomFieldDefinition | null;
  groupOptions: ToolsCustomFieldGroup[];
}> = (route) => {
  const id = route.paramMap.get('id');
  const langId = route.paramMap.get('langId');
  const groupOptions$ = queryGet(
    CUSTOM_FIELD_GROUP_LIST_CONFIG.queryGet,
    CUSTOM_FIELD_GROUP_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ToolsCustomFieldGroup[]));
  if (id && langId) {
    const { queryObject, objectKey } = CUSTOM_FIELD_DEFINITION_DETAIL_CONFIG;
    const item$ = queryFindById(queryObject, objectKey, id, {
      headers: { 'Content-Language': environment.lang.base },
    }).pipe(map((item) => (item ?? null) as ToolsCustomFieldDefinition | null));
    return forkJoin({ item: item$, groupOptions: groupOptions$ });
  }
  return forkJoin({ groupOptions: groupOptions$ });
};

export const customFieldDefinitionDetailResolver: ResolveFn<
  {
    item: ToolsCustomFieldDefinition | null;
    groupOptions: ToolsCustomFieldGroup[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey } = CUSTOM_FIELD_DEFINITION_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    headers: langId ? { 'Content-Language': langId } : undefined,
  }).pipe(map((item) => (item ?? null) as ToolsCustomFieldDefinition | null));
  const groupOptions$ = queryGet(
    CUSTOM_FIELD_GROUP_LIST_CONFIG.queryGet,
    CUSTOM_FIELD_GROUP_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ToolsCustomFieldGroup[]));
  return forkJoin({ item: item$, groupOptions: groupOptions$ });
};
