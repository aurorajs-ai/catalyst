/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { createMutation, fields, findByIdQuery, updateByIdMutation } from './issue-type.graphql';

export const ISSUE_TYPE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
