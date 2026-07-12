/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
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
import { type GapFinderAiUsage, type GapFinderStudyRun } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { STUDY_RUN_LIST_CONFIG } from '../../study-run';
import { getAiUsageStandaloneColumns } from '../ai-usage.columns';
import { AI_USAGE_DETAIL_CONFIG } from './ai-usage.detail-config';
import { AI_USAGE_LIST_CONFIG } from './ai-usage.list-config';
export const aiUsageListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderAiUsage>;
  studyRunOptions: GapFinderStudyRun[];
}> = () => {
  const { queryPagination, paginationKey, fields } = AI_USAGE_LIST_CONFIG;
  const relations = getRelationsNode(getAiUsageStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderAiUsage>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const studyRunOptions$ = queryGet<GapFinderStudyRun>(
    STUDY_RUN_LIST_CONFIG.queryGet,
    STUDY_RUN_LIST_CONFIG.getKey,
    STUDY_RUN_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ pagination: pagination$, studyRunOptions: studyRunOptions$ });
};

export const aiUsageNewResolver: ResolveFn<{
  studyRunOptions: GapFinderStudyRun[];
}> = () => {
  const studyRunOptions$ = queryGet<GapFinderStudyRun>(
    STUDY_RUN_LIST_CONFIG.queryGet,
    STUDY_RUN_LIST_CONFIG.getKey,
    STUDY_RUN_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ studyRunOptions: studyRunOptions$ });
};

export const aiUsageDetailResolver: ResolveFn<
  {
    item: GapFinderAiUsage | null;
    studyRunOptions: GapFinderStudyRun[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = AI_USAGE_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderAiUsage>(queryObject, objectKey, id, fields);
  const studyRunOptions$ = queryGet<GapFinderStudyRun>(
    STUDY_RUN_LIST_CONFIG.queryGet,
    STUDY_RUN_LIST_CONFIG.getKey,
    STUDY_RUN_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, studyRunOptions: studyRunOptions$ });
};
