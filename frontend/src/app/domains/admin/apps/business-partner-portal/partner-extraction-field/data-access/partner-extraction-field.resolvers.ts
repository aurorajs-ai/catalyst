/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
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
  type BusinessPartnerPortalExtractionField,
  type BusinessPartnerPortalPartnerExtractionField,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { EXTRACTION_FIELD_LIST_CONFIG } from '../../extraction-field';
import { getPartnerExtractionFieldStandaloneColumns } from '../partner-extraction-field.columns';
import { PARTNER_EXTRACTION_FIELD_DETAIL_CONFIG } from './partner-extraction-field.detail-config';
import { PARTNER_EXTRACTION_FIELD_LIST_CONFIG } from './partner-extraction-field.list-config';
export const partnerExtractionFieldListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPartnerExtractionField> | undefined;
  workingState: ResolvedWorkingState;
  extractionFieldOptions: BusinessPartnerPortalExtractionField[];
}> = (route) => {
  const { queryPagination, paginationKey } = PARTNER_EXTRACTION_FIELD_LIST_CONFIG;
  const columns = getPartnerExtractionFieldStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.partnerExtractionField.list',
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
    : queryPaginate<BusinessPartnerPortalPartnerExtractionField>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  const extractionFieldOptions$ = queryGet(
    EXTRACTION_FIELD_LIST_CONFIG.queryGet,
    EXTRACTION_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalExtractionField[]));
  return forkJoin({
    pagination: pagination$,
    workingState: of(workingState),
    extractionFieldOptions: extractionFieldOptions$,
  });
};

export const partnerExtractionFieldNewResolver: ResolveFn<{
  extractionFieldOptions: BusinessPartnerPortalExtractionField[];
}> = () => {
  const extractionFieldOptions$ = queryGet(
    EXTRACTION_FIELD_LIST_CONFIG.queryGet,
    EXTRACTION_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalExtractionField[]));
  return forkJoin({ extractionFieldOptions: extractionFieldOptions$ });
};

export const partnerExtractionFieldDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalPartnerExtractionField | null;
    extractionFieldOptions: BusinessPartnerPortalExtractionField[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PARTNER_EXTRACTION_FIELD_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPartnerExtractionField | null),
  );
  const extractionFieldOptions$ = queryGet(
    EXTRACTION_FIELD_LIST_CONFIG.queryGet,
    EXTRACTION_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalExtractionField[]));
  return forkJoin({ item: item$, extractionFieldOptions: extractionFieldOptions$ });
};
