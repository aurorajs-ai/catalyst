/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-method.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './payment-method.graphql';

export const PAYMENT_METHOD_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
