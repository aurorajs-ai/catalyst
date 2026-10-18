/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity-extraction-field.aurora.yaml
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
