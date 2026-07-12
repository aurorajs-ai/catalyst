/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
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
import { type GapFinderStudy, type GapFinderStudyRun } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { STUDY_LIST_CONFIG } from '../../study';
import { getStudyRunStandaloneColumns } from '../study-run.columns';
import { STUDY_RUN_DETAIL_CONFIG } from './study-run.detail-config';
import { STUDY_RUN_LIST_CONFIG } from './study-run.list-config';
export const studyRunListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderStudyRun>;
  studyOptions: GapFinderStudy[];
}> = () => {
  const { queryPagination, paginationKey, fields } = STUDY_RUN_LIST_CONFIG;
  const relations = getRelationsNode(getStudyRunStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderStudyRun>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const studyOptions$ = queryGet<GapFinderStudy>(
    STUDY_LIST_CONFIG.queryGet,
    STUDY_LIST_CONFIG.getKey,
    STUDY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ pagination: pagination$, studyOptions: studyOptions$ });
};

export const studyRunNewResolver: ResolveFn<{
  studyOptions: GapFinderStudy[];
}> = () => {
  const studyOptions$ = queryGet<GapFinderStudy>(
    STUDY_LIST_CONFIG.queryGet,
    STUDY_LIST_CONFIG.getKey,
    STUDY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ studyOptions: studyOptions$ });
};

export const studyRunDetailResolver: ResolveFn<
  {
    item: GapFinderStudyRun | null;
    studyOptions: GapFinderStudy[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = STUDY_RUN_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderStudyRun>(queryObject, objectKey, id, fields);
  const studyOptions$ = queryGet<GapFinderStudy>(
    STUDY_LIST_CONFIG.queryGet,
    STUDY_LIST_CONFIG.getKey,
    STUDY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, studyOptions: studyOptions$ });
};
