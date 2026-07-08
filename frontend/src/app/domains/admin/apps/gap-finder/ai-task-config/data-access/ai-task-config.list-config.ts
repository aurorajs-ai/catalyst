/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './ai-task-config.graphql';

export const AI_TASK_CONFIG_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
