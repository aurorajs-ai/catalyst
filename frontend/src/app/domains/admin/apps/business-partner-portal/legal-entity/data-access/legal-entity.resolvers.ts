/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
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
  type BusinessPartnerPortalLegalEntity,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
  type ToolsFileStorage,
  type ToolsMailbox,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../../common/administrative-area-level-1';
import { ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG } from '../../../common/administrative-area-level-2';
import { ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG } from '../../../common/administrative-area-level-3';
import { COUNTRY_LIST_CONFIG } from '../../../common/country';
import { FILE_STORAGE_LIST_CONFIG } from '../../../tools/file-storage';
import { MAILBOX_LIST_CONFIG } from '../../../tools/mailbox';
import { LEGAL_ENTITY_MAILBOX_OPTIONS_WHERE } from '../legal-entity-configuration';
import { getLegalEntityStandaloneColumns } from '../legal-entity.columns';
import { LEGAL_ENTITY_DETAIL_CONFIG } from './legal-entity.detail-config';
import { LEGAL_ENTITY_LIST_CONFIG } from './legal-entity.list-config';
export const legalEntityListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalLegalEntity>;
  countryOptions: CommonCountry[];
  administrativeAreaLevel1Options: CommonAdministrativeAreaLevel1[];
  administrativeAreaLevel2Options: CommonAdministrativeAreaLevel2[];
  administrativeAreaLevel3Options: CommonAdministrativeAreaLevel3[];
}> = () => {
  const { queryPagination, paginationKey } = LEGAL_ENTITY_LIST_CONFIG;
  const relations = getRelationsNode(getLegalEntityStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalLegalEntity>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
      constraint: { relations: { customFieldValues: true } },
    },
  );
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
  return forkJoin({
    pagination: pagination$,
    countryOptions: countryOptions$,
    administrativeAreaLevel1Options: administrativeAreaLevel1Options$,
    administrativeAreaLevel2Options: administrativeAreaLevel2Options$,
    administrativeAreaLevel3Options: administrativeAreaLevel3Options$,
  });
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
