/** Scale of every monetary column in this bounded context: `decimal[12,2]`. */
const SCALE = 2;

/**
 * Parses one monetary value into an exact integer number of cents, using STRING arithmetic on the
 * integer and fractional halves so the value never passes through a double. A value carrying more
 * digits than the column scale is rounded half away from zero, which is the scale the value would
 * be stored at anyway.
 */
function toCents(amount: string | number): number {
  const text = typeof amount === 'number' ? String(amount) : amount.trim();

  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    throw new Error(`'${String(amount)}' is not a decimal amount.`);
  }

  const isNegative = text.startsWith('-');
  const unsigned = isNegative ? text.slice(1) : text;
  const [integerPart, fractionPart = ''] = unsigned.split('.');

  // One digit beyond the scale is enough to decide the rounding; the rest cannot change it,
  // because a tie is broken away from zero rather than towards the nearer even value.
  const guarded = fractionPart.padEnd(SCALE + 1, '0');
  const cents = Number(integerPart) * 100 + Number(guarded.slice(0, SCALE));
  const rounded = Number(guarded[SCALE]) >= 5 ? cents + 1 : cents;

  return isNegative ? -rounded : rounded;
}

/**
 * Adds monetary values EXACTLY and returns the sum as a `decimal[12,2]` string.
 *
 * Design D3 of this change: "Decimals travel as strings, never as JavaScript numbers", because
 * routing them through IEEE-754 doubles is how rounding defects enter a billing engine. A
 * remittance accumulates the gross total of every invoice it collects, one invoice at a time, so
 * `Number(total) + Number(invoice.grossTotal)` compounds its representation error across the whole
 * run and can leave the remittance a cent away from the invoices it is meant to sum. Summing in
 * integer cents cannot drift, because every value in this bounded context is exact at that scale.
 *
 * Placement: `@app/biller/billing-run/shared/functions/`, beside `billerDerivePeriodBounds` and for
 * the same reason — a pure function consumed by more than one file inside this one module.
 */
export function billerAddAmounts(...amounts: (string | number)[]): string {
  const total = amounts.reduce<number>((sum, amount) => sum + toCents(amount), 0);
  const sign = total < 0 ? '-' : '';
  const absolute = String(Math.abs(total)).padStart(SCALE + 1, '0');

  return `${sign}${absolute.slice(0, -SCALE)}.${absolute.slice(-SCALE)}`;
}
