/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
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
  type GapFinderStudy,
} from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { STUDY_LIST_CONFIG } from '../../study';
import { getDecisionStandaloneColumns } from '../decision.columns';
import { DECISION_DETAIL_CONFIG } from './decision.detail-config';
import { DECISION_LIST_CONFIG } from './decision.list-config';
export const decisionListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderDecision>;
  studyOptions: GapFinderStudy[];
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey, fields } = DECISION_LIST_CONFIG;
  const relations = getRelationsNode(getDecisionStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderDecision>(queryPagination, paginationKey, fields, {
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
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    pagination: pagination$,
    studyOptions: studyOptions$,
    companyOptions: companyOptions$,
  });
};

export const decisionNewResolver: ResolveFn<{
  studyOptions: GapFinderStudy[];
  companyOptions: GapFinderCompany[];
}> = () => {
  const studyOptions$ = queryGet<GapFinderStudy>(
    STUDY_LIST_CONFIG.queryGet,
    STUDY_LIST_CONFIG.getKey,
    STUDY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ studyOptions: studyOptions$, companyOptions: companyOptions$ });
};

export const decisionDetailResolver: ResolveFn<
  {
    item: GapFinderDecision | null;
    studyOptions: GapFinderStudy[];
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = DECISION_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderDecision>(queryObject, objectKey, id, fields);
  const studyOptions$ = queryGet<GapFinderStudy>(
    STUDY_LIST_CONFIG.queryGet,
    STUDY_LIST_CONFIG.getKey,
    STUDY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, studyOptions: studyOptions$, companyOptions: companyOptions$ });
};
