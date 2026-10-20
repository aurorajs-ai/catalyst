import { Logger } from '@nestjs/common';
import type { Iag7BtpInvoiceDto } from '../shared/types/index.js';
import { Iag7BtpClientError } from './iag7-btp-client.error.js';
import { Iag7BtpClient } from './iag7-btp.client.js';

describe('Iag7BtpClient', () => {
  const ENV = {
    IAG7_BTP_INVOICE_URL: 'https://btp.example.invalid/travel/invoice',
    IAG7_BTP_TOKEN_URL: 'https://auth.example.invalid/oauth/token',
    IAG7_BTP_CLIENT_ID: 'sb-client-id-0000',
    IAG7_BTP_CLIENT_SECRET: 'fictitious-secret-0000',
  };
  const TOKEN = 'fictitious-access-token-0000';
  const invoice = { internalId: 'inv-1', reference: 'F-1' } as Iag7BtpInvoiceDto;

  const fetchMock = vi.fn();
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  const tokenResponse = () => json({ access_token: TOKEN, token_type: 'bearer', expires_in: 3599 });
  const btpResponse = (body: unknown, status = 200) => json(body, status);

  /** The token call answers once, then the invoice call answers with `answer`. */
  const answer = (invoiceAnswer: Response | Error, tokenAnswer: Response = tokenResponse()) => {
    fetchMock.mockResolvedValueOnce(tokenAnswer);
    if (invoiceAnswer instanceof Error) fetchMock.mockRejectedValueOnce(invoiceAnswer);
    else fetchMock.mockResolvedValueOnce(invoiceAnswer);
  };
  const failureOf = async (client: Iag7BtpClient): Promise<Iag7BtpClientError> => {
    const failure = await client.sendInvoice(invoice).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(Iag7BtpClientError);

    return failure as Iag7BtpClientError;
  };

  let client: Iag7BtpClient;

  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockReset();
    // Every failure logs one line: the noise is silenced here, and the log test below captures it.
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', fetchMock);
    for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value);
    client = new Iag7BtpClient();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  describe('configuration', () => {
    it('fails at construction, naming the missing variable, when one is absent', () => {
      vi.stubEnv('IAG7_BTP_CLIENT_SECRET', '');

      expect(() => new Iag7BtpClient()).toThrow('IAG7_BTP_CLIENT_SECRET');
    });
  });

  describe('the token request', () => {
    it('is a POST to the token URL with Basic authentication and the client-credentials form body', async () => {
      answer(btpResponse({ content: ['btp-id-1'], lstMessage: null }));

      await client.sendInvoice(invoice);

      const [url, init] = fetchMock.mock.calls[0]!;
      expect(url).toBe(ENV.IAG7_BTP_TOKEN_URL);
      expect(init.method).toBe('POST');
      expect(init.headers.Authorization).toBe(
        `Basic ${Buffer.from(`${ENV.IAG7_BTP_CLIENT_ID}:${ENV.IAG7_BTP_CLIENT_SECRET}`).toString('base64')}`,
      );
      expect(init.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
      expect(init.body).toBe('grant_type=client_credentials&response_type=token');
    });

    it('is made once per send, before the invoice call: two sends make two token requests', async () => {
      answer(btpResponse({ content: ['btp-id-1'], lstMessage: null }));
      answer(btpResponse({ content: ['btp-id-2'], lstMessage: null }));

      await client.sendInvoice(invoice);
      await client.sendInvoice(invoice);

      expect(fetchMock.mock.calls.map(([url]) => url)).toStrictEqual([
        ENV.IAG7_BTP_TOKEN_URL,
        ENV.IAG7_BTP_INVOICE_URL,
        ENV.IAG7_BTP_TOKEN_URL,
        ENV.IAG7_BTP_INVOICE_URL,
      ]);
    });
  });

  describe('the invoice call', () => {
    it('is a bearer JSON POST whose body is an array holding the invoice', async () => {
      answer(btpResponse({ content: ['btp-id-1'], lstMessage: null }));

      await client.sendInvoice(invoice);

      const [url, init] = fetchMock.mock.calls[1]!;
      expect(url).toBe(ENV.IAG7_BTP_INVOICE_URL);
      expect(init.method).toBe('POST');
      expect(init.headers.Authorization).toBe(`Bearer ${TOKEN}`);
      expect(init.headers['Content-Type']).toBe('application/json');
      expect(JSON.parse(init.body)).toStrictEqual([invoice]);
    });

    it('gives each request its own timeout signal', async () => {
      const timeout = vi.spyOn(AbortSignal, 'timeout');
      answer(btpResponse({ content: ['btp-id-1'], lstMessage: null }));

      await client.sendInvoice(invoice);

      expect(timeout).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[0]![1].signal).toBe(timeout.mock.results[0]!.value);
      expect(fetchMock.mock.calls[1]![1].signal).toBe(timeout.mock.results[1]!.value);
    });
  });

  describe('a confirmed send', () => {
    it.each([
      ['null', null],
      ['an empty list', []],
    ])('returns the BTP id when lstMessage is %s', async (_name, lstMessage) => {
      answer(btpResponse({ content: ['btp-id-1'], lstMessage }));

      await expect(client.sendInvoice(invoice)).resolves.toStrictEqual({
        id: 'btp-id-1',
        messages: [],
      });
    });

    it('returns the non-error messages, S, I and W, with the id', async () => {
      const lstMessage = [
        { messageType: 'S', message: 'Saved' },
        { messageType: 'I', message: 'FYI' },
        { messageType: 'W', message: 'Check the address' },
      ];
      answer(btpResponse({ content: ['btp-id-1'], lstMessage }));

      await expect(client.sendInvoice(invoice)).resolves.toStrictEqual({
        id: 'btp-id-1',
        messages: lstMessage,
      });
    });
  });

  describe('classification of a failure', () => {
    it('is TRANSPORT for a network error', async () => {
      answer(new TypeError('fetch failed'));

      expect(await failureOf(client)).toMatchObject({ kind: 'TRANSPORT', isRetryable: true });
    });

    it('is TRANSPORT for a timeout', async () => {
      answer(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));

      expect(await failureOf(client)).toMatchObject({ kind: 'TRANSPORT' });
    });

    it('is TRANSPORT when the token request fails at the network level, and the invoice is never called', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

      expect(await failureOf(client)).toMatchObject({ kind: 'TRANSPORT' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it.each([400, 401, 403, 500, 503])(
      'is TRANSPORT, with the status, when the token endpoint answers HTTP %i, and the invoice is never called',
      async (status) => {
        fetchMock.mockResolvedValueOnce(json({ error: 'nope' }, status));

        expect(await failureOf(client)).toMatchObject({ kind: 'TRANSPORT', httpStatus: status });
        expect(fetchMock).toHaveBeenCalledTimes(1);
      },
    );

    it('is TRANSPORT when the token endpoint answers 200 without an access token', async () => {
      fetchMock.mockResolvedValueOnce(json({ token_type: 'bearer' }));

      expect(await failureOf(client)).toMatchObject({ kind: 'TRANSPORT' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it.each([401, 500, 502, 503])(
      'is TRANSPORT, with the status, when the invoice endpoint answers HTTP %i',
      async (status) => {
        answer(btpResponse({ message: 'x' }, status));

        expect(await failureOf(client)).toMatchObject({
          kind: 'TRANSPORT',
          httpStatus: status,
          isRetryable: true,
        });
      },
    );

    it.each([400, 403, 404, 422])(
      'is REJECTED, with the status, when the invoice endpoint answers HTTP %i',
      async (status) => {
        answer(btpResponse({ message: 'x' }, status));

        expect(await failureOf(client)).toMatchObject({
          kind: 'REJECTED',
          httpStatus: status,
          isRetryable: false,
        });
      },
    );

    it('is REJECTED, with the messages, when a 200 carries an E message, even if it also carries an id', async () => {
      const lstMessage = [
        { messageType: 'W', message: 'Careful' },
        { messageType: 'E', message: 'Supplier does not exist' },
      ];
      answer(btpResponse({ content: ['btp-id-1'], lstMessage }));

      expect(await failureOf(client)).toMatchObject({
        kind: 'REJECTED',
        httpStatus: 200,
        messages: lstMessage,
      });
    });

    it.each([
      ['an empty content', { content: [], lstMessage: null }],
      ['a null content', { content: null, lstMessage: null }],
      ['no content', { lstMessage: null }],
      ['a blank id', { content: ['  '], lstMessage: null }],
      ['a non-string id', { content: [42], lstMessage: null }],
    ])('is REJECTED when a 200 has %s', async (_name, body) => {
      answer(btpResponse(body));

      expect(await failureOf(client)).toMatchObject({ kind: 'REJECTED', httpStatus: 200 });
    });

    it('is REJECTED when a 200 body cannot be parsed', async () => {
      answer(new Response('<html>gateway</html>', { status: 200 }));

      expect(await failureOf(client)).toMatchObject({ kind: 'REJECTED', httpStatus: 200 });
    });
  });

  describe('secrets', () => {
    const secrets = [ENV.IAG7_BTP_CLIENT_SECRET, TOKEN];
    const seen = (failure: Iag7BtpClientError) =>
      JSON.stringify({ message: failure.message, messages: failure.messages, name: failure.name });

    it.each([
      [
        'a network error that echoes the headers',
        () => answer(new TypeError(`fetch failed ${TOKEN}`)),
      ],
      [
        'a rejected token request',
        () => fetchMock.mockResolvedValueOnce(json({ error: TOKEN }, 401)),
      ],
      ['a 401 that echoes the token', () => answer(btpResponse({ echo: TOKEN }, 401))],
      [
        'a 400 that echoes the secret',
        () => answer(btpResponse({ echo: ENV.IAG7_BTP_CLIENT_SECRET }, 400)),
      ],
      [
        'a 200 that cannot be parsed',
        () => answer(new Response(`not json ${TOKEN}`, { status: 200 })),
      ],
    ])(
      'puts neither the client secret nor the token in the failure of %s',
      async (_name, arrange) => {
        arrange();

        const failure = await failureOf(client);

        for (const secret of secrets) {
          expect(seen(failure)).not.toContain(secret);
        }
      },
    );

    it('logs neither the client secret nor the token, only the kind, the status and the host', async () => {
      const logged: string[] = [];
      for (const level of ['error', 'warn', 'log', 'debug', 'verbose'] as const) {
        vi.spyOn(Logger.prototype, level).mockImplementation((message: unknown) => {
          logged.push(typeof message === 'string' ? message : JSON.stringify(message));
        });
      }
      answer(btpResponse({ echo: TOKEN }, 400));

      await failureOf(client);

      expect(logged.join('\n')).toContain('REJECTED');
      expect(logged.join('\n')).toContain('400');
      for (const secret of secrets) {
        expect(logged.join('\n')).not.toContain(secret);
      }
    });
  });
});
