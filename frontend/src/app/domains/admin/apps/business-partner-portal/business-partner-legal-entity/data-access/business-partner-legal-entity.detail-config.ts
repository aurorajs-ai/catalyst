/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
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
