/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './legal-entity-extraction-field.graphql';

export const LEGAL_ENTITY_EXTRACTION_FIELD_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
