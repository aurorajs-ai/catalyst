/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type GapFinderAiTaskConfig } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { AI_TASK_CONFIG_DETAIL_CONFIG } from './ai-task-config.detail-config';
import { AI_TASK_CONFIG_LIST_CONFIG } from './ai-task-config.list-config';
export const aiTaskConfigListResolver: ResolveFn<DataTableData<GapFinderAiTaskConfig>> = () => {
  const { queryPagination, paginationKey } = AI_TASK_CONFIG_LIST_CONFIG;
  return queryPaginate<GapFinderAiTaskConfig>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const aiTaskConfigNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const aiTaskConfigDetailResolver: ResolveFn<GapFinderAiTaskConfig | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = AI_TASK_CONFIG_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderAiTaskConfig | null),
  );
};
