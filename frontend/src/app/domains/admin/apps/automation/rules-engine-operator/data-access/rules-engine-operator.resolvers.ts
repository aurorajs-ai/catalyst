/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type AutomationRulesEngineOperator } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getRulesEngineOperatorStandaloneColumns } from '../rules-engine-operator.columns';
import { RULES_ENGINE_OPERATOR_DETAIL_CONFIG } from './rules-engine-operator.detail-config';
import { RULES_ENGINE_OPERATOR_LIST_CONFIG } from './rules-engine-operator.list-config';
export const rulesEngineOperatorListResolver: ResolveFn<{
  pagination: DataTableData<AutomationRulesEngineOperator> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = RULES_ENGINE_OPERATOR_LIST_CONFIG;
  const columns = getRulesEngineOperatorStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'automation.rulesEngineOperator.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<AutomationRulesEngineOperator>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const rulesEngineOperatorNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineOperatorDetailResolver: ResolveFn<AutomationRulesEngineOperator | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_OPERATOR_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineOperator | null),
  );
};
