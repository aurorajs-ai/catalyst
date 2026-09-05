/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import {
  BillerCreateInvoiceInput,
  BillerUpdateInvoiceByIdInput,
  BillerUpdateInvoicesInput,
} from '@api/graphql';

/**
 * Internal service payload types for BillerInvoice — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type BillerCreateInvoicePayload = BillerCreateInvoiceInput & {
  number?: string;
  idempotencyKey?: string;
  netTotal?: number;
  taxTotal?: number;
  grossTotal?: number;
  toRefund?: boolean;
};

export type BillerUpdateInvoiceByIdPayload = BillerUpdateInvoiceByIdInput & {
  number?: string;
  idempotencyKey?: string;
  netTotal?: number;
  taxTotal?: number;
  grossTotal?: number;
  toRefund?: boolean;
};

export type BillerUpdateInvoicesPayload = BillerUpdateInvoicesInput & {
  number?: string;
  idempotencyKey?: string;
  netTotal?: number;
  taxTotal?: number;
  grossTotal?: number;
  toRefund?: boolean;
};
