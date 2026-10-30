/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-address.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './partner-address.graphql';

export const PARTNER_ADDRESS_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
