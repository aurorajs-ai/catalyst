/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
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
import { type GapFinderPosition, type GapFinderPositionEvent } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { POSITION_LIST_CONFIG } from '../../position';
import { getPositionEventStandaloneColumns } from '../position-event.columns';
import { POSITION_EVENT_DETAIL_CONFIG } from './position-event.detail-config';
import { POSITION_EVENT_LIST_CONFIG } from './position-event.list-config';
export const positionEventListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderPositionEvent>;
  positionOptions: GapFinderPosition[];
}> = () => {
  const { queryPagination, paginationKey } = POSITION_EVENT_LIST_CONFIG;
  const relations = getRelationsNode(getPositionEventStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderPositionEvent>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const positionOptions$ = queryGet(POSITION_LIST_CONFIG.queryGet, POSITION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderPosition[]));
  return forkJoin({ pagination: pagination$, positionOptions: positionOptions$ });
};

export const positionEventNewResolver: ResolveFn<{
  positionOptions: GapFinderPosition[];
}> = () => {
  const positionOptions$ = queryGet(POSITION_LIST_CONFIG.queryGet, POSITION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderPosition[]));
  return forkJoin({ positionOptions: positionOptions$ });
};

export const positionEventDetailResolver: ResolveFn<
  {
    item: GapFinderPositionEvent | null;
    positionOptions: GapFinderPosition[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = POSITION_EVENT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderPositionEvent | null),
  );
  const positionOptions$ = queryGet(POSITION_LIST_CONFIG.queryGet, POSITION_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderPosition[]));
  return forkJoin({ item: item$, positionOptions: positionOptions$ });
};
