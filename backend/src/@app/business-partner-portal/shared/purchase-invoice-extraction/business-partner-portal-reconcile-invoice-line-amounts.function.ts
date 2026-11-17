import { businessPartnerPortalRoundAmount as round } from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';

const MAX_LINE_ROUNDING_DRIFT = 0.005;

export interface BusinessPartnerPortalReconcileInvoiceLineAmountsInput {
  lines: { amount: number | null; taxRate: number | null }[];
  /** The subtotal read from the footer; null when the OCR did not read it. */
  subtotal: number | null;
  /** The total read from the footer; null when the OCR did not read it. */
  total: number | null;
  /** Largest difference between two sums that still counts as equal. */
  tolerance: number;
}

/**
 * `AS_READ`: the lines add up to the subtotal. `TAX_INCLUSIVE`: they add up to the total instead,
 * so the printed amounts include the tax. `UNMATCHED`: they add up to neither.
 */
export type BusinessPartnerPortalInvoiceLineAmountsReading =
  'AS_READ' | 'TAX_INCLUSIVE' | 'UNMATCHED';

export interface BusinessPartnerPortalReconcileInvoiceLineAmountsResult {
  reading: BusinessPartnerPortalInvoiceLineAmountsReading;
  /** One amount per line, in the same order: the net amount to store (as read unless converted). */
  amounts: (number | null)[];
  /** One flag per line: true when its amount was converted to net (always false unless TAX_INCLUSIVE). */
  converted: boolean[];
}

/**
 * Some suppliers print the amount of each line WITH the tax included and put the base and tax
 * breakdown in the footer. The extraction tries both readings of the lines against the totals it
 * read: net lines add up to the subtotal; tax-inclusive lines add up to the total. The subtotal
 * is tried first, so an invoice without tax (subtotal equal to total) is never converted.
 *
 * A tax-inclusive reading converts the lines with a percentage to net
 * (`amount / (1 + percentage / 100)`). The lines without percentage are first taken as exempt and
 * left as read; when that does not make the lines add up to the subtotal they are converted
 * proportionally instead (`amount x subtotal / total`). The rounding remainder goes to the largest
 * converted line (the first one on a tie, never an exempt line), so the sum of the lines is exactly
 * the subtotal; a remainder above the tolerance plus half a cent per converted line is not rounding
 * (a line percentage disagrees with the footer) and counts as no match. A line without amount stays
 * null and out of the sums. When the lines match neither total, no attempt fits, or one of the two
 * totals was not read, nothing is converted: the tax validation of the invoice reports the
 * mismatch. `converted` tells which lines the reading converted.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-033
 */
export function businessPartnerPortalReconcileInvoiceLineAmounts({
  lines,
  subtotal,
  total,
  tolerance,
}: BusinessPartnerPortalReconcileInvoiceLineAmountsInput): BusinessPartnerPortalReconcileInvoiceLineAmountsResult {
  const asRead = lines.map(({ amount }) => amount);
  const notConverted = lines.map(() => false);
  const sumOf = (amounts: (number | null)[]) =>
    round(amounts.reduce<number>((acc, amount) => acc + (amount ?? 0), 0));
  const sum = sumOf(asRead);
  const matches = (expected: number | null) =>
    expected !== null && Math.abs(round(sum - expected)) <= tolerance;

  if (matches(subtotal)) return { reading: 'AS_READ', amounts: asRead, converted: notConverted };
  if (subtotal === null || total === null || !matches(total)) {
    return { reading: 'UNMATCHED', amounts: asRead, converted: notConverted };
  }

  const convertWith = (exemptWithoutRate: boolean) => {
    const converted = lines.map(
      ({ amount, taxRate }) => amount !== null && (taxRate !== null || !exemptWithoutRate),
    );
    const amounts = lines.map(({ amount, taxRate }, index) => {
      if (amount === null || !converted[index]) return amount;

      return taxRate === null
        ? round((amount * subtotal) / total)
        : round(amount / (1 + taxRate / 100));
    });

    const remainder = round(subtotal - sumOf(amounts));
    // Rounding each converted line to cents drifts by half a cent at most.
    const convertedCount = converted.filter(Boolean).length;
    const maxRoundingDrift = round(tolerance + MAX_LINE_ROUNDING_DRIFT * convertedCount);

    if (Math.abs(remainder) > maxRoundingDrift) return null;

    if (remainder !== 0) {
      let largest = -1;

      amounts.forEach((amount, index) => {
        if (
          converted[index] &&
          (largest === -1 || Math.abs(amount!) > Math.abs(amounts[largest]!))
        ) {
          largest = index;
        }
      });

      if (largest !== -1) amounts[largest] = round(amounts[largest]! + remainder);
    }

    return { reading: 'TAX_INCLUSIVE' as const, amounts, converted };
  };

  return (
    convertWith(true) ??
    convertWith(false) ?? { reading: 'UNMATCHED', amounts: asRead, converted: notConverted }
  );
}
