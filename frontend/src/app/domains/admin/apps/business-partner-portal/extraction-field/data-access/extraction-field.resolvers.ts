/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BusinessPartnerPortalExtractionField } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { EXTRACTION_FIELD_DETAIL_CONFIG } from './extraction-field.detail-config';
import { EXTRACTION_FIELD_LIST_CONFIG } from './extraction-field.list-config';
export const extractionFieldListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalExtractionField>
> = () => {
  const { queryPagination, paginationKey } = EXTRACTION_FIELD_LIST_CONFIG;
  return queryPaginate<BusinessPartnerPortalExtractionField>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const extractionFieldNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const extractionFieldDetailResolver: ResolveFn<
  BusinessPartnerPortalExtractionField | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = EXTRACTION_FIELD_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalExtractionField | null),
  );
};
