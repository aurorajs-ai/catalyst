/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  CUSTOM_FIELD_COLUMN_PREFIX,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  queryFindById,
  queryGet,
  queryPaginate,
  resolveListWorkingState,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import {
  type BusinessPartnerPortalLegalEntity,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
  type ToolsFileStorage,
  type ToolsMailbox,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../../common/administrative-area-level-1/data-access';
import { ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG } from '../../../common/administrative-area-level-2/data-access';
import { ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG } from '../../../common/administrative-area-level-3/data-access';
import { COUNTRY_LIST_CONFIG } from '../../../common/country/data-access';
import { FILE_STORAGE_LIST_CONFIG } from '../../../tools/file-storage/data-access';
import { MAILBOX_LIST_CONFIG } from '../../../tools/mailbox/data-access';
import { LEGAL_ENTITY_MAILBOX_OPTIONS_WHERE } from '../legal-entity-configuration';
import { getLegalEntityStandaloneColumns } from '../legal-entity.columns';
import { LEGAL_ENTITY_DETAIL_CONFIG } from './legal-entity.detail-config';
import { LEGAL_ENTITY_LIST_CONFIG } from './legal-entity.list-config';
export const legalEntityListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalLegalEntity> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = LEGAL_ENTITY_LIST_CONFIG;
  const columns = getLegalEntityStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.legalEntity.list',
    metadata: buildWorkingStateMetadata(columns, {
      defaultPageSize: DEFAULT_PAGE_SIZE,
      deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX],
      deferSearch: true,
    }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter, columns);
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
    : queryPaginate<BusinessPartnerPortalLegalEntity>(queryPagination, paginationKey, {
        query,
        constraint: where
          ? { where, relations: { customFieldValues: true } }
          : { relations: { customFieldValues: true } },
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const legalEntityNewResolver: ResolveFn<{
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
  administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
  administrativeAreaLevel3Options: CommonAdministrativeAreaLevel3[];
  mailboxOptions: ToolsMailbox[];
  archiveFileStorageOptions: ToolsFileStorage[];
}> = () => {
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  const administrativeAreaLevel1Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel1[]));
  const administrativeAreaLevel2Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel2[]));
  const administrativeAreaLevel3Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel3[]));
  const mailboxOptions$ = queryPaginate<ToolsMailbox>(
    MAILBOX_LIST_CONFIG.queryPagination,
    MAILBOX_LIST_CONFIG.paginationKey,
    {
      query: {
        where: LEGAL_ENTITY_MAILBOX_OPTIONS_WHERE,
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
      },
    },
  ).pipe(map((d) => d.rows));
  const archiveFileStorageOptions$ = queryPaginate<ToolsFileStorage>(
    FILE_STORAGE_LIST_CONFIG.queryPagination,
    FILE_STORAGE_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
    administrativeAreaLevel3Options: administrativeAreaLevel3Options$,
    mailboxOptions: mailboxOptions$,
    archiveFileStorageOptions: archiveFileStorageOptions$,
  });
};

export const legalEntityDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalLegalEntity | null;
    countryOptions: CommonCountry[];
    administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
    administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
    administrativeAreaLevel3Options: CommonAdministrativeAreaLevel3[];
    mailboxOptions: ToolsMailbox[];
    archiveFileStorageOptions: ToolsFileStorage[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = LEGAL_ENTITY_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { customFieldValues: true, mailbox: true, archiveFileStorage: true } },
  }).pipe(map((item) => (item ?? null) as BusinessPartnerPortalLegalEntity | null));
  const countryOptions$ = queryGet(COUNTRY_LIST_CONFIG.queryGet, COUNTRY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as CommonCountry[]));
  const administrativeAreaLevel1Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel1[]));
  const administrativeAreaLevel2Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel2[]));
  const administrativeAreaLevel3Options$ = queryGet(
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.queryGet,
    ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as CommonAdministrativeAreaLevel3[]));
  const mailboxOptions$ = queryPaginate<ToolsMailbox>(
    MAILBOX_LIST_CONFIG.queryPagination,
    MAILBOX_LIST_CONFIG.paginationKey,
    {
      query: {
        where: LEGAL_ENTITY_MAILBOX_OPTIONS_WHERE,
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
      },
    },
  ).pipe(map((d) => d.rows));
  const archiveFileStorageOptions$ = queryPaginate<ToolsFileStorage>(
    FILE_STORAGE_LIST_CONFIG.queryPagination,
    FILE_STORAGE_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({
    item: item$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
    administrativeAreaLevel3Options: administrativeAreaLevel3Options$,
    mailboxOptions: mailboxOptions$,
    archiveFileStorageOptions: archiveFileStorageOptions$,
  });
};
