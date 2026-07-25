/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type GapFinderIngestionQuarantine } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { INGESTION_QUARANTINE_DETAIL_CONFIG } from './ingestion-quarantine.detail-config';
import { INGESTION_QUARANTINE_LIST_CONFIG } from './ingestion-quarantine.list-config';
export const ingestionQuarantineListResolver: ResolveFn<
  DataTableData<GapFinderIngestionQuarantine>
> = () => {
  const { queryPagination, paginationKey } = INGESTION_QUARANTINE_LIST_CONFIG;
  return queryPaginate<GapFinderIngestionQuarantine>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const ingestionQuarantineNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const ingestionQuarantineDetailResolver: ResolveFn<GapFinderIngestionQuarantine | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = INGESTION_QUARANTINE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderIngestionQuarantine | null),
  );
};
