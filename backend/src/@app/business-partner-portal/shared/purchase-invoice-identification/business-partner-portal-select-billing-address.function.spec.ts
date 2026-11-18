import { describe, expect, it } from 'vitest';
import { businessPartnerPortalSelectBillingAddress } from './business-partner-portal-select-billing-address.function.js';

describe('businessPartnerPortalSelectBillingAddress', () => {
  it('picks the primary address even when it comes later', () => {
    const addresses = [
      { id: 'a', isPrimary: false },
      { id: 'b', isPrimary: true },
    ];

    expect(businessPartnerPortalSelectBillingAddress(addresses)?.id).toBe('b');
  });

  it('picks the first one (input is ordered by rowId) when none is primary', () => {
    const addresses = [
      { id: 'a', isPrimary: false },
      { id: 'b', isPrimary: false },
    ];

    expect(businessPartnerPortalSelectBillingAddress(addresses)?.id).toBe('a');
  });

  it('returns undefined without addresses', () => {
    expect(businessPartnerPortalSelectBillingAddress([])).toBeUndefined();
  });
});
