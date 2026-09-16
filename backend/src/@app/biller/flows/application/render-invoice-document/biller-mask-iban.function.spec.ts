import { billerMaskIban } from './biller-mask-iban.function';

describe('billerMaskIban', () => {
  it('masks every character except the last four', () => {
    // 24-character sample IBAN from the PRD's own sample invoice, ending in 7491.
    expect(billerMaskIban('ES1234567890123456007491')).toBe('********************7491');
  });

  it('reveals nowhere in the document what the full account is — the mask never contains it', () => {
    const iban = 'ES1234567890123456007491';
    expect(billerMaskIban(iban)).not.toContain(iban);
  });

  it('prints no value at all for a customer with no account on file', () => {
    expect(billerMaskIban(null)).toBe('');
    expect(billerMaskIban(undefined)).toBe('');
    expect(billerMaskIban('')).toBe('');
  });
});
