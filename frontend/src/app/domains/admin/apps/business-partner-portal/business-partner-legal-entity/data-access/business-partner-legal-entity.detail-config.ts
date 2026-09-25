/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner-legal-entity.aurora.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './business-partner-legal-entity.graphql';

export const BUSINESS_PARTNER_LEGAL_ENTITY_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
