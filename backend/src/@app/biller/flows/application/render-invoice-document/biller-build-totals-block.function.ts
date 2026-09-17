import { BillerInvoice, BillerInvoiceLine } from '@api/graphql';

import { billerFormatAmount } from './biller-format-amount.function';

export interface BillerTotalsBlockData {
  baseAmount: string;
  taxLabel: string;
  taxAmount: string;
  total: string;
}

/**
 * The totals block of PRD 4b.2. This is an ASSERTION over stored values, never a recalculation
 * (design D8/BR-BILLER-024): the tax and totals were computed and frozen when the invoice was
 * produced, so this function only reads `netTotal`/`taxTotal`/`grossTotal` off the invoice as
 * stored — it never sums the lines' gross amounts, which under `TOTAL` rounding can legitimately
 * differ from `grossTotal` by a cent.
 *
 * The one figure NOT stored on the invoice itself is the rate caption: `BillerInvoice` carries no
 * rate column, and every `BillerInvoiceLine` carries its own `taxRate` — the FACTURA's rate, not the
 * concessionaire's (BR-BILLER-024). An invoice produced under a non-default `vatRate` therefore
 * prints its own rate, read from the lines rather than written into the layout.
 */
export function billerBuildTotalsBlock(
  invoice: BillerInvoice,
  lines: BillerInvoiceLine[],
): BillerTotalsBlockData {
  const rate = lines[0]?.taxRate ?? '0';
  const ratePercent = Math.round(Number(rate) * 100);

  return {
    baseAmount: billerFormatAmount(invoice.netTotal),
    taxLabel: `IVA ${ratePercent}%`,
    taxAmount: billerFormatAmount(invoice.taxTotal),
    total: billerFormatAmount(invoice.grossTotal),
  };
}
