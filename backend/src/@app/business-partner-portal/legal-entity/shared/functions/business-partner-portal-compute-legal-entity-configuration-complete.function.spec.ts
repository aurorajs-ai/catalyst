// Pure function test — no DI, no decorators. Covers BR-BPP-LEGAL-ENTITY-003:
// isConfigurationComplete is true iff externalId, mailboxProvider, mailboxAddress
// and mailboxCredentials are all present.
import { businessPartnerPortalComputeLegalEntityConfigurationComplete } from './business-partner-portal-compute-legal-entity-configuration-complete.function.js';

describe('businessPartnerPortalComputeLegalEntityConfigurationComplete', () => {
  it('returns true when externalId, mailboxProvider, mailboxAddress and mailboxCredentials are all present', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(true);
  });

  it('returns false when externalId is missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: null,
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(false);
  });

  it('returns false when mailboxProvider is missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '1000',
        mailboxProvider: null,
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(false);
  });

  it('returns false when mailboxAddress is missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: undefined,
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(false);
  });

  it('returns false when mailboxCredentials is missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: null,
      }),
    ).toBe(false);
  });

  it('treats an empty string as absent — would falsely report complete otherwise', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: '',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    ).toBe(false);
  });

  it('returns false when all four are missing', () => {
    expect(
      businessPartnerPortalComputeLegalEntityConfigurationComplete({
        externalId: null,
        mailboxProvider: null,
        mailboxAddress: null,
        mailboxCredentials: null,
      }),
    ).toBe(false);
  });
});
