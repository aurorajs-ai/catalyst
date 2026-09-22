// Pure function test — no DI, no decorators. Covers BR-BPP-LEGAL-ENTITY-001:
// isConfigurationComplete is true iff externalId, mailboxAddress and
// mailboxCredentials are all present.
import { businessPartnerPortalComputeLegalEntityConfigurationComplete } from './business-partner-portal-compute-legal-entity-configuration-complete.function.js';

describe('businessPartnerPortalComputeLegalEntityConfigurationComplete', () => {
  it('returns true when externalId, mailboxAddress and mailboxCredentials are all present', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '1000',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(true);
  });

  it('returns false when externalId is missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: null,
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(false);
  });

  it('returns false when mailboxAddress is missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '1000',
        mailboxAddress: undefined,
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(false);
  });

  it('returns false when mailboxCredentials is missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '1000',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: null,
      }),
    ).toBe(false);
  });

  it('treats an empty string as absent — would falsely report complete otherwise', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(false);
  });

  it('returns false when all three are missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: null,
        mailboxAddress: null,
        mailboxCredentials: null,
      }),
    ).toBe(false);
  });
});
