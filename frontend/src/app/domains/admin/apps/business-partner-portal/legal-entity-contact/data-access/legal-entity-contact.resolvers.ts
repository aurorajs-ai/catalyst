/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  queryFindById,
  queryGet,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import {
  type BusinessPartnerPortalLegalEntityContact,
  type CommonLang,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { LANG_LIST_CONFIG } from '../../../common/lang';
import { getLegalEntityContactStandaloneColumns } from '../legal-entity-contact.columns';
import { LEGAL_ENTITY_CONTACT_DETAIL_CONFIG } from './legal-entity-contact.detail-config';
import { LEGAL_ENTITY_CONTACT_LIST_CONFIG } from './legal-entity-contact.list-config';
export const legalEntityContactListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalLegalEntityContact> | undefined;
  workingState: ResolvedWorkingState;
  langOptions: CommonLang[];
}> = (route) => {
  const { queryPagination, paginationKey } = LEGAL_ENTITY_CONTACT_LIST_CONFIG;
  const columns = getLegalEntityContactStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.legalEntityContact.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const relations = getRelationsNode(columns);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
    relations,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<BusinessPartnerPortalLegalEntityContact>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  const langOptions$ = queryGet(LANG_LIST_CONFIG.queryGet, LANG_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonLang[]));
  return forkJoin({
    pagination: pagination$,
    workingState: of(workingState),
    langOptions: langOptions$,
  });
};

export const legalEntityContactNewResolver: ResolveFn<{
  langOptions: CommonLang[];
}> = () => {
  const langOptions$ = queryGet(LANG_LIST_CONFIG.queryGet, LANG_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonLang[]));
  return forkJoin({ langOptions: langOptions$ });
};

export const legalEntityContactDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalLegalEntityContact | null;
    langOptions: CommonLang[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = LEGAL_ENTITY_CONTACT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalLegalEntityContact | null),
  );
  const langOptions$ = queryGet(LANG_LIST_CONFIG.queryGet, LANG_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonLang[]));
  return forkJoin({ item: item$, langOptions: langOptions$ });
};
