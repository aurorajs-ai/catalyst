/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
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
  type BusinessPartnerPortalExtractionTemplateField,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { EXTRACTION_FIELD_LIST_CONFIG } from '../../extraction-field';
import { getExtractionTemplateFieldStandaloneColumns } from '../extraction-template-field.columns';
import { EXTRACTION_TEMPLATE_FIELD_DETAIL_CONFIG } from './extraction-template-field.detail-config';
import { EXTRACTION_TEMPLATE_FIELD_LIST_CONFIG } from './extraction-template-field.list-config';
export const extractionTemplateFieldListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalExtractionTemplateField>;
  extractionFieldOptions: BusinessPartnerPortalExtractionField[];
}> = () => {
  const { queryPagination, paginationKey } = EXTRACTION_TEMPLATE_FIELD_LIST_CONFIG;
  const relations = getRelationsNode(getExtractionTemplateFieldStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalExtractionTemplateField>(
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

export const extractionTemplateFieldNewResolver: ResolveFn<{
  extractionFieldOptions: BusinessPartnerPortalExtractionField[];
}> = () => {
  const extractionFieldOptions$ = queryGet(
    EXTRACTION_FIELD_LIST_CONFIG.queryGet,
    EXTRACTION_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalExtractionField[]));
  return forkJoin({ extractionFieldOptions: extractionFieldOptions$ });
};

export const extractionTemplateFieldDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalExtractionTemplateField | null;
    extractionFieldOptions: BusinessPartnerPortalExtractionField[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = EXTRACTION_TEMPLATE_FIELD_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalExtractionTemplateField | null),
  );
  const extractionFieldOptions$ = queryGet(
    EXTRACTION_FIELD_LIST_CONFIG.queryGet,
    EXTRACTION_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalExtractionField[]));
  return forkJoin({ item: item$, extractionFieldOptions: extractionFieldOptions$ });
};
