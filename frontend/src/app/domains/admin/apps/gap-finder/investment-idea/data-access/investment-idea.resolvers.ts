/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type GapFinderInvestmentIdea } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { INVESTMENT_IDEA_DETAIL_CONFIG } from './investment-idea.detail-config';
import { INVESTMENT_IDEA_LIST_CONFIG } from './investment-idea.list-config';
export const investmentIdeaListResolver: ResolveFn<DataTableData<GapFinderInvestmentIdea>> = () => {
  const { queryPagination, paginationKey } = INVESTMENT_IDEA_LIST_CONFIG;
  return queryPaginate<GapFinderInvestmentIdea>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const investmentIdeaNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const investmentIdeaDetailResolver: ResolveFn<GapFinderInvestmentIdea | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = INVESTMENT_IDEA_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderInvestmentIdea | null),
  );
};
