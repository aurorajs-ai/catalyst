import { generateKeyPairSync } from 'node:crypto';

import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MAILBOX_PROVIDER } from '../mailbox-reader.types.js';
import { parseGoogleConnection, parseGoogleSecret } from './google-connection.js';
import { googleInboundDescriptor } from './google-descriptor.js';

const { privateKey: PRIVATE_KEY } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const ADDRESS = 'invoices@acme.example';
const CLIENT_EMAIL = 'reader@acme-project.iam.gserviceaccount.example';

const VALID_SECRET = { clientEmail: CLIENT_EMAIL, privateKey: PRIVATE_KEY };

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

describe('parseGoogleSecret', () => {
  it('returns the validated service account', () => {
    expect(parseGoogleSecret(JSON.stringify(VALID_SECRET))).toEqual(VALID_SECRET);
  });

  it('drops unknown keys', () => {
    const parsed = parseGoogleSecret(JSON.stringify({ ...VALID_SECRET, extra: 'x' }));

    expect(Object.keys(parsed).sort()).toEqual(['clientEmail', 'privateKey']);
  });

  it('rejects a secret without privateKey naming the field and sending nothing', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const error = failureOf(() => parseGoogleSecret(JSON.stringify({ clientEmail: CLIENT_EMAIL })));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).toContain('"privateKey"');
    expect(error.message).not.toContain(CLIENT_EMAIL);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('rejects a clientEmail that is not an e-mail address without echoing it', () => {
    const error = failureOf(() =>
      parseGoogleSecret(JSON.stringify({ ...VALID_SECRET, clientEmail: 'not-an-email-SENTINEL' })),
    );

    expect(error.message).toContain('"clientEmail"');
    expect(error.message).not.toContain('not-an-email-SENTINEL');
  });

  it('rejects a privateKey that is not a PEM private key without echoing any part of it', () => {
    const error = failureOf(() =>
      parseGoogleSecret(
        JSON.stringify({ ...VALID_SECRET, privateKey: '-----BEGIN PRIVATE KEY-----\nSENTINEL' }),
      ),
    );

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).toContain('"privateKey"');
    expect(error.message).not.toContain('SENTINEL');
  });

  it('rejects a PEM public key given as privateKey', () => {
    const { publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    const error = failureOf(() =>
      parseGoogleSecret(JSON.stringify({ ...VALID_SECRET, privateKey: publicKey })),
    );

    expect(error.message).toContain('"privateKey"');
  });

  it('rejects a secret that is not JSON without quoting it', () => {
    const error = failureOf(() => parseGoogleSecret('{clientEmail: SENTINEL'));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).not.toContain('SENTINEL');
  });
});

describe('parseGoogleConnection', () => {
  it('adds the mailbox address to the validated secret', () => {
    expect(
      parseGoogleConnection({
        address: ADDRESS,
        provider: MAILBOX_PROVIDER.GOOGLE,
        secret: JSON.stringify(VALID_SECRET),
      }),
    ).toEqual({ address: ADDRESS, ...VALID_SECRET });
  });

  it('rejects an address that is not a single e-mail address before reading the secret', () => {
    const error = failureOf(() =>
      parseGoogleConnection({
        address: 'a@b.example, c@d.example',
        provider: MAILBOX_PROVIDER.GOOGLE,
        secret: JSON.stringify(VALID_SECRET),
      }),
    );

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
  });
});

describe('googleInboundDescriptor', () => {
  it('accepts a valid secret', () => {
    expect(() => googleInboundDescriptor.parse(JSON.stringify(VALID_SECRET))).not.toThrow();
  });

  it('publishes a template with exactly the fields the parser reads', () => {
    expect(Object.keys(JSON.parse(googleInboundDescriptor.template)).sort()).toEqual([
      'clientEmail',
      'privateKey',
    ]);
  });

  it('publishes a template whose unedited content is rejected by the parser', () => {
    const error = failureOf(() => googleInboundDescriptor.parse(googleInboundDescriptor.template));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
  });
});
