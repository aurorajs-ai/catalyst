/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { getQuery, paginationQuery } from './rules-engine-operator.graphql';

export const RULES_ENGINE_OPERATOR_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
