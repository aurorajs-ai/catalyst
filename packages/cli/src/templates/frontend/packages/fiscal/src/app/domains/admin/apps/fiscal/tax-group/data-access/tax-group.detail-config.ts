/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './tax-group.graphql';

export const TAX_GROUP_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
