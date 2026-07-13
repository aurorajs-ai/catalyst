/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import {
  createMutation,
  fields,
  findByIdQuery,
  updateByIdMutation,
} from './custom-field-definition.graphql';

export const CUSTOM_FIELD_DEFINITION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
