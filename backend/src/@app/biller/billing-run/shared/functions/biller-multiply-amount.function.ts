import { billerFromScaledInteger, billerToScaledInteger } from './biller-scaled-integer.function';

/** Scale of every monetary column in this bounded context: `decimal[12,2]`. */
const AMOUNT_SCALE = 2;

/** Scale of every rate column in this bounded context: `decimal[5,4]`. */
const FACTOR_SCALE = 4;

/**
 * Divides two exact integers with ONE half-away-from-zero rounding step — the same policy
 * `billerAddAmounts` applies to a value carrying more digits than its column holds.
 *
 * The remainder is taken with `%`, which ECMAScript defines mathematically rather than by float
 * division, so it is exact for safe integers; the quotient is then an exact integer division. A
 * `Math.round(a / b)` here would both drift and round -0.005 towards +∞, making every refund a
 * cent cheaper than the charge it reverses.
 */
function divideRoundingHalfAwayFromZero(numerator: number, denominator: number): number {
  const sign = numerator < 0 ? -1 : 1;
  const absoluteNumerator = Math.abs(numerator);
  const remainder = absoluteNumerator % denominator;
  const quotient = (absoluteNumerator - remainder) / denominator;
  const rounded = remainder * 2 >= denominator ? quotient + 1 : quotient;

  return sign * rounded;
}

/**
 * Multiplies a monetary value by a factor, optionally over a divisor, EXACTLY, and returns the
 * result as a `decimal[12,2]` string.
 *
 * Design D2 of change 3b: the two operations the calculation rules add — a fraction of a fee (the
 * early-termination refund's `feeAmount × unconsumed / 12`) and a rate over a base (the VAT) —
 * follow the same integer mechanism as `billerAddAmounts`, because `0.21 × 19.96` is not
 * representable in binary and `12.34 × 3` already lands at `37.019999999999996`. Each operand is
 * parsed into an exact integer at its own scale (cents for the amount, ten-thousandths for the
 * factor), the integers are multiplied, and the product is divided back to scale 2 with a single
 * named rounding step. No `Number(a) * Number(b)` anywhere.
 *
 * The `divisor` is a whole count — twelve months, or the days of an annual window — and is applied
 * inside the same division, so the quotient is rounded ONCE rather than twice.
 *
 * Every operand stays well inside `Number.MAX_SAFE_INTEGER`: a `decimal[12,2]` amount is at most
 * 1e12 cents, the factor at most ~1e8 ten-thousandths for a day count, and their product ~1e20 —
 * which is why the guard below refuses a product beyond the exact-integer range instead of
 * returning a silently drifted value.
 *
 * @param amount monetary value, `decimal[12,2]`.
 * @param factor the multiplier, exact to four decimals (a rate, or a whole count of months/days).
 * @param divisor a positive whole number the product is divided by; 1 for a plain multiplication.
 */
export function billerMultiplyAmount(
  amount: string | number,
  factor: string | number,
  divisor = 1,
): string {
  if (!Number.isInteger(divisor) || divisor <= 0) {
    throw new Error(`'${String(divisor)}' is not a positive whole divisor.`);
  }

  const amountInCents = billerToScaledInteger(amount, AMOUNT_SCALE);
  const factorInTenThousandths = billerToScaledInteger(factor, FACTOR_SCALE);
  const numerator = amountInCents * factorInTenThousandths;
  const denominator = 10 ** FACTOR_SCALE * divisor;

  if (!Number.isSafeInteger(numerator)) {
    throw new Error(`'${String(amount)} × ${String(factor)}' exceeds exact integer arithmetic.`);
  }

  return billerFromScaledInteger(
    divideRoundingHalfAwayFromZero(numerator, denominator),
    AMOUNT_SCALE,
  );
}
