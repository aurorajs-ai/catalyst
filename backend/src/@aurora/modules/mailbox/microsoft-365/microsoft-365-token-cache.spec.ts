import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { Microsoft365Connection } from './microsoft-365-connection.js';
import { Microsoft365TokenCache } from './microsoft-365-token-cache.js';

const connection: Microsoft365Connection = {
  address: 'invoices@acme.example',
  tenantId: 'contoso.onmicrosoft.com',
  clientId: '11111111-2222-3333-4444-555555555555',
  clientSecret: 'secret-one',
};

function tokenResponse(accessToken: string, expiresIn = 3600): Response {
  return new Response(JSON.stringify({ access_token: accessToken, expires_in: expiresIn }), {
    status: 200,
  });
}

describe('Microsoft365TokenCache', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let cache: Microsoft365TokenCache;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('The global fetch must not be used');
      }),
    );
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    cache = new Microsoft365TokenCache(fetchMock as never);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('requests a client-credentials token from the tenant endpoint', async () => {
    fetchMock.mockResolvedValueOnce(tokenResponse('token-1'));

    const token = await cache.getToken(connection);

    expect(token).toBe('token-1');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://login.microsoftonline.com/contoso.onmicrosoft.com/oauth2/v2.0/token');
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    const form = new URLSearchParams(init.body);
    expect(form.get('grant_type')).toBe('client_credentials');
    expect(form.get('client_id')).toBe(connection.clientId);
    expect(form.get('client_secret')).toBe('secret-one');
    expect(form.get('scope')).toBe('https://graph.microsoft.com/.default');
  });

  it('sends a single request for two calls with the same tenant, client and secret', async () => {
    fetchMock.mockResolvedValue(tokenResponse('token-1'));

    const otherMailbox: Microsoft365Connection = { ...connection, address: 'other@acme.example' };

    const first = await cache.getToken(connection);
    const second = await cache.getToken(otherMailbox);

    expect(first).toBe('token-1');
    expect(second).toBe('token-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not reuse a token for the same client with a different secret', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse('token-1'))
      .mockResolvedValueOnce(tokenResponse('token-2'));

    await cache.getToken(connection);
    const other = await cache.getToken({ ...connection, clientSecret: 'secret-two' });

    expect(other).toBe('token-2');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new URLSearchParams(fetchMock.mock.calls[1][1].body).get('client_secret')).toBe(
      'secret-two',
    );
  });

  it('does not reuse a token across tenants or clients', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(tokenResponse('token')));

    await cache.getToken(connection);
    await cache.getToken({ ...connection, tenantId: 'fabrikam.onmicrosoft.com' });
    await cache.getToken({ ...connection, clientId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' });

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('repeats the token request after a 503 because it is idempotent', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(tokenResponse('token-1'));

    const pending = cache.getToken(connection);
    await vi.runAllTimersAsync();

    expect(await pending).toBe('token-1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('refreshes the token 60 seconds before it expires', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse('token-1', 3600))
      .mockResolvedValueOnce(tokenResponse('token-2', 3600));

    await cache.getToken(connection);
    vi.advanceTimersByTime(3540 * 1000 - 1);
    expect(await cache.getToken(connection)).toBe('token-1');
    vi.advanceTimersByTime(1);
    expect(await cache.getToken(connection)).toBe('token-2');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('maps a rejected client to INVALID_CREDENTIALS and caches nothing', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('{"error":"invalid_client"}', { status: 401 }))
      .mockResolvedValueOnce(new Response('{"error":"invalid_request"}', { status: 400 }))
      .mockResolvedValueOnce(tokenResponse('token-ok'));

    for (let attempt = 0; attempt < 2; attempt++) {
      const error = await cache.getToken(connection).catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(MailboxReaderError);
      expect((error as MailboxReaderError).code).toBe(
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
      );
    }

    expect(await cache.getToken(connection)).toBe('token-ok');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('keeps the secret out of the rejection error', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"error":"invalid_client"}', { status: 401 }));

    const error = (await cache.getToken(connection).catch((caught: unknown) => caught)) as Error;

    expect(error.message).not.toContain('secret-one');
    expect(JSON.stringify(Object.entries(error))).not.toContain('secret-one');
  });

  it('rejects a success answer without a usable token as UNEXPECTED_RESPONSE', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"unexpected":true}', { status: 200 }));

    const error = (await cache
      .getToken(connection)
      .catch((caught: unknown) => caught)) as MailboxReaderError;

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects an unparseable success body as UNEXPECTED_RESPONSE', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 200 }));

    const error = (await cache
      .getToken(connection)
      .catch((caught: unknown) => caught)) as MailboxReaderError;

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
  });

  it.each([
    ['TimeoutError', () => new DOMException('timed out', 'TimeoutError')],
    ['AbortError', () => new DOMException('aborted', 'AbortError')],
    ['stream TypeError', () => new TypeError('terminated')],
  ])(
    'maps a %s while reading the token body to PROVIDER_UNAVAILABLE without a cause',
    async (_name, makeError) => {
      const response = tokenResponse('token-1');
      response.json = () => Promise.reject(makeError());
      fetchMock.mockResolvedValueOnce(response);

      const error = (await cache
        .getToken(connection)
        .catch((caught: unknown) => caught)) as MailboxReaderError;

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
      expect(error.cause).toBeUndefined();
    },
  );

  it('requests a new token after the entry is evicted', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse('token-1'))
      .mockResolvedValueOnce(tokenResponse('token-2'));

    await cache.getToken(connection);
    cache.evict(connection);

    expect(await cache.getToken(connection)).toBe('token-2');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('evicts only the entry of the given secret', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(tokenResponse('token')));
    const other = { ...connection, clientSecret: 'secret-two' };
    await cache.getToken(connection);
    await cache.getToken(other);

    cache.evict(connection);
    await cache.getToken(other);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
