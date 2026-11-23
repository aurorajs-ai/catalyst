import {
  BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE,
  businessPartnerPortalRoundAmount as round,
} from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';
import { businessPartnerPortalChooseConvertedNetScale } from './business-partner-portal-choose-converted-net-scale.function.js';

const MAX_LINE_ROUNDING_DRIFT = 0.005;

export interface BusinessPartnerPortalReconcileInvoiceLineAmountsInput {
  lines: { amount: number | null; taxRate: number | null }[];
  /** The subtotal read from the footer; null when the OCR did not read it. */
  subtotal: number | null;
  /** The total read from the footer; null when the OCR did not read it. */
  total: number | null;
  /** Largest difference between two sums that still counts as equal. */
  tolerance: number;
  /**
   * The rows of the printed tax summary. The taxable base of a TAX row proves how the supplier
   * rounds the nets of that rate (`businessPartnerPortalChooseConvertedNetScale`).
   */
  printedTaxes: readonly { kind: string; rate: number | null; taxableAmount: number | null }[];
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
 * proportionally instead (`amount x subtotal / total`). Every net keeps 4 decimals, except the nets
 * of a rate whose printed base proves the supplier rounds each line to cents
 * (`businessPartnerPortalChooseConvertedNetScale`); no rounding remainder is moved to any line: the sum of the lines is rounded to cents once, by whoever reads
 * it. A remainder between that sum and the subtotal above the tolerance plus half a cent per
 * converted line is not rounding (a line percentage disagrees with the footer) and counts as no
 * match. A line without amount stays null and out of the sums. When the lines match neither
 * total, no attempt fits, or one of the two totals was not read, nothing is converted: the tax
 * validation of the invoice reports the mismatch. `converted` tells which lines the reading
 * converted.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-033
 * @rule BR-BPP-SUPPLIER-DOCUMENT-043
 */
export function businessPartnerPortalReconcileInvoiceLineAmounts({
  lines,
  subtotal,
  total,
  tolerance,
  printedTaxes,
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
    const scaleOf = netScaleOfRates(lines, converted, printedTaxes);
    const amounts = lines.map(({ amount, taxRate }, index) => {
      if (amount === null || !converted[index]) return amount;

      return taxRate === null
        ? round((amount * subtotal) / total, BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE)
        : round(amount / (1 + taxRate / 100), scaleOf.get(round(taxRate))!);
    });

    const remainder = round(subtotal - sumOf(amounts));
    // The sum of the lines is compared to the footer in cents; each converted line may still
    // disagree with it by half a cent.
    const convertedCount = converted.filter(Boolean).length;
    const maxRoundingDrift = round(tolerance + MAX_LINE_ROUNDING_DRIFT * convertedCount);

    if (Math.abs(remainder) > maxRoundingDrift) return null;

    return { reading: 'TAX_INCLUSIVE' as const, amounts, converted };
  };

  return (
    convertWith(true) ??
    convertWith(false) ?? { reading: 'UNMATCHED', amounts: asRead, converted: notConverted }
  );
}

/**
 * The rounding scale of the nets of each rate among the converted lines with a percentage: the one
 * the printed base of that rate proves, 4 decimals otherwise. The proportional conversion (lines
 * without percentage) always keeps 4 decimals.
 */
function netScaleOfRates(
  lines: BusinessPartnerPortalReconcileInvoiceLineAmountsInput['lines'],
  converted: readonly boolean[],
  printedTaxes: BusinessPartnerPortalReconcileInvoiceLineAmountsInput['printedTaxes'],
): Map<number, number> {
  const grossByRate = new Map<number, number[]>();

  lines.forEach(({ amount, taxRate }, index) => {
    if (amount === null || taxRate === null || !converted[index]) return;
    grossByRate.set(round(taxRate), [...(grossByRate.get(round(taxRate)) ?? []), amount]);
  });

  const scales = new Map<number, number>();

  for (const [rate, grossAmounts] of grossByRate) {
    const rows = printedTaxes.filter(
      (row) =>
        row.kind === 'TAX' &&
        row.rate !== null &&
        row.taxableAmount !== null &&
        round(row.rate) === rate,
    );

    scales.set(
      rate,
      businessPartnerPortalChooseConvertedNetScale({
        grossAmounts,
        rate,
        printedBase:
          rows.length === 0 ? null : rows.reduce((sum, row) => sum + row.taxableAmount!, 0),
      }),
    );
  }

  return scales;
}
