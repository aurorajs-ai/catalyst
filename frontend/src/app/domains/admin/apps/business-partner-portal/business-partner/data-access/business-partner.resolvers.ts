/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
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
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalLegalEntity,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { POSITION_LIST_CONFIG } from '../../../fiscal/position';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity';
import { getBusinessPartnerStandaloneColumns } from '../business-partner.columns';
import { BUSINESS_PARTNER_DETAIL_CONFIG } from './business-partner.detail-config';
import { BUSINESS_PARTNER_LIST_CONFIG } from './business-partner.list-config';
export const businessPartnerListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalBusinessPartner>;
  purchasesFiscalPositionOptions: FiscalPosition[];
  legalEntityOptions: BusinessPartnerPortalLegalEntity[];
}> = () => {
  const { queryPagination, paginationKey } = BUSINESS_PARTNER_LIST_CONFIG;
  const relations = getRelationsNode(getBusinessPartnerStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalBusinessPartner>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
      constraint: { relations: { legalEntities: true } },
    },
  );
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
    pagination: pagination$,
    purchasesFiscalPositionOptions: purchasesFiscalPositionOptions$,
    legalEntityOptions: legalEntityOptions$,
  });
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
