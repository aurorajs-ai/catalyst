/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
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
  type BusinessPartnerPortalExtractionField,
  type BusinessPartnerPortalLegalEntityExtractionField,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { EXTRACTION_FIELD_LIST_CONFIG } from '../../extraction-field';
import { getLegalEntityExtractionFieldStandaloneColumns } from '../legal-entity-extraction-field.columns';
import { LEGAL_ENTITY_EXTRACTION_FIELD_DETAIL_CONFIG } from './legal-entity-extraction-field.detail-config';
import { LEGAL_ENTITY_EXTRACTION_FIELD_LIST_CONFIG } from './legal-entity-extraction-field.list-config';
export const legalEntityExtractionFieldListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalLegalEntityExtractionField>;
  extractionFieldOptions: BusinessPartnerPortalExtractionField[];
}> = () => {
  const { queryPagination, paginationKey } = LEGAL_ENTITY_EXTRACTION_FIELD_LIST_CONFIG;
  const relations = getRelationsNode(getLegalEntityExtractionFieldStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalLegalEntityExtractionField>(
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
  const extractionFieldOptions$ = queryGet(
    EXTRACTION_FIELD_LIST_CONFIG.queryGet,
    EXTRACTION_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalExtractionField[]));
  return forkJoin({ pagination: pagination$, extractionFieldOptions: extractionFieldOptions$ });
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
