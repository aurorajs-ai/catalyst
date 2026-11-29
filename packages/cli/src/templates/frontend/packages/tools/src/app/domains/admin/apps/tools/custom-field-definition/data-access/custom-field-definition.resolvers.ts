/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  queryFindById,
  queryGet,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import {
  type ToolsCustomFieldDefinition,
  type ToolsCustomFieldGroup,
} from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { forkJoin, map, of } from 'rxjs';
import { CUSTOM_FIELD_GROUP_LIST_CONFIG } from '../../custom-field-group';
import { getCustomFieldDefinitionStandaloneColumns } from '../custom-field-definition.columns';
import { CUSTOM_FIELD_DEFINITION_DETAIL_CONFIG } from './custom-field-definition.detail-config';
import { CUSTOM_FIELD_DEFINITION_LIST_CONFIG } from './custom-field-definition.list-config';
export const customFieldDefinitionListResolver: ResolveFn<{
  pagination: DataTableData<ToolsCustomFieldDefinition> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_DEFINITION_LIST_CONFIG;
  const columns = getCustomFieldDefinitionStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'tools.customFieldDefinition.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const relations = getRelationsNode(columns);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
    relations,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<ToolsCustomFieldDefinition>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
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
