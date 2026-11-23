import { businessPartnerPortalLineTaxAmount } from './business-partner-portal-line-tax-amount.function.js';

describe('businessPartnerPortalLineTaxAmount', () => {
  it('computes the position total x percentage / 100 at 4 decimals, not in cents', () => {
    expect(businessPartnerPortalLineTaxAmount(100, 21)).toBe(21);
    expect(businessPartnerPortalLineTaxAmount(10.05, 21)).toBe(2.1105);
    // 990 / 1.21 = 818.1818: the line tax of a Barcelo line keeps its fraction of a cent.
    expect(businessPartnerPortalLineTaxAmount(818.1818, 21)).toBe(171.8182);
  });

  it('rounds the percentage to two decimals before applying it, like the review derivation', () => {
    expect(businessPartnerPortalLineTaxAmount(1000, 10.004)).toBe(100);
    expect(businessPartnerPortalLineTaxAmount(1000, 10.006)).toBe(100.1);
  });

  it('keeps the sign of the position total', () => {
    expect(businessPartnerPortalLineTaxAmount(-20, 21)).toBe(-4.2);
  });

  it('is 0 for a 0% rate or a 0 total', () => {
    expect(businessPartnerPortalLineTaxAmount(55, 0)).toBe(0);
    expect(businessPartnerPortalLineTaxAmount(0, 21)).toBe(0);
  });
});
