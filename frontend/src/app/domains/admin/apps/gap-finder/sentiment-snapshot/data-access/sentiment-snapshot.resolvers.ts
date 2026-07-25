/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type GapFinderSentimentSnapshot } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { SENTIMENT_SNAPSHOT_DETAIL_CONFIG } from './sentiment-snapshot.detail-config';
import { SENTIMENT_SNAPSHOT_LIST_CONFIG } from './sentiment-snapshot.list-config';
export const sentimentSnapshotListResolver: ResolveFn<
  DataTableData<GapFinderSentimentSnapshot>
> = () => {
  const { queryPagination, paginationKey } = SENTIMENT_SNAPSHOT_LIST_CONFIG;
  return queryPaginate<GapFinderSentimentSnapshot>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const sentimentSnapshotNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const sentimentSnapshotDetailResolver: ResolveFn<GapFinderSentimentSnapshot | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SENTIMENT_SNAPSHOT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderSentimentSnapshot | null),
  );
};
