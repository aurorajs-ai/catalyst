/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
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
import { type AutomationRulesEngineEntity } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getRulesEngineEntityStandaloneColumns } from '../rules-engine-entity.columns';
import { RULES_ENGINE_ENTITY_DETAIL_CONFIG } from './rules-engine-entity.detail-config';
import { RULES_ENGINE_ENTITY_LIST_CONFIG } from './rules-engine-entity.list-config';
export const rulesEngineEntityListResolver: ResolveFn<{
  pagination: DataTableData<AutomationRulesEngineEntity> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = RULES_ENGINE_ENTITY_LIST_CONFIG;
  const columns = getRulesEngineEntityStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'automation.rulesEngineEntity.list',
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
    : queryPaginate<AutomationRulesEngineEntity>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const rulesEngineEntityNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineEntityDetailResolver: ResolveFn<AutomationRulesEngineEntity | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_ENTITY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineEntity | null),
  );
};
