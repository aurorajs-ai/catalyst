/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './purchase-invoice-tax-breakdown.graphql';

export const PURCHASE_INVOICE_TAX_BREAKDOWN_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
