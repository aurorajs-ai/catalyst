import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { sendMicrosoftRequest } from './microsoft-graph-request.js';

const GRAPH_URL = 'https://graph.microsoft.com/v1.0/users/a@acme.example/messages';
const TOKEN_URL = 'https://login.microsoftonline.com/contoso.com/oauth2/v2.0/token';

function respond(status: number, headers: Record<string, string> = {}, body = '{}'): Response {
  return new Response(body, { status, headers });
}

// A response whose body stream reports being cancelled, to observe that a pooled connection is freed.
function observableResponse(status: number): { response: Response; cancelled: () => boolean } {
  let wasCancelled = false;
  const body = new ReadableStream<Uint8Array>({
    cancel() {
      wasCancelled = true;
    },
  });
  return { response: new Response(body, { status }), cancelled: () => wasCancelled };
}

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof MailboxReaderError) {
      return error.code;
    }
    throw error;
  }
  throw new Error('Expected the request to reject with a MailboxReaderError');
}

describe('sendMicrosoftRequest', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('The global fetch must not be used');
      }),
    );
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe('success', () => {
    it('sends through the fetch it receives and never through the global one', async () => {
      fetchMock.mockResolvedValueOnce(respond(200));

      await sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    it('returns the 2xx response and forwards method, headers and body', async () => {
      const ok = respond(200);
      fetchMock.mockResolvedValueOnce(ok);

      const response = await sendMicrosoftRequest(fetchMock as never, {
        url: GRAPH_URL,
        method: 'POST',
        headers: { Authorization: 'Bearer t' },
        body: '{"a":1}',
      });

      expect(response).toBe(ok);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe(GRAPH_URL);
      expect(init.method).toBe('POST');
      expect(init.headers).toEqual({ Authorization: 'Bearer t' });
      expect(init.body).toBe('{"a":1}');
    });

    it('defaults to GET', async () => {
      fetchMock.mockResolvedValueOnce(respond(200));

      await sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });

      expect(fetchMock.mock.calls[0][1].method).toBe('GET');
    });

    it('carries an abort signal on every attempt and never follows redirects', async () => {
      fetchMock.mockResolvedValueOnce(respond(503)).mockResolvedValueOnce(respond(200));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });
      await vi.advanceTimersByTimeAsync(1000);
      await pending;

      expect(fetchMock).toHaveBeenCalledTimes(2);
      for (const [, init] of fetchMock.mock.calls) {
        expect(init.signal).toBeInstanceOf(AbortSignal);
        expect(init.redirect).toBe('manual');
      }
    });
  });

  describe('host allow-list', () => {
    it.each([
      'http://graph.microsoft.com/v1.0/users',
      'https://evil.example/v1.0/users',
      'https://graph.microsoft.com.evil.example/v1.0/users',
      'https://graph.microsoft.com:8443/v1.0/users',
      'https://user@graph.microsoft.com/v1.0/users',
      'https://graph.microsoft.com/beta/users',
      'https://login.microsoftonline.com.evil.example/x/oauth2/v2.0/token',
      'ftp://graph.microsoft.com/v1.0/users',
      'not a url',
    ])('refuses %j without sending anything', async (url) => {
      expect(await codeOf(sendMicrosoftRequest(fetchMock as never, { url }))).toBe(
        MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
      );
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('allows the identity platform host and the Graph v1.0 host', async () => {
      fetchMock.mockResolvedValue(respond(200));

      await sendMicrosoftRequest(fetchMock as never, { url: TOKEN_URL });
      await sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });

      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('retry', () => {
    it('waits Retry-After seconds on 429 and then succeeds', async () => {
      fetchMock
        .mockResolvedValueOnce(respond(429, { 'Retry-After': '2' }))
        .mockResolvedValueOnce(respond(200));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      const response = await pending;

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(response.status).toBe(200);
    });

    it('honours an HTTP-date Retry-After', async () => {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
      fetchMock
        .mockResolvedValueOnce(respond(503, { 'Retry-After': 'Thu, 01 Jan 2026 00:00:05 GMT' }))
        .mockResolvedValueOnce(respond(200));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });
      await vi.advanceTimersByTimeAsync(4999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      await pending;

      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('caps Retry-After at 60 seconds', async () => {
      fetchMock
        .mockResolvedValueOnce(respond(429, { 'Retry-After': '3600' }))
        .mockResolvedValueOnce(respond(200));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });
      await vi.advanceTimersByTimeAsync(59_999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      await pending;

      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('backs off 1 s, 2 s, 4 s without Retry-After', async () => {
      fetchMock
        .mockResolvedValueOnce(respond(504))
        .mockResolvedValueOnce(respond(504))
        .mockResolvedValueOnce(respond(504))
        .mockResolvedValueOnce(respond(200));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });
      await vi.advanceTimersByTimeAsync(999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchMock).toHaveBeenCalledTimes(3);
      await vi.advanceTimersByTimeAsync(3999);
      expect(fetchMock).toHaveBeenCalledTimes(3);
      await vi.advanceTimersByTimeAsync(1);
      await pending;

      expect(fetchMock).toHaveBeenCalledTimes(4);
    });

    it('gives up with PROVIDER_UNAVAILABLE after exactly 4 attempts of 503', async () => {
      fetchMock.mockImplementation(() => Promise.resolve(respond(503)));

      const outcome = codeOf(sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL }));
      await vi.advanceTimersByTimeAsync(60_000);

      expect(await outcome).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
      expect(fetchMock).toHaveBeenCalledTimes(4);
    });

    it('retries a network error and then succeeds', async () => {
      fetchMock
        .mockRejectedValueOnce(new TypeError('fetch failed'))
        .mockResolvedValueOnce(respond(200));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });
      await vi.advanceTimersByTimeAsync(1000);
      const response = await pending;

      expect(response.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('maps persistent network failure to PROVIDER_UNAVAILABLE without a cause', async () => {
      fetchMock.mockImplementation(() => Promise.reject(new TypeError('fetch failed')));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL }).catch(
        (error: unknown) => error,
      );
      await vi.advanceTimersByTimeAsync(60_000);
      const error = (await pending) as MailboxReaderError;

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
      expect(error.cause).toBeUndefined();
      expect(fetchMock).toHaveBeenCalledTimes(4);
    });
  });

  describe('non-idempotent requests', () => {
    const MOVE_URL = `${GRAPH_URL}/m1/move`;

    it('does not retry a POST answered 503', async () => {
      fetchMock.mockImplementation(() => Promise.resolve(respond(503)));

      const outcome = await codeOf(
        sendMicrosoftRequest(fetchMock as never, { url: MOVE_URL, method: 'POST' }),
      );

      expect(outcome).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('does not retry a POST answered 504', async () => {
      fetchMock.mockImplementation(() => Promise.resolve(respond(504)));

      const outcome = await codeOf(
        sendMicrosoftRequest(fetchMock as never, { url: MOVE_URL, method: 'POST' }),
      );

      expect(outcome).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('does not retry a POST after a network error', async () => {
      fetchMock.mockImplementation(() => Promise.reject(new TypeError('fetch failed')));

      const outcome = await codeOf(
        sendMicrosoftRequest(fetchMock as never, { url: MOVE_URL, method: 'POST' }),
      );

      expect(outcome).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('retries a POST on 429 honouring Retry-After, because a throttled request did not run', async () => {
      fetchMock
        .mockResolvedValueOnce(respond(429, { 'Retry-After': '2' }))
        .mockResolvedValueOnce(respond(200));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: MOVE_URL, method: 'POST' });
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      const response = await pending;

      expect(response.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('retries a POST the caller declares idempotent on 503', async () => {
      fetchMock.mockImplementation(() => Promise.resolve(respond(503)));

      const outcome = codeOf(
        sendMicrosoftRequest(fetchMock as never, {
          url: TOKEN_URL,
          method: 'POST',
          idempotent: true,
        }),
      );
      await vi.advanceTimersByTimeAsync(60_000);

      expect(await outcome).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
      expect(fetchMock).toHaveBeenCalledTimes(4);
    });
  });

  describe('response bodies', () => {
    it('cancels the body of a retried 503 before waiting', async () => {
      const retried = observableResponse(503);
      fetchMock.mockResolvedValueOnce(retried.response).mockResolvedValueOnce(respond(200));

      const pending = sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });
      await vi.advanceTimersByTimeAsync(1000);
      await pending;

      expect(retried.cancelled()).toBe(true);
    });

    it('cancels the body of a final 404 mapped to an error', async () => {
      const missing = observableResponse(404);
      fetchMock.mockResolvedValueOnce(missing.response);

      await codeOf(
        sendMicrosoftRequest(fetchMock as never, {
          url: GRAPH_URL,
          notFoundCode: MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
        }),
      );

      expect(missing.cancelled()).toBe(true);
    });

    it('cancels the body of the last failed attempt', async () => {
      const last = observableResponse(503);
      fetchMock.mockResolvedValueOnce(last.response);

      await codeOf(sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL, method: 'POST' }));

      expect(last.cancelled()).toBe(true);
    });

    it('does not cancel the body of a 2xx response the caller will read', async () => {
      const success = observableResponse(200);
      fetchMock.mockResolvedValueOnce(success.response);

      const response = await sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL });

      expect(success.cancelled()).toBe(false);
      expect(response.bodyUsed).toBe(false);
    });
  });

  describe('final status to code', () => {
    it.each([
      [401, MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS],
      [403, MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE],
      [400, MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE],
      [418, MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE],
      [302, MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE],
      [404, MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE],
    ])('maps %i to %s', async (status, code) => {
      fetchMock.mockResolvedValueOnce(respond(status));

      expect(await codeOf(sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL }))).toBe(code);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('maps a non-retried 5xx to PROVIDER_UNAVAILABLE without retrying', async () => {
      fetchMock.mockResolvedValueOnce(respond(500));

      expect(await codeOf(sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL }))).toBe(
        MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
      );
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it.each([
      MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
      MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    ])('maps 404 to the caller-chosen %s', async (notFoundCode) => {
      fetchMock.mockResolvedValueOnce(respond(404));

      expect(
        await codeOf(sendMicrosoftRequest(fetchMock as never, { url: GRAPH_URL, notFoundCode })),
      ).toBe(notFoundCode);
    });

    it('maps the extra credential statuses the caller declares to INVALID_CREDENTIALS', async () => {
      fetchMock.mockResolvedValueOnce(respond(400));

      expect(
        await codeOf(
          sendMicrosoftRequest(fetchMock as never, { url: TOKEN_URL, credentialStatuses: [400] }),
        ),
      ).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    });

    it('never puts the response body or request headers in the error', async () => {
      fetchMock.mockResolvedValueOnce(respond(400, {}, '{"error":"leaky-body-token"}'));

      const error = (await sendMicrosoftRequest(fetchMock as never, {
        url: GRAPH_URL,
        headers: { Authorization: 'Bearer leaky-header-token' },
      }).catch((caught: unknown) => caught)) as MailboxReaderError;

      expect(error.message).not.toContain('leaky-body-token');
      expect(error.message).not.toContain('leaky-header-token');
      expect(JSON.stringify(Object.entries(error))).not.toContain('leaky');
      expect(error.cause).toBeUndefined();
    });
  });
});
