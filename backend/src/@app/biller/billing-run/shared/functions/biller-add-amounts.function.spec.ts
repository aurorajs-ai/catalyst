import { billerAddAmounts } from './biller-add-amounts.function';

describe('billerAddAmounts', () => {
  it('returns a two-decimal string for an empty sum', () => {
    expect(billerAddAmounts()).toBe('0.00');
  });

  it('adds two-decimal strings exactly', () => {
    expect(billerAddAmounts('15.00', '1.25')).toBe('16.25');
  });

  it('does not drift where IEEE-754 addition does', () => {
    // 0.1 + 0.2 === 0.30000000000000004 as doubles, and Number(x) + Number(y) accumulated over a
    // remittance is how a billing engine ends up one cent away from its own invoices.
    expect(billerAddAmounts('0.10', '0.20')).toBe('0.30');
  });

  it('stays exact over a long accumulation that doubles cannot represent', () => {
    const cents = Array.from({ length: 1000 }, () => '0.07');
    expect(billerAddAmounts(...cents)).toBe('70.00');
  });

  it('accepts a value with no fractional part', () => {
    expect(billerAddAmounts('15', '0.50')).toBe('15.50');
  });

  it('accepts a JavaScript number, since a repository may hand one back', () => {
    expect(billerAddAmounts(15.5, '1.10')).toBe('16.60');
  });

  it('rounds a value carrying more digits than the column scale, half away from zero', () => {
    expect(billerAddAmounts('0.005')).toBe('0.01');
    expect(billerAddAmounts('0.004')).toBe('0.00');
  });

  it('adds negative amounts, as a refund carries', () => {
    expect(billerAddAmounts('15.00', '-16.25')).toBe('-1.25');
    expect(billerAddAmounts('-0.005')).toBe('-0.01');
  });

  it('rejects a value that is not a decimal amount, instead of yielding NaN', () => {
    expect(() => billerAddAmounts('')).toThrow(/not a decimal amount/);
    expect(() => billerAddAmounts('abc')).toThrow(/not a decimal amount/);
    expect(() => billerAddAmounts(Number.NaN)).toThrow(/not a decimal amount/);
  });
});
