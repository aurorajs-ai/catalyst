import { businessPartnerPortalRoundAmount } from './business-partner-portal-round-amount.function.js';

describe('businessPartnerPortalRoundAmount', () => {
  it('rounds to two decimals by default', () => {
    expect(businessPartnerPortalRoundAmount(6.9993)).toBe(7);
    expect(businessPartnerPortalRoundAmount(6.994)).toBe(6.99);
  });

  it('rounds a half up although its binary representation sits just below it', () => {
    // 1.005 * 100 === 100.49999999999999 in IEEE 754
    expect(businessPartnerPortalRoundAmount(1.005)).toBe(1.01);
  });

  it('rounds a negative half away from zero, symmetric with the positive one', () => {
    expect(businessPartnerPortalRoundAmount(-1.005)).toBe(-1.01);
    expect(businessPartnerPortalRoundAmount(-2.5, 0)).toBe(-3);
  });

  it('honours another scale', () => {
    expect(businessPartnerPortalRoundAmount(21.456, 1)).toBe(21.5);
  });
});
