/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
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
import { type GapFinderCompany, type GapFinderStudy } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getStudyStandaloneColumns } from '../study.columns';
import { STUDY_DETAIL_CONFIG } from './study.detail-config';
import { STUDY_LIST_CONFIG } from './study.list-config';
export const studyListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderStudy>;
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey, fields } = STUDY_LIST_CONFIG;
  const relations = getRelationsNode(getStudyStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderStudy>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ pagination: pagination$, companyOptions: companyOptions$ });
};

export const studyNewResolver: ResolveFn<{
  companyOptions: GapFinderCompany[];
}> = () => {
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ companyOptions: companyOptions$ });
};

export const studyDetailResolver: ResolveFn<
  {
    item: GapFinderStudy | null;
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = STUDY_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderStudy>(queryObject, objectKey, id, fields);
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, companyOptions: companyOptions$ });
};
