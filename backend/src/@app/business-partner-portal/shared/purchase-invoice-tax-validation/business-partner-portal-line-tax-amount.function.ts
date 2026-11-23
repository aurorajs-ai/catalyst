import { businessPartnerPortalRoundAmount as round } from './business-partner-portal-round-amount.function.js';

/**
 * The tax amount of a line tax: the net position total times the percentage, rounded to cents. The
 * percentage is rounded first, the same formula the review derivation applies.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-042
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-018
 */
export function businessPartnerPortalLineTaxAmount(
  positionTotal: number,
  percentage: number,
): number {
  return round((positionTotal * round(percentage)) / 100);
}
