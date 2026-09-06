import type {
  BillerBillingParameters,
  BillerInvoiceDraft,
  BillerInvoiceLineDraft,
} from '@app/biller/billing-run/domain';
import {
  billerAddAmounts,
  billerFromScaledInteger,
  billerMultiplyAmount,
  billerToScaledInteger,
} from '@app/biller/billing-run/shared';

import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

/** Scale of every monetary column in this bounded context: `decimal[12,2]`. */
const AMOUNT_SCALE = 2;

/** Scale of every rate column in this bounded context: `decimal[5,4]`. */
const RATE_SCALE = 4;

/**
 * §4b.5 — the totals and the VAT, the single step where the invoice balances.
 *
 * The pre-tax base is the sum of the summary lines, the tax is `parameters.vatRate` applied to that
 * base, and the gross total is the base plus that tax. Both parameters come from the values frozen
 * on the run (BR-BILLER-012); this step reads no configuration.
 *
 * **What `vatRounding` decides is the INVOICE's `taxTotal`, not the lines** (design D5).
 * `BillerInvoiceLineDraft` requires a `taxRate` and a `grossAmount` per line, so every line gets
 * both either way: the rate is `parameters.vatRate` at scale 4, and the gross amount is the line's
 * net plus its own tax rounded to two decimals. `TOTAL` (the default) then rounds
 * `netTotal × vatRate` ONCE; `LINE` sums the per-line taxes.
 *
 * **The consequence is stated rather than hidden:** under `TOTAL`, the sum of the lines'
 * `grossAmount` may differ from `grossTotal` by up to a cent. §4b.5's balancing identity is
 * `total = base + tax` — the printed invoice sums the lines' NET amounts and shows one VAT figure;
 * it never sums their gross amounts. Making the two coincide would need the rounded total tax
 * allocated back across the lines by largest remainder, a mechanism with no reader.
 *
 * The toll line carries the INVOICE's rate, not the operator's: a transit arrives with its own
 * `taxRate` and `grossAmount`, which BR-BILLER-003 forbids revaluing and nothing here touches, but
 * the summary shows their net sum and one VAT figure over the whole base.
 *
 * Every amount returned is ALREADY rounded to two decimals (four for a rate), which is what keeps
 * the composer's `Number(...)` boundary lossless (design D2): a value carrying more precision than
 * `decimal[12,2]` would be truncated there silently.
 *
 * CN-12 — an invoice whose lines sum to a NEGATIVE pre-tax total is produced with that negative
 * total and flagged `toRefund`, so the run excludes it from the remittance it collects
 * (implements BR-BILLER-016). A total of exactly zero is not a refund: nothing is owed back.
 *
 * @rule BR-BILLER-024 — el IVA sobre la base y el cuadre
 * @rule BR-BILLER-016 — la marca a devolver de un total negativo
 */
export function billerComposeInvoiceTotals(
  concepts: BillerInvoiceConceptDraft[],
  parameters: BillerBillingParameters,
): BillerInvoiceDraft {
  const taxRate = billerFromScaledInteger(
    billerToScaledInteger(parameters.vatRate, RATE_SCALE),
    RATE_SCALE,
  );

  const lines: BillerInvoiceLineDraft[] = concepts.map((concept) => {
    const lineTax = billerMultiplyAmount(concept.netAmount, parameters.vatRate);

    return {
      concept: concept.concept,
      deviceCount: concept.deviceCount,
      quantity: concept.quantity,
      netAmount: concept.netAmount,
      taxRate,
      grossAmount: billerAddAmounts(concept.netAmount, lineTax),
      sourceRef: concept.sourceRef,
    };
  });

  const netTotal = billerAddAmounts(...lines.map((line) => line.netAmount));

  const taxTotal =
    parameters.vatRounding === 'LINE'
      ? billerAddAmounts(
          ...lines.map((line) => billerMultiplyAmount(line.netAmount, parameters.vatRate)),
        )
      : billerMultiplyAmount(netTotal, parameters.vatRate);

  return {
    lines,
    netTotal,
    taxTotal,
    grossTotal: billerAddAmounts(netTotal, taxTotal),
    toRefund: billerToScaledInteger(netTotal, AMOUNT_SCALE) < 0,
  };
}
