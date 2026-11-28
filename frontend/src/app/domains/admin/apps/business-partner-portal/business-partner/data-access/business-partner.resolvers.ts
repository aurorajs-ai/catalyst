/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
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
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalLegalEntity,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { POSITION_LIST_CONFIG } from '../../../fiscal/position';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity';
import { getBusinessPartnerStandaloneColumns } from '../business-partner.columns';
import { BUSINESS_PARTNER_DETAIL_CONFIG } from './business-partner.detail-config';
import { BUSINESS_PARTNER_LIST_CONFIG } from './business-partner.list-config';
export const businessPartnerListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalBusinessPartner> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = BUSINESS_PARTNER_LIST_CONFIG;
  const columns = getBusinessPartnerStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.businessPartner.list',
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
    : queryPaginate<BusinessPartnerPortalBusinessPartner>(queryPagination, paginationKey, {
        query,
        constraint: where
          ? { where, relations: { legalEntities: true } }
          : { relations: { legalEntities: true } },
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const businessPartnerNewResolver: ResolveFn<{
  purchasesFiscalPositionOptions: FiscalPosition[];
  legalEntityOptions: BusinessPartnerPortalLegalEntity[];
}> = () => {
  const purchasesFiscalPositionOptions$ = queryGet(
    POSITION_LIST_CONFIG.queryGet,
    POSITION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FiscalPosition[]));
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  return forkJoin({
    purchasesFiscalPositionOptions: purchasesFiscalPositionOptions$,
    legalEntityOptions: legalEntityOptions$,
  });
};

export const businessPartnerDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalBusinessPartner | null;
    purchasesFiscalPositionOptions: FiscalPosition[];
    legalEntityOptions: BusinessPartnerPortalLegalEntity[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BUSINESS_PARTNER_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    /* #region AI customizations — the form's name field is tenant.name (D4) */
    constraint: { relations: { legalEntities: true, tenant: true } },
    /* #endregion AI customizations */
  }).pipe(map((item) => (item ?? null) as BusinessPartnerPortalBusinessPartner | null));
  const purchasesFiscalPositionOptions$ = queryGet(
    POSITION_LIST_CONFIG.queryGet,
    POSITION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FiscalPosition[]));
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  return forkJoin({
    item: item$,
    purchasesFiscalPositionOptions: purchasesFiscalPositionOptions$,
    legalEntityOptions: legalEntityOptions$,
  });
};
