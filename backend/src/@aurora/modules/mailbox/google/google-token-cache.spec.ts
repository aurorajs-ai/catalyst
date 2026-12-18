import { createPublicKey, createVerify, generateKeyPairSync } from 'node:crypto';

import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { GoogleTokenCache } from './google-token-cache.js';

const { privateKey: PRIVATE_KEY } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const { privateKey: OTHER_KEY } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const identity = {
  clientEmail: 'reader@acme-project.iam.gserviceaccount.example',
  privateKey: PRIVATE_KEY,
  address: 'invoices@acme.example',
};

const NOW = new Date('2026-01-01T00:00:00Z');

function tokenResponse(accessToken: string, expiresIn = 3600): Response {
  return new Response(JSON.stringify({ access_token: accessToken, expires_in: expiresIn }), {
    status: 200,
  });
}

function decodeSegment(segment: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
}

async function failureOf(action: () => Promise<unknown>): Promise<MailboxReaderError> {
  try {
    await action();
  } catch (error) {
    if (error instanceof MailboxReaderError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected the call to reject with a MailboxReaderError');
}

describe('GoogleTokenCache', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let cache: GoogleTokenCache;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('The global fetch must not be used');
      }),
    );
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    cache = new GoogleTokenCache(fetchMock as never);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('posts a signed assertion for the mailbox address with the Gmail scope to the token endpoint only', async () => {
    fetchMock.mockResolvedValueOnce(tokenResponse('token-1'));

    const token = await cache.getToken(identity);

    expect(token).toBe('token-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://oauth2.googleapis.com/token');
    expect(init.method).toBe('POST');
    expect(init.redirect).toBe('manual');
    const form = new URLSearchParams(init.body);
    expect(form.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer');

    const [header, claims, signature] = (form.get('assertion') ?? '').split('.');
    expect(decodeSegment(header)).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(decodeSegment(claims)).toEqual({
      iss: identity.clientEmail,
      sub: identity.address,
      scope: 'https://mail.google.com/',
      aud: 'https://oauth2.googleapis.com/token',
      iat: NOW.getTime() / 1000,
      exp: NOW.getTime() / 1000 + 3600,
    });
    const verifier = createVerify('RSA-SHA256').update(`${header}.${claims}`);
    expect(verifier.verify(createPublicKey(PRIVATE_KEY), Buffer.from(signature, 'base64url'))).toBe(
      true,
    );
  });

  it('sends a single request for two calls with the same account, key and address', async () => {
    fetchMock.mockResolvedValue(tokenResponse('token-1'));

    const first = await cache.getToken(identity);
    const second = await cache.getToken({ ...identity });

    expect([first, second]).toEqual(['token-1', 'token-1']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('requests a new token 60 seconds before the cached one expires', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse('token-1', 3600))
      .mockResolvedValueOnce(tokenResponse('token-2', 3600));

    await cache.getToken(identity);
    vi.setSystemTime(new Date(NOW.getTime() + (3600 - 61) * 1000));
    expect(await cache.getToken(identity)).toBe('token-1');
    vi.setSystemTime(new Date(NOW.getTime() + (3600 - 59) * 1000));
    expect(await cache.getToken(identity)).toBe('token-2');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['another address', { address: 'other@acme.example' }],
    ['another service account', { clientEmail: 'other@acme-project.iam.gserviceaccount.example' }],
    ['another key', { privateKey: OTHER_KEY }],
  ])('does not reuse a token for %s', async (_label, override) => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse('token-1'))
      .mockResolvedValueOnce(tokenResponse('token-2'));

    await cache.getToken(identity);
    const other = await cache.getToken({ ...identity, ...override });

    expect(other).toBe('token-2');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([400, 401, 403])(
    'maps a refused assertion (HTTP %i) to invalid credentials without echoing key or token',
    async (status) => {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'invalid_grant', error_description: PRIVATE_KEY }), {
          status,
        }),
      );

      const error = await failureOf(() => cache.getToken(identity));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
      expect(error.message).not.toContain('PRIVATE KEY');
      expect(error.message).not.toContain(identity.clientEmail);
    },
  );

  it('does not cache a refusal', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('{}', { status: 400 }))
      .mockResolvedValueOnce(tokenResponse('token-1'));

    await failureOf(() => cache.getToken(identity));

    await expect(cache.getToken(identity)).resolves.toBe('token-1');
  });

  it.each([500, 503])('maps HTTP %i to provider unavailable', async (status) => {
    fetchMock.mockResolvedValueOnce(new Response('', { status }));

    const error = await failureOf(() => cache.getToken(identity));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
  });

  it('maps a network failure to provider unavailable without echoing the cause', async () => {
    fetchMock.mockRejectedValueOnce(new Error('connect ECONNREFUSED token-SENTINEL'));

    const error = await failureOf(() => cache.getToken(identity));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
    expect(error.message).not.toContain('SENTINEL');
    expect(error.cause).toBeUndefined();
  });

  it('maps an answer without an access token to an unexpected response', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ nope: true }), { status: 200 }));

    const error = await failureOf(() => cache.getToken(identity));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
  });
});
