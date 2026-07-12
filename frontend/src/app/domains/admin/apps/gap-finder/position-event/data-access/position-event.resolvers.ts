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
import { forkJoin } from 'rxjs';
import { POSITION_LIST_CONFIG } from '../../position';
import { getPositionEventStandaloneColumns } from '../position-event.columns';
import { POSITION_EVENT_DETAIL_CONFIG } from './position-event.detail-config';
import { POSITION_EVENT_LIST_CONFIG } from './position-event.list-config';
export const positionEventListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderPositionEvent>;
  positionOptions: GapFinderPosition[];
}> = () => {
  const { queryPagination, paginationKey, fields } = POSITION_EVENT_LIST_CONFIG;
  const relations = getRelationsNode(getPositionEventStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderPositionEvent>(
    queryPagination,
    paginationKey,
    fields,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
  const positionOptions$ = queryGet<GapFinderPosition>(
    POSITION_LIST_CONFIG.queryGet,
    POSITION_LIST_CONFIG.getKey,
    POSITION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ pagination: pagination$, positionOptions: positionOptions$ });
};

export const positionEventNewResolver: ResolveFn<{
  positionOptions: GapFinderPosition[];
}> = () => {
  const positionOptions$ = queryGet<GapFinderPosition>(
    POSITION_LIST_CONFIG.queryGet,
    POSITION_LIST_CONFIG.getKey,
    POSITION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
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
  const { queryObject, objectKey, fields } = POSITION_EVENT_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderPositionEvent>(queryObject, objectKey, id, fields);
  const positionOptions$ = queryGet<GapFinderPosition>(
    POSITION_LIST_CONFIG.queryGet,
    POSITION_LIST_CONFIG.getKey,
    POSITION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, positionOptions: positionOptions$ });
};
