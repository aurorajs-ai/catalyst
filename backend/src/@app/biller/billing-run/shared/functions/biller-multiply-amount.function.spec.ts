import { billerMultiplyAmount } from './biller-multiply-amount.function';

/**
 * The exact multiplication/fraction half of this bounded context's monetary arithmetic (design D2).
 * `billerAddAmounts` already sums in integer cents; this table pins the two operations change 3b
 * adds — a fraction of a fee (the early-termination refund) and a rate over a base (the VAT) —
 * with the SAME single, named, half-away-from-zero rounding step at scale 2.
 */
describe('billerMultiplyAmount', () => {
  it('takes a fraction of an amount that divides evenly', () => {
    // Mutation this catches: dropping the divisor, or applying it before the multiplication and
    // rounding twice — the refund's `feeAmount × unconsumed / 12` is the engine's only division.
    expect(billerMultiplyAmount('120.00', 9, 12)).toBe('90.00');
    expect(billerMultiplyAmount('120.00', 1, 12)).toBe('10.00');
    expect(billerMultiplyAmount('120.00', 12, 12)).toBe('120.00');
  });

  it('rounds a fraction that does not divide evenly half away from zero, at a single step', () => {
    // Mutation this catches: truncation instead of rounding, banker's rounding on the exact tie,
    // or an intermediate rounding of the quotient before the final one.
    expect(billerMultiplyAmount('100.00', 1, 3)).toBe('33.33');
    expect(billerMultiplyAmount('100.00', 2, 3)).toBe('66.67');
    // Exact tie: 0.01 / 2 = 0.005, which goes AWAY from zero, as `billerAddAmounts` already does.
    expect(billerMultiplyAmount('0.01', 1, 2)).toBe('0.01');
    expect(billerMultiplyAmount('0.03', 1, 2)).toBe('0.02');
  });

  it('keeps the sign of a negative amount and rounds its ties away from zero too', () => {
    // Mutation this catches: `Math.round`, which rounds -0.005 to -0.00 (towards +∞) and would
    // make a refund one cent cheaper than the charge it reverses.
    expect(billerMultiplyAmount('-120.00', 9, 12)).toBe('-90.00');
    expect(billerMultiplyAmount('-0.01', 1, 2)).toBe('-0.01');
    expect(billerMultiplyAmount('120.00', -9, 12)).toBe('-90.00');
  });

  it('returns zero for a zero factor and for a zero amount', () => {
    // Boundary row: a device deregistered in the twelfth month of its year has zero unconsumed
    // months, and the "a zero concept is not emitted" rule depends on this being exactly '0.00'.
    expect(billerMultiplyAmount('120.00', 0, 12)).toBe('0.00');
    expect(billerMultiplyAmount('0.00', 9, 12)).toBe('0.00');
  });

  it('applies a rate to a base — the product definition worked example, 19,96 × 0,21 = 4,19', () => {
    // Mutation this catches: any change to the VAT rounding, measured against the figure §4b.5 of
    // the product definition balances to.
    expect(billerMultiplyAmount('19.96', 0.21)).toBe('4.19');
  });

  it('does not drift where IEEE-754 multiplication does', () => {
    // `12.34 * 3` is 37.019999999999996 as doubles and `0.21 * 19.96` is 4.1916000000000004;
    // routing money through them is how a cent goes missing from a remittance.
    expect(billerMultiplyAmount('12.34', 3)).toBe('37.02');
    expect(billerMultiplyAmount('0.07', 1000)).toBe('70.00');
  });

  it('divides by the day count of an annual window, leap year included', () => {
    // The `prorationBase: 'DAILY'` case: 291 unconsumed days out of a 365- and a 366-day window.
    expect(billerMultiplyAmount('120.00', 291, 365)).toBe('95.67');
    expect(billerMultiplyAmount('120.00', 291, 366)).toBe('95.41');
  });

  it('accepts a rate as a string, since the repository returns decimal columns as strings', () => {
    expect(billerMultiplyAmount('100.00', '0.2100')).toBe('21.00');
    expect(billerMultiplyAmount('100', '0.21')).toBe('21.00');
  });

  it('rounds a factor carrying more digits than the rate scale to four decimals', () => {
    // `decimal[5,4]` is the scale every rate column in this bounded context stores, so a factor
    // beyond it is rounded by the same policy rather than silently truncated.
    expect(billerMultiplyAmount('100.00', 0.21005)).toBe('21.01');
  });

  it('rejects a zero divisor and a non-decimal operand, instead of yielding NaN or Infinity', () => {
    expect(() => billerMultiplyAmount('120.00', 9, 0)).toThrow(/divisor/);
    expect(() => billerMultiplyAmount('abc', 9, 12)).toThrow(/not a decimal amount/);
    expect(() => billerMultiplyAmount('120.00', Number.NaN)).toThrow(/not a decimal amount/);
  });
});
