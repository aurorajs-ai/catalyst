/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './issue-type.graphql';

export const ISSUE_TYPE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
