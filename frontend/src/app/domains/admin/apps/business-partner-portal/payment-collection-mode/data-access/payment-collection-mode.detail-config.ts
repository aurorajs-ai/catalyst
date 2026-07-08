/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  createMutation,
  fields,
  findByIdQuery,
  updateByIdMutation,
} from './payment-collection-mode.graphql';

export const PAYMENT_COLLECTION_MODE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
