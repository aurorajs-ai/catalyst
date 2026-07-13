/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsCustomFieldDefinition } from '@src/src/app/aurora.types';
import { getCustomFieldDefinitionStandaloneColumns } from '../custom-field-definition.columns';
import { CUSTOM_FIELD_DEFINITION_DETAIL_CONFIG } from './custom-field-definition.detail-config';
import { CUSTOM_FIELD_DEFINITION_LIST_CONFIG } from './custom-field-definition.list-config';
export const customFieldDefinitionListResolver: ResolveFn<
  DataTableData<ToolsCustomFieldDefinition>
> = () => {
  const { queryPagination, paginationKey, fields } = CUSTOM_FIELD_DEFINITION_LIST_CONFIG;
  const relations = getRelationsNode(getCustomFieldDefinitionStandaloneColumns());
  return queryPaginate<ToolsCustomFieldDefinition>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const customFieldDefinitionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const customFieldDefinitionDetailResolver: ResolveFn<ToolsCustomFieldDefinition | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = CUSTOM_FIELD_DEFINITION_DETAIL_CONFIG;
  return queryFindById<ToolsCustomFieldDefinition>(queryObject, objectKey, id, fields);
};
