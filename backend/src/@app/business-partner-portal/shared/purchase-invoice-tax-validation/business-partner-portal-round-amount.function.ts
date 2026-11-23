/**
 * Scale of the values of an invoice line (unit price, subtotal, discount, net total and line tax):
 * calculation data stored with 4 decimals, so that rounding to cents happens once, in the totals.
 */
export const BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE = 4;

/**
 * Rounds an amount to the scale of its column (2 for the amounts of the invoice header and tax
 * breakdown, BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE for those of a line), half
 * away from zero. `toPrecision(15)` first drops the binary noise (1.005 * 100 is 100.4999...), so
 * a printed half rounds the way a person rounds it.
 */
export function businessPartnerPortalRoundAmount(value: number, scale = 2): number {
  const factor = 10 ** scale;
  const scaled = Number((Math.abs(value) * factor).toPrecision(15));

  // `+ 0` turns a negative zero (-0.001 rounds to it) into a plain 0.
  return (Math.sign(value) * Math.round(scaled)) / factor + 0;
}
