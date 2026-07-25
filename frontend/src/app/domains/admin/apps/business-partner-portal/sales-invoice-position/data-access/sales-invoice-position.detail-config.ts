/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './sales-invoice-position.graphql';

export const SALES_INVOICE_POSITION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
