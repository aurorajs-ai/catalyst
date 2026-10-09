import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MAILBOX_PROVIDER } from '../mailbox-reader.types.js';
import { parseMicrosoft365Connection } from './microsoft-365-connection.js';

const GUID = '11111111-2222-3333-4444-555555555555';
const OTHER_GUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const ADDRESS = 'invoices@acme.example';

function secretOf(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    tenantId: GUID,
    clientId: OTHER_GUID,
    clientSecret: 'client-secret-value',
    ...overrides,
  });
}

function codeOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    if (error instanceof MailboxReaderError) {
      return error.code;
    }
    throw error;
  }
  throw new Error('Expected the call to throw a MailboxReaderError');
}

describe('parseMicrosoft365Connection', () => {
  it('accepts a GUID tenant', () => {
    expect(
      parseMicrosoft365Connection({
        address: ADDRESS,
        provider: MAILBOX_PROVIDER.MICROSOFT_365,
        secret: secretOf(),
      }),
    ).toEqual({
      address: ADDRESS,
      tenantId: GUID,
      clientId: OTHER_GUID,
      clientSecret: 'client-secret-value',
    });
  });

  it('accepts a domain-name tenant', () => {
    const parsed = parseMicrosoft365Connection({
      address: ADDRESS,
      provider: MAILBOX_PROVIDER.MICROSOFT_365,
      secret: secretOf({ tenantId: 'contoso.onmicrosoft.com' }),
    });

    expect(parsed.tenantId).toBe('contoso.onmicrosoft.com');
  });

  it('rejects a secret that is not JSON as INVALID_CREDENTIALS', () => {
    expect(
      codeOf(() =>
        parseMicrosoft365Connection({
          address: ADDRESS,
          provider: MAILBOX_PROVIDER.MICROSOFT_365,
          secret: 'not json',
        }),
      ),
    ).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
  });

  it('rejects a secret whose JSON is not an object as INVALID_CREDENTIALS', () => {
    expect(
      codeOf(() =>
        parseMicrosoft365Connection({
          address: ADDRESS,
          provider: MAILBOX_PROVIDER.MICROSOFT_365,
          secret: 'null',
        }),
      ),
    ).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
  });

  it.each(['tenantId', 'clientId', 'clientSecret'])(
    'rejects a secret missing %s as INVALID_CREDENTIALS',
    (field) => {
      expect(
        codeOf(() =>
          parseMicrosoft365Connection({
            address: ADDRESS,
            provider: MAILBOX_PROVIDER.MICROSOFT_365,
            secret: secretOf({ [field]: undefined }),
          }),
        ),
      ).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    },
  );

  it.each(['tenantId', 'clientId', 'clientSecret'])(
    'rejects an empty or non-string %s as INVALID_CREDENTIALS',
    (field) => {
      expect(
        codeOf(() =>
          parseMicrosoft365Connection({
            address: ADDRESS,
            provider: MAILBOX_PROVIDER.MICROSOFT_365,
            secret: secretOf({ [field]: '' }),
          }),
        ),
      ).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
      expect(
        codeOf(() =>
          parseMicrosoft365Connection({
            address: ADDRESS,
            provider: MAILBOX_PROVIDER.MICROSOFT_365,
            secret: secretOf({ [field]: 42 }),
          }),
        ),
      ).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    },
  );

  it.each(['not a tenant', 'evil/../tenant', 'tenant?x=1', 'localhost', 'a.b/c'])(
    'rejects the tenant %j, neither a GUID nor a domain name',
    (tenantId) => {
      expect(
        codeOf(() =>
          parseMicrosoft365Connection({
            address: ADDRESS,
            provider: MAILBOX_PROVIDER.MICROSOFT_365,
            secret: secretOf({ tenantId }),
          }),
        ),
      ).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    },
  );

  it('rejects a client id that is not a GUID', () => {
    expect(
      codeOf(() =>
        parseMicrosoft365Connection({
          address: ADDRESS,
          provider: MAILBOX_PROVIDER.MICROSOFT_365,
          secret: secretOf({ clientId: 'my-app' }),
        }),
      ),
    ).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
  });

  it.each([
    'a/b@acme.example',
    'a?x=1@acme.example',
    'a#b@acme.example',
    'a%2Fb@acme.example',
    'a\\b@acme.example',
    'a b@acme.example',
    'a@acme.example b',
    'a@b@acme.example',
    'no-at-sign',
    '@acme.example',
    'a@',
    '',
  ])('rejects the address %j as MAILBOX_UNREACHABLE', (address) => {
    expect(
      codeOf(() =>
        parseMicrosoft365Connection({
          address,
          provider: MAILBOX_PROVIDER.MICROSOFT_365,
          secret: secretOf(),
        }),
      ),
    ).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
  });

  it.each(["o'neill@contoso.com", 'a&b=c@contoso.com'])(
    'accepts the address %j, whose characters are encoded when interpolated',
    (address) => {
      expect(
        parseMicrosoft365Connection({
          address,
          provider: MAILBOX_PROVIDER.MICROSOFT_365,
          secret: secretOf(),
        }).address,
      ).toBe(address);
    },
  );

  it('never echoes the client secret in a validation error', () => {
    try {
      parseMicrosoft365Connection({
        address: ADDRESS,
        provider: MAILBOX_PROVIDER.MICROSOFT_365,
        secret: secretOf({ tenantId: 'bad tenant', clientSecret: 'super-secret-xyz' }),
      });
    } catch (error) {
      expect(String((error as Error).message)).not.toContain('super-secret-xyz');
      return;
    }
    throw new Error('Expected a throw');
  });
});
