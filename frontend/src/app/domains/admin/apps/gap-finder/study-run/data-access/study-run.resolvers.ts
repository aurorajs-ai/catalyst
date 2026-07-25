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
import { forkJoin, map } from 'rxjs';
import { STUDY_LIST_CONFIG } from '../../study';
import { getStudyRunStandaloneColumns } from '../study-run.columns';
import { STUDY_RUN_DETAIL_CONFIG } from './study-run.detail-config';
import { STUDY_RUN_LIST_CONFIG } from './study-run.list-config';
export const studyRunListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderStudyRun>;
  studyOptions: GapFinderStudy[];
}> = () => {
  const { queryPagination, paginationKey } = STUDY_RUN_LIST_CONFIG;
  const relations = getRelationsNode(getStudyRunStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderStudyRun>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const studyOptions$ = queryGet(STUDY_LIST_CONFIG.queryGet, STUDY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderStudy[]));
  return forkJoin({ pagination: pagination$, studyOptions: studyOptions$ });
};

export const studyRunNewResolver: ResolveFn<{
  studyOptions: GapFinderStudy[];
}> = () => {
  const studyOptions$ = queryGet(STUDY_LIST_CONFIG.queryGet, STUDY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderStudy[]));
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
  const { queryObject, objectKey } = STUDY_RUN_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderStudyRun | null),
  );
  const studyOptions$ = queryGet(STUDY_LIST_CONFIG.queryGet, STUDY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderStudy[]));
  return forkJoin({ item: item$, studyOptions: studyOptions$ });
};
