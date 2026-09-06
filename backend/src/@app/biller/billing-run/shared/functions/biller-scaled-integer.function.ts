/**
 * The one place this bounded context decides how a decimal string becomes an exact integer and back
 * — the rounding POLICY of every monetary operation in the billing engine, stated once.
 *
 * Extracted from `billerAddAmounts` when change 3b added `billerMultiplyAmount`: two helpers each
 * parsing money with their own copy of "half away from zero at the column scale" is how the sum of
 * an invoice's lines and the VAT over their total come to disagree by a cent. Both callers' spec
 * tables cover these two functions; they have no spec of their own, and no consumer outside
 * `shared/functions/` — they are the private arithmetic core of the two public helpers.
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
