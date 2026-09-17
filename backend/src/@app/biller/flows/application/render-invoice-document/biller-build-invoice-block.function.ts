import { BillerInvoice } from '@api/graphql';

import { billerFormatAmount } from './biller-format-amount.function';
import { billerFormatDate } from './biller-format-date.function';

export interface BillerInvoiceBlockData {
  number: string;
  issuedAt: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  total: string;
}

/**
 * The "Información de la factura" block of PRD 4b.2. Every value is read from the stored invoice —
 * `number` in particular is assigned by the backend sequence and is never reformatted here
 * (implements BR-BILLER-017) — and the highlighted total is the invoice's own `grossTotal`, never a
 * value recomputed at render time.
 */
export function billerBuildInvoiceBlock(invoice: BillerInvoice): BillerInvoiceBlockData {
  return {
    number: invoice.number,
    issuedAt: billerFormatDate(invoice.issuedAt),
    periodStart: billerFormatDate(invoice.periodStart),
    periodEnd: billerFormatDate(invoice.periodEnd),
    dueDate: billerFormatDate(invoice.dueDate),
    total: billerFormatAmount(invoice.grossTotal),
  };
}
