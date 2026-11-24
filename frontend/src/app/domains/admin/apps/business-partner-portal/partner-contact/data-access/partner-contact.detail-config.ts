/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './partner-contact.graphql';

export const PARTNER_CONTACT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
