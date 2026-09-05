/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './invoice.graphql';

export const INVOICE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
