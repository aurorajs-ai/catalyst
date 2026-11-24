/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './partner-payment-method.graphql';

export const PARTNER_PAYMENT_METHOD_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
