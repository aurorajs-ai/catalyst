/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/extraction-field.aurora.yaml
 */
import { findByIdQuery, updateByIdMutation } from './extraction-field.graphql';

export const EXTRACTION_FIELD_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
