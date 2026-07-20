/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-entity.aurora.yaml
 */
import {
  createMutation,
  fields,
  findByIdQuery,
  updateByIdMutation,
} from './custom-field-entity.graphql';

export const CUSTOM_FIELD_ENTITY_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
