/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './extraction-template-field.graphql';

export const EXTRACTION_TEMPLATE_FIELD_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
