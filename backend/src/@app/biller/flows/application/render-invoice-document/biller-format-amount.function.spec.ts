import { billerFormatAmount } from './biller-format-amount.function';

describe('billerFormatAmount', () => {
  it('formats a thousands amount with a dot thousands separator and a comma decimal', () => {
    expect(billerFormatAmount('1234.05')).toBe('1.234,05 €');
  });

  it('formats the PRD worked example totals', () => {
    expect(billerFormatAmount('24.15')).toBe('24,15 €');
    expect(billerFormatAmount('19.96')).toBe('19,96 €');
    expect(billerFormatAmount('4.19')).toBe('4,19 €');
  });

  it('keeps a negative sign for a refund amount (BR-BILLER-016)', () => {
    expect(billerFormatAmount('-24.15')).toBe('-24,15 €');
  });

  it('pads a whole amount to two decimals', () => {
    expect(billerFormatAmount('15')).toBe('15,00 €');
  });

  it('accepts a number as well as a decimal string', () => {
    expect(billerFormatAmount(0)).toBe('0,00 €');
  });
});
