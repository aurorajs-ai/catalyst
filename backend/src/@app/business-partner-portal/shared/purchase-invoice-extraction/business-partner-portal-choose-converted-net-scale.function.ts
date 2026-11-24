import {
  BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE,
  businessPartnerPortalRoundAmount as round,
} from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';

const CENTS_SCALE = 2;
const FLOAT_NOISE = 1e-9;

export interface BusinessPartnerPortalChooseConvertedNetScaleInput {
  /** The printed (tax-included) amounts of the lines converted with this rate. */
  grossAmounts: readonly number[];
  rate: number;
  /** The taxable base the printed breakdown gives for this rate; null when it prints none. */
  printedBase: number | null;
}

/**
 * Suppliers round differently: some compute at full precision and round per tax type (Barcelo),
 * others round each line net to cents and add those (Malpensa Gestioni). The printed taxable base
 * of the rate proves which one: the scale whose sum of nets, rounded once to cents, equals it.
 * Returns 2 (each net in cents) only when that method alone reaches the printed base; with 4
 * decimals matching, both matching, neither matching or no printed base it returns 4, the scale of
 * a line value.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-043
 */
export function businessPartnerPortalChooseConvertedNetScale({
  grossAmounts,
  rate,
  printedBase,
}: BusinessPartnerPortalChooseConvertedNetScaleInput): number {
  if (printedBase === null) return BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE;

  const baseAt = (scale: number) =>
    round(grossAmounts.reduce((sum, amount) => sum + round(amount / (1 + rate / 100), scale), 0));
  const matches = (scale: number) => Math.abs(baseAt(scale) - printedBase) < FLOAT_NOISE;

  return matches(CENTS_SCALE) && !matches(BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE)
    ? CENTS_SCALE
    : BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE;
}
