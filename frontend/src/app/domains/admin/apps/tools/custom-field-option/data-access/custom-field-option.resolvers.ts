/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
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
import { type ToolsCustomFieldOption } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getCustomFieldOptionStandaloneColumns } from '../custom-field-option.columns';
import { CUSTOM_FIELD_OPTION_DETAIL_CONFIG } from './custom-field-option.detail-config';
import { CUSTOM_FIELD_OPTION_LIST_CONFIG } from './custom-field-option.list-config';
export const customFieldOptionListResolver: ResolveFn<
  DataTableData<ToolsCustomFieldOption>
> = () => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_OPTION_LIST_CONFIG;
  const relations = getRelationsNode(getCustomFieldOptionStandaloneColumns());
  return queryPaginate<ToolsCustomFieldOption>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const customFieldOptionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const customFieldOptionDetailResolver: ResolveFn<ToolsCustomFieldOption | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = CUSTOM_FIELD_OPTION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsCustomFieldOption | null),
  );
};
