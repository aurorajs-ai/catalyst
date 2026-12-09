import {
  BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE,
  businessPartnerPortalRoundAmount as round,
} from './business-partner-portal-round-amount.function.js';

/**
 * The tax amount of a line tax: the net position total times the percentage, at the 4 decimals of
 * a line value: the sum of the line taxes of a rate is rounded to cents once, never line by line.
 * The percentage is rounded first, the same formula the review derivation applies.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-042
 * @rule BR-BPP-SUPPLIER-DOCUMENT-043
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-018
 */
export function businessPartnerPortalLineTaxAmount(
  positionTotal: number,
  percentage: number,
): number {
  return round(
    (positionTotal * round(percentage)) / 100,
    BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE,
  );
}
