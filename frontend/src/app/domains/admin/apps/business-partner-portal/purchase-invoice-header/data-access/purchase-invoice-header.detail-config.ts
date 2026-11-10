/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { findByIdQuery, updateByIdMutation } from './purchase-invoice-header.graphql';

export const PURCHASE_INVOICE_HEADER_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
