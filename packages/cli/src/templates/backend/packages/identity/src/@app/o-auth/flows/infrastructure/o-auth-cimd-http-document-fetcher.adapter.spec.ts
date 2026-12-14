import { ConfigService } from '@nestjs/config';
import { OAuthCimdDocumentRefusedError } from '../domain/errors/index.js';
import { OAuthCimdHttpDocumentFetcherAdapter } from './o-auth-cimd-http-document-fetcher.adapter.js';

const URL_OK = 'https://client.example/metadata.json';

const buildAdapter = (allowedHosts: string | undefined) =>
  new OAuthCimdHttpDocumentFetcherAdapter({
    get: (key: string) => (key === 'OAUTH_CIMD_ALLOWED_HOSTS' ? allowedHosts : undefined),
  } as unknown as ConfigService);

const jsonResponse = (body: string, init: ResponseInit = {}) =>
  new Response(body, { status: 200, headers: { 'content-type': 'application/json' }, ...init });

describe('OAuthCimdHttpDocumentFetcherAdapter', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('returns the parsed document of an allow-listed host and never follows redirects', async () => {
    fetchMock.mockResolvedValue(jsonResponse('{"client_id":"' + URL_OK + '"}'));

    const document = await buildAdapter('other.example, Client.Example').fetch(URL_OK);

    expect(document).toEqual({ client_id: URL_OK });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(URL_OK);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: 'manual' });
  });

  it.each([
    ['a host outside the allow-list', 'https://evil.example/meta', 'client.example'],
    ['an empty allow-list', URL_OK, ''],
    ['an undeclared allow-list', URL_OK, undefined],
  ])('refuses %s without any outbound request', async (_label, url, allowed) => {
    await expect(buildAdapter(allowed).fetch(url)).rejects.toBeInstanceOf(
      OAuthCimdDocumentRefusedError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a non-https URL without any outbound request', async () => {
    await expect(
      buildAdapter('client.example').fetch('http://client.example/metadata.json'),
    ).rejects.toBeInstanceOf(OAuthCimdDocumentRefusedError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([500, 302, 404])('refuses an HTTP %i answer', async (status) => {
    fetchMock.mockResolvedValue(new Response('{}', { status }));

    await expect(buildAdapter('client.example').fetch(URL_OK)).rejects.toBeInstanceOf(
      OAuthCimdDocumentRefusedError,
    );
  });

  it('refuses a body over 5 KB, even when the server sends no content-length', async () => {
    fetchMock.mockResolvedValue(jsonResponse(JSON.stringify({ pad: 'x'.repeat(6 * 1024) })));

    await expect(buildAdapter('client.example').fetch(URL_OK)).rejects.toBeInstanceOf(
      OAuthCimdDocumentRefusedError,
    );
  });

  it('accepts a body just under 5 KB', async () => {
    const body = JSON.stringify({ pad: 'x'.repeat(4 * 1024) });
    fetchMock.mockResolvedValue(jsonResponse(body));

    await expect(buildAdapter('client.example').fetch(URL_OK)).resolves.toMatchObject({});
  });

  it.each([['not json'], ['[1,2]'], ['"text"'], ['null']])(
    'refuses a body that is not a JSON object: %s',
    async (body) => {
      fetchMock.mockResolvedValue(jsonResponse(body));

      await expect(buildAdapter('client.example').fetch(URL_OK)).rejects.toBeInstanceOf(
        OAuthCimdDocumentRefusedError,
      );
    },
  );

  it('refuses a transport failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(buildAdapter('client.example').fetch(URL_OK)).rejects.toBeInstanceOf(
      OAuthCimdDocumentRefusedError,
    );
  });

  it('aborts and refuses when the host does not answer within 5 seconds', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );

    const outcome = expect(buildAdapter('client.example').fetch(URL_OK)).rejects.toBeInstanceOf(
      OAuthCimdDocumentRefusedError,
    );
    await vi.advanceTimersByTimeAsync(5000);
    await outcome;
  });
});
