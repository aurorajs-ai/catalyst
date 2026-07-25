/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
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
import { type GapFinderDecision, type GapFinderDecisionReview } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { DECISION_LIST_CONFIG } from '../../decision';
import { getDecisionReviewStandaloneColumns } from '../decision-review.columns';
import { DECISION_REVIEW_DETAIL_CONFIG } from './decision-review.detail-config';
import { DECISION_REVIEW_LIST_CONFIG } from './decision-review.list-config';
export const decisionReviewListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderDecisionReview>;
  decisionOptions: GapFinderDecision[];
}> = () => {
  const { queryPagination, paginationKey } = DECISION_REVIEW_LIST_CONFIG;
  const relations = getRelationsNode(getDecisionReviewStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderDecisionReview>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const decisionOptions$ = queryGet(DECISION_LIST_CONFIG.queryGet, DECISION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderDecision[]));
  return forkJoin({ pagination: pagination$, decisionOptions: decisionOptions$ });
};

export const decisionReviewNewResolver: ResolveFn<{
  decisionOptions: GapFinderDecision[];
}> = () => {
  const decisionOptions$ = queryGet(DECISION_LIST_CONFIG.queryGet, DECISION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderDecision[]));
  return forkJoin({ decisionOptions: decisionOptions$ });
};

export const decisionReviewDetailResolver: ResolveFn<
  {
    item: GapFinderDecisionReview | null;
    decisionOptions: GapFinderDecision[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = DECISION_REVIEW_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderDecisionReview | null),
  );
  const decisionOptions$ = queryGet(DECISION_LIST_CONFIG.queryGet, DECISION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderDecision[]));
  return forkJoin({ item: item$, decisionOptions: decisionOptions$ });
};
