/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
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
import { type ToolsCustomFieldGroupEntity } from '@src/src/app/aurora.types';
import { getCustomFieldGroupEntityStandaloneColumns } from '../custom-field-group-entity.columns';
import { CUSTOM_FIELD_GROUP_ENTITY_DETAIL_CONFIG } from './custom-field-group-entity.detail-config';
import { CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG } from './custom-field-group-entity.list-config';
export const customFieldGroupEntityListResolver: ResolveFn<
  DataTableData<ToolsCustomFieldGroupEntity>
> = () => {
  const { queryPagination, paginationKey, fields } = CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG;
  const relations = getRelationsNode(getCustomFieldGroupEntityStandaloneColumns());
  return queryPaginate<ToolsCustomFieldGroupEntity>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const customFieldGroupEntityNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const customFieldGroupEntityDetailResolver: ResolveFn<ToolsCustomFieldGroupEntity | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = CUSTOM_FIELD_GROUP_ENTITY_DETAIL_CONFIG;
  return queryFindById<ToolsCustomFieldGroupEntity>(queryObject, objectKey, id, fields);
};
