/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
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
  type BusinessPartnerPortalLegalEntityContact,
  type CommonLang,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { LANG_LIST_CONFIG } from '../../../common/lang';
import { getLegalEntityContactStandaloneColumns } from '../legal-entity-contact.columns';
import { LEGAL_ENTITY_CONTACT_DETAIL_CONFIG } from './legal-entity-contact.detail-config';
import { LEGAL_ENTITY_CONTACT_LIST_CONFIG } from './legal-entity-contact.list-config';
export const legalEntityContactListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalLegalEntityContact>;
  langOptions: CommonLang[];
}> = () => {
  const { queryPagination, paginationKey } = LEGAL_ENTITY_CONTACT_LIST_CONFIG;
  const relations = getRelationsNode(getLegalEntityContactStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalLegalEntityContact>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
  const langOptions$ = queryGet(LANG_LIST_CONFIG.queryGet, LANG_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonLang[]));
  return forkJoin({ pagination: pagination$, langOptions: langOptions$ });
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
