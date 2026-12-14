/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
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
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type AutomationRulesEngineDecision } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getRulesEngineDecisionStandaloneColumns } from '../rules-engine-decision.columns';
import { restrictItemIdFilterToExactMatch } from './rules-engine-decision.derive';
import { RULES_ENGINE_DECISION_DETAIL_CONFIG } from './rules-engine-decision.detail-config';
import { RULES_ENGINE_DECISION_LIST_CONFIG } from './rules-engine-decision.list-config';
export const rulesEngineDecisionListResolver: ResolveFn<{
  pagination: DataTableData<AutomationRulesEngineDecision> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = RULES_ENGINE_DECISION_LIST_CONFIG;
  const columns = getRulesEngineDecisionStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'automation.rulesEngineDecision.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter, columns);
  const where = restrictItemIdFilterToExactMatch(
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere),
  );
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
    : queryPaginate<AutomationRulesEngineDecision>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const rulesEngineDecisionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineDecisionDetailResolver: ResolveFn<AutomationRulesEngineDecision | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_DECISION_DETAIL_CONFIG;
  // The server eager-loads only the relations named in `constraint`.
  return queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { entity: true, account: true } },
  }).pipe(map((item) => (item ?? null) as AutomationRulesEngineDecision | null));
};
