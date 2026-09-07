/**
 * The one place this bounded context decides how a decimal string becomes an exact integer and back
 * — the rounding POLICY of every monetary operation in the billing engine, stated once.
 *
 * Extracted from `billerAddAmounts` when change 3b added `billerMultiplyAmount`: two helpers each
 * parsing money with their own copy of "half away from zero at the column scale" is how the sum of
 * an invoice's lines and the VAT over their total come to disagree by a cent.
 *
 * These two functions are PUBLIC, not the private core of the other helpers: the totals rule
 * imports them directly to round the invoice's tax rate at scale 4 and to test the sign that marks
 * an invoice for refund, neither of which is an addition or a product. They have no spec file of
 * their own; their three callers' tables cover them, and the rounding-tie and safe-integer rows
 * live in `biller-multiply-amount.function.spec.ts`. An earlier version of this comment claimed
 * they had no consumer outside this folder, which was already false when it was written.
 */

/**
 * Parses one decimal value into an exact integer at `scale`, using STRING arithmetic on the
 * integer and fractional halves so the value never passes through a double. A value carrying more
 * digits than the scale is rounded half away from zero, which is the scale the value would be
 * stored at anyway.
 */
export function billerToScaledInteger(value: string | number, scale: number): number {
  const text = typeof value === 'number' ? String(value) : value.trim();

  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    throw new Error(`'${String(value)}' is not a decimal amount.`);
  }

  const isNegative = text.startsWith('-');
  const unsigned = isNegative ? text.slice(1) : text;
  const [integerPart, fractionPart = ''] = unsigned.split('.');

  // One digit beyond the scale is enough to decide the rounding; the rest cannot change it,
  // because a tie is broken away from zero rather than towards the nearer even value.
  const guarded = fractionPart.padEnd(scale + 1, '0');
  const units = Number(integerPart) * 10 ** scale + Number(guarded.slice(0, scale));
  const rounded = Number(guarded[scale]) >= 5 ? units + 1 : units;

  return isNegative ? -rounded : rounded;
}

/** Renders an exact integer at `scale` back as a fixed-point decimal string. */
export function billerFromScaledInteger(units: number, scale: number): string {
  const sign = units < 0 ? '-' : '';
  const absolute = String(Math.abs(units)).padStart(scale + 1, '0');

  return `${sign}${absolute.slice(0, -scale)}.${absolute.slice(-scale)}`;
}
