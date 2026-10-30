/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal/tax-position.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './tax-position.graphql';

export const TAX_POSITION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
