import { billerFromScaledInteger, billerToScaledInteger } from './biller-scaled-integer.function';

/** Scale of every monetary column in this bounded context: `decimal[12,2]`. */
const SCALE = 2;

/**
 * Adds monetary values EXACTLY and returns the sum as a `decimal[12,2]` string.
 *
 * Design D3 of change 3a: "Decimals travel as strings, never as JavaScript numbers", because
 * routing them through IEEE-754 doubles is how rounding defects enter a billing engine. A
 * remittance accumulates the gross total of every invoice it collects, one invoice at a time, so
 * `Number(total) + Number(invoice.grossTotal)` compounds its representation error across the whole
 * run and can leave the remittance a cent away from the invoices it is meant to sum. Summing in
 * integer cents cannot drift, because every value in this bounded context is exact at that scale.
 *
 * The parse and render steps live in `billerToScaledInteger` / `billerFromScaledInteger`, shared
 * with `billerMultiplyAmount` so both helpers round by ONE policy rather than by two copies of it.
 *
 * Placement: `@app/biller/billing-run/shared/functions/` — a pure function consumed by more than
 * one file inside this one module (`billerDerivePeriodBounds` used to sit beside it for the same
 * reason; it has since moved to `@app/biller/shared/functions/`, consumed by several modules).
 */
export function billerAddAmounts(...amounts: (string | number)[]): string {
  const total = amounts.reduce<number>(
    (sum, amount) => sum + billerToScaledInteger(amount, SCALE),
    0,
  );

  return billerFromScaledInteger(total, SCALE);
}
