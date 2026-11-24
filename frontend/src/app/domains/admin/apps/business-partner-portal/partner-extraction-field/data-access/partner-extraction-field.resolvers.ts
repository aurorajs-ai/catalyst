/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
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
  type BusinessPartnerPortalPartnerExtractionField,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { EXTRACTION_FIELD_LIST_CONFIG } from '../../extraction-field';
import { getPartnerExtractionFieldStandaloneColumns } from '../partner-extraction-field.columns';
import { PARTNER_EXTRACTION_FIELD_DETAIL_CONFIG } from './partner-extraction-field.detail-config';
import { PARTNER_EXTRACTION_FIELD_LIST_CONFIG } from './partner-extraction-field.list-config';
export const partnerExtractionFieldListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPartnerExtractionField>;
  extractionFieldOptions: BusinessPartnerPortalExtractionField[];
}> = () => {
  const { queryPagination, paginationKey } = PARTNER_EXTRACTION_FIELD_LIST_CONFIG;
  const relations = getRelationsNode(getPartnerExtractionFieldStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalPartnerExtractionField>(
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
