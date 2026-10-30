/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal/tax-group.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './tax-group.graphql';

export const TAX_GROUP_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
