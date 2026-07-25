/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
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
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderPosition,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { DECISION_LIST_CONFIG } from '../../decision';
import { getPositionStandaloneColumns } from '../position.columns';
import { POSITION_DETAIL_CONFIG } from './position.detail-config';
import { POSITION_LIST_CONFIG } from './position.list-config';
export const positionListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderPosition>;
  companyOptions: GapFinderCompany[];
  decisionOptions: GapFinderDecision[];
}> = () => {
  const { queryPagination, paginationKey } = POSITION_LIST_CONFIG;
  const relations = getRelationsNode(getPositionStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderPosition>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  const decisionOptions$ = queryGet(DECISION_LIST_CONFIG.queryGet, DECISION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderDecision[]));
  return forkJoin({
    pagination: pagination$,
    companyOptions: companyOptions$,
    decisionOptions: decisionOptions$,
  });
};

export const positionNewResolver: ResolveFn<{
  companyOptions: GapFinderCompany[];
  decisionOptions: GapFinderDecision[];
}> = () => {
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  const decisionOptions$ = queryGet(DECISION_LIST_CONFIG.queryGet, DECISION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderDecision[]));
  return forkJoin({ companyOptions: companyOptions$, decisionOptions: decisionOptions$ });
};

export const positionDetailResolver: ResolveFn<
  {
    item: GapFinderPosition | null;
    companyOptions: GapFinderCompany[];
    decisionOptions: GapFinderDecision[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = POSITION_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderPosition | null),
  );
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  const decisionOptions$ = queryGet(DECISION_LIST_CONFIG.queryGet, DECISION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderDecision[]));
  return forkJoin({
    item: item$,
    companyOptions: companyOptions$,
    decisionOptions: decisionOptions$,
  });
};
