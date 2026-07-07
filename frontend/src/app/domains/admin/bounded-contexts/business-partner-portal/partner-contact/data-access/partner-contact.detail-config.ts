/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  createMutation,
  fields,
  findByIdQuery,
  updateByIdMutation,
} from './partner-contact.graphql';

export const PARTNER_CONTACT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
