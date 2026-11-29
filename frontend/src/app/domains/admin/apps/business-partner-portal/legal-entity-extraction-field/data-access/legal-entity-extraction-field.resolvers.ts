/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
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
  type BusinessPartnerPortalLegalEntityExtractionField,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { EXTRACTION_FIELD_LIST_CONFIG } from '../../extraction-field';
import { getLegalEntityExtractionFieldStandaloneColumns } from '../legal-entity-extraction-field.columns';
import { LEGAL_ENTITY_EXTRACTION_FIELD_DETAIL_CONFIG } from './legal-entity-extraction-field.detail-config';
import { LEGAL_ENTITY_EXTRACTION_FIELD_LIST_CONFIG } from './legal-entity-extraction-field.list-config';
export const legalEntityExtractionFieldListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalLegalEntityExtractionField> | undefined;
  workingState: ResolvedWorkingState;
  extractionFieldOptions: BusinessPartnerPortalExtractionField[];
}> = (route) => {
  const { queryPagination, paginationKey } = LEGAL_ENTITY_EXTRACTION_FIELD_LIST_CONFIG;
  const columns = getLegalEntityExtractionFieldStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.legalEntityExtractionField.list',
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
    : queryPaginate<BusinessPartnerPortalLegalEntityExtractionField>(
        queryPagination,
        paginationKey,
        {
          query,
          constraint: where ? { where } : undefined,
        },
      );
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

export const legalEntityExtractionFieldNewResolver: ResolveFn<{
  extractionFieldOptions: BusinessPartnerPortalExtractionField[];
}> = () => {
  const extractionFieldOptions$ = queryGet(
    EXTRACTION_FIELD_LIST_CONFIG.queryGet,
    EXTRACTION_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalExtractionField[]));
  return forkJoin({ extractionFieldOptions: extractionFieldOptions$ });
};

export const legalEntityExtractionFieldDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalLegalEntityExtractionField | null;
    extractionFieldOptions: BusinessPartnerPortalExtractionField[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = LEGAL_ENTITY_EXTRACTION_FIELD_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalLegalEntityExtractionField | null),
  );
  const extractionFieldOptions$ = queryGet(
    EXTRACTION_FIELD_LIST_CONFIG.queryGet,
    EXTRACTION_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalExtractionField[]));
  return forkJoin({ item: item$, extractionFieldOptions: extractionFieldOptions$ });
};
