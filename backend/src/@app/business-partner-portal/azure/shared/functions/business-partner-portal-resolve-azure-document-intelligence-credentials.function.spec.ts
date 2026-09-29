import { businessPartnerPortalResolveAzureDocumentIntelligenceCredentials } from './business-partner-portal-resolve-azure-document-intelligence-credentials.function.js';

const ENDPOINT_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT';
const KEY_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_KEY';

const FICTITIOUS_ENDPOINT = 'https://fictitious-ocr.example.invalid/';
const FICTITIOUS_KEY = 'fictitious-key-0000';

describe('businessPartnerPortalResolveAzureDocumentIntelligenceCredentials', () => {
  const snapshot = {
    endpoint: process.env[ENDPOINT_ENV_KEY],
    key: process.env[KEY_ENV_KEY],
  };

  const restore = (name: string, value: string | undefined): void => {
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  };

  const messageOf = (call: () => unknown): string => {
    try {
      call();
    } catch (error) {
      return (error as Error).message;
    }
    throw new Error('Expected the call to throw');
  };

  beforeEach(() => {
    process.env[ENDPOINT_ENV_KEY] = FICTITIOUS_ENDPOINT;
    process.env[KEY_ENV_KEY] = FICTITIOUS_KEY;
  });

  afterEach(() => {
    restore(ENDPOINT_ENV_KEY, snapshot.endpoint);
    restore(KEY_ENV_KEY, snapshot.key);
  });

  it('returns the endpoint and the key when both are set', () => {
    expect(businessPartnerPortalResolveAzureDocumentIntelligenceCredentials()).toEqual({
      endpoint: FICTITIOUS_ENDPOINT,
      key: FICTITIOUS_KEY,
    });
  });

  it.each([
    ['missing', undefined],
    ['blank', '   '],
  ])('throws naming the key when it is %s, without leaking the endpoint', (_label, value) => {
    restore(KEY_ENV_KEY, value);

    const message = messageOf(() =>
      businessPartnerPortalResolveAzureDocumentIntelligenceCredentials(),
    );

    expect(message).toContain(KEY_ENV_KEY);
    expect(message).not.toContain(FICTITIOUS_ENDPOINT);
  });

  it.each([
    ['missing', undefined],
    ['blank', '   '],
  ])('throws naming the endpoint when it is %s, without leaking the key', (_label, value) => {
    restore(ENDPOINT_ENV_KEY, value);

    const message = messageOf(() =>
      businessPartnerPortalResolveAzureDocumentIntelligenceCredentials(),
    );

    expect(message).toContain(ENDPOINT_ENV_KEY);
    expect(message).not.toContain(FICTITIOUS_KEY);
  });
});
