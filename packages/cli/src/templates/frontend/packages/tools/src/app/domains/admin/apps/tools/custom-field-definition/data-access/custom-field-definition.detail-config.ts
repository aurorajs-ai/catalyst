/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './custom-field-definition.graphql';

export const CUSTOM_FIELD_DEFINITION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
