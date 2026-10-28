import { generateKeyPairSync } from 'node:crypto';

import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../../mailbox-reader.error.js';
import {
  MAILBOX_OUTBOUND_PROVIDER,
  MailboxOutboundConnection,
} from '../../mailbox-reader.types.js';
import { googleOutboundDescriptor } from './google-outbound-descriptor.js';

const { privateKey: PRIVATE_KEY } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const ADDRESS = 'invoices@acme.example';
const SECRET = {
  clientEmail: 'sender@acme-project.iam.gserviceaccount.example',
  privateKey: PRIVATE_KEY,
};

function connectionOf(
  overrides: Record<string, unknown> = {},
  address = ADDRESS,
): MailboxOutboundConnection {
  return {
    address,
    provider: MAILBOX_OUTBOUND_PROVIDER.GOOGLE,
    secret: JSON.stringify({ ...SECRET, ...overrides }),
  };
}

function failureOf(action: () => unknown): MailboxReaderError {
  try {
    action();
  } catch (error) {
    if (error instanceof MailboxReaderError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected the call to throw a MailboxReaderError');
}

describe('googleOutboundDescriptor', () => {
  it('connects to smtp.gmail.com:465 over implicit TLS authenticating as the mailbox through the service account', () => {
    expect(googleOutboundDescriptor.createTransport(connectionOf())).toEqual({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        type: 'OAuth2',
        user: ADDRESS,
        serviceClient: SECRET.clientEmail,
        privateKey: PRIVATE_KEY,
      },
      tls: { rejectUnauthorized: true },
      logger: false,
      debug: false,
    });
  });

  it('accepts no password: a password in the secret never reaches the transport', () => {
    const transport = googleOutboundDescriptor.createTransport(
      connectionOf({ password: 'password-SENTINEL', pass: 'password-SENTINEL' }),
    );

    expect(JSON.stringify(transport)).not.toContain('SENTINEL');
  });

  it('rejects a secret without privateKey naming it, before building any transport', () => {
    const error = failureOf(() =>
      googleOutboundDescriptor.createTransport(
        connectionOf({ privateKey: undefined, password: 'password-SENTINEL' }),
      ),
    );

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).toContain('"privateKey"');
    expect(error.message).not.toContain('SENTINEL');
  });

  it('rejects a privateKey that is not a PEM private key without echoing it', () => {
    const error = failureOf(() =>
      googleOutboundDescriptor.createTransport(connectionOf({ privateKey: 'not-a-key-SENTINEL' })),
    );

    expect(error.message).toContain('"privateKey"');
    expect(error.message).not.toContain('SENTINEL');
  });

  it('rejects an address that is not a single e-mail address', () => {
    const error = failureOf(() =>
      googleOutboundDescriptor.createTransport(connectionOf({}, 'a@b.example, c@d.example')),
    );

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
  });

  it('publishes the service-account parser and a template the parser rejects unedited', () => {
    expect(() => googleOutboundDescriptor.parse(JSON.stringify(SECRET))).not.toThrow();
    expect(Object.keys(JSON.parse(googleOutboundDescriptor.template)).sort()).toEqual([
      'clientEmail',
      'privateKey',
    ]);
    expect(() => googleOutboundDescriptor.parse(googleOutboundDescriptor.template)).toThrow(
      MailboxReaderError,
    );
  });
});
