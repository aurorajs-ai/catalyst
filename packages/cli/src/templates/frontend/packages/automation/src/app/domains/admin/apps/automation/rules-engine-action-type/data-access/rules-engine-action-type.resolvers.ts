/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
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
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type AutomationRulesEngineActionType } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getRulesEngineActionTypeStandaloneColumns } from '../rules-engine-action-type.columns';
import { RULES_ENGINE_ACTION_TYPE_DETAIL_CONFIG } from './rules-engine-action-type.detail-config';
import { RULES_ENGINE_ACTION_TYPE_LIST_CONFIG } from './rules-engine-action-type.list-config';
export const rulesEngineActionTypeListResolver: ResolveFn<{
  pagination: DataTableData<AutomationRulesEngineActionType> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = RULES_ENGINE_ACTION_TYPE_LIST_CONFIG;
  const columns = getRulesEngineActionTypeStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'automation.rulesEngineActionType.list',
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
    : queryPaginate<AutomationRulesEngineActionType>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const rulesEngineActionTypeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineActionTypeDetailResolver: ResolveFn<
  AutomationRulesEngineActionType | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_ACTION_TYPE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineActionType | null),
  );
};
