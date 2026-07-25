/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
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
import { type GapFinderCompany, type GapFinderSpecialSituation } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getSpecialSituationStandaloneColumns } from '../special-situation.columns';
import { SPECIAL_SITUATION_DETAIL_CONFIG } from './special-situation.detail-config';
import { SPECIAL_SITUATION_LIST_CONFIG } from './special-situation.list-config';
export const specialSituationListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderSpecialSituation>;
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey } = SPECIAL_SITUATION_LIST_CONFIG;
  const relations = getRelationsNode(getSpecialSituationStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderSpecialSituation>(queryPagination, paginationKey, {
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
  return forkJoin({ pagination: pagination$, companyOptions: companyOptions$ });
};

export const specialSituationNewResolver: ResolveFn<{
  companyOptions: GapFinderCompany[];
}> = () => {
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  return forkJoin({ companyOptions: companyOptions$ });
};

export const specialSituationDetailResolver: ResolveFn<
  {
    item: GapFinderSpecialSituation | null;
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SPECIAL_SITUATION_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderSpecialSituation | null),
  );
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  return forkJoin({ item: item$, companyOptions: companyOptions$ });
};
