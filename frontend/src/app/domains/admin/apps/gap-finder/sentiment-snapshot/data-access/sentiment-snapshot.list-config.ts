/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import {
  deleteByIdMutation,
  fields,
  getQuery,
  paginationQuery,
} from './sentiment-snapshot.graphql';

export const SENTIMENT_SNAPSHOT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
