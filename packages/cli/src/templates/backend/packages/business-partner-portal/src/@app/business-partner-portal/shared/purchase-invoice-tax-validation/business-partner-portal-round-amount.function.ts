/**
 * Rounds an amount to the scale of its column (2 for every amount of a purchase invoice), half
 * away from zero. `toPrecision(15)` first drops the binary noise (1.005 * 100 is 100.4999...), so
 * a printed half rounds the way a person rounds it.
 */
export function businessPartnerPortalRoundAmount(value: number, scale = 2): number {
  const factor = 10 ** scale;
  const scaled = Number((Math.abs(value) * factor).toPrecision(15));

  // `+ 0` turns a negative zero (-0.001 rounds to it) into a plain 0.
  return (Math.sign(value) * Math.round(scaled)) / factor + 0;
}
