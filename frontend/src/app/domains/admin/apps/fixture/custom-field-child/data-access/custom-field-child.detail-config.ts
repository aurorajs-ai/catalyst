/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './custom-field-child.graphql';

export const CUSTOM_FIELD_CHILD_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
