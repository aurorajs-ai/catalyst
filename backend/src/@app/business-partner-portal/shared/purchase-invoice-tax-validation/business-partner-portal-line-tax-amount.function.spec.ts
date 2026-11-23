import { businessPartnerPortalLineTaxAmount } from './business-partner-portal-line-tax-amount.function.js';

describe('businessPartnerPortalLineTaxAmount', () => {
  it('computes the position total x percentage / 100, rounded to cents', () => {
    expect(businessPartnerPortalLineTaxAmount(100, 21)).toBe(21);
    expect(businessPartnerPortalLineTaxAmount(10.05, 21)).toBe(2.11);
  });

  it('rounds the percentage to cents before applying it, like the review derivation', () => {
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
