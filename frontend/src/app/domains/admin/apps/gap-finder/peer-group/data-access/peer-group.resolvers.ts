/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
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
import { type GapFinderCompany, type GapFinderPeerGroup } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getPeerGroupStandaloneColumns } from '../peer-group.columns';
import { PEER_GROUP_DETAIL_CONFIG } from './peer-group.detail-config';
import { PEER_GROUP_LIST_CONFIG } from './peer-group.list-config';
export const peerGroupListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderPeerGroup>;
  companyOptions: GapFinderCompany[];
  peerCompanyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey, fields } = PEER_GROUP_LIST_CONFIG;
  const relations = getRelationsNode(getPeerGroupStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderPeerGroup>(queryPagination, paginationKey, fields, {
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
  const peerCompanyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    pagination: pagination$,
    companyOptions: companyOptions$,
    peerCompanyOptions: peerCompanyOptions$,
  });
};

export const peerGroupNewResolver: ResolveFn<{
  companyOptions: GapFinderCompany[];
  peerCompanyOptions: GapFinderCompany[];
}> = () => {
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const peerCompanyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ companyOptions: companyOptions$, peerCompanyOptions: peerCompanyOptions$ });
};

export const peerGroupDetailResolver: ResolveFn<
  {
    item: GapFinderPeerGroup | null;
    companyOptions: GapFinderCompany[];
    peerCompanyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = PEER_GROUP_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderPeerGroup>(queryObject, objectKey, id, fields);
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const peerCompanyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    item: item$,
    companyOptions: companyOptions$,
    peerCompanyOptions: peerCompanyOptions$,
  });
};
