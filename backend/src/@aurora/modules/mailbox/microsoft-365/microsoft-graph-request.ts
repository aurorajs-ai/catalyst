import {
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderErrorCode,
} from '../mailbox-reader.error.js';

const IDENTITY_HOST = 'login.microsoftonline.com';
const GRAPH_HOST = 'graph.microsoft.com';
const GRAPH_PATH_PREFIX = '/v1.0/';

const MAX_ATTEMPTS = 4;
const ATTEMPT_TIMEOUT_MS = 30_000;
const MAX_WAIT_MS = 60_000;
const BASE_BACKOFF_MS = 1_000;
const RETRYABLE_STATUSES = [429, 503, 504];

export interface MicrosoftRequest {
  url: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  // A POST is retried only on 429 (a throttled request did not run) unless the caller declares it
  // free of side effects, as the token request is. A GET is always idempotent.
  idempotent?: boolean;
  // What a 404 means in the caller's context; without it a 404 is an unexpected response.
  notFoundCode?: MailboxReaderErrorCode;
  // Extra statuses that mean rejected credentials (the token endpoint answers 400 for them).
  credentialStatuses?: number[];
}

function fail(code: MailboxReaderErrorCode, message: string): MailboxReaderError {
  // Message carries the status only: never a header, a body or a caught error that could echo them.
  return new MailboxReaderError(code, message);
}

// Checked on the parsed URL, so it also covers a tampered `@odata.nextLink`.
function assertAllowedUrl(rawUrl: string): void {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw fail(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE, 'Refused a malformed request URL');
  }

  const isIdentity = url.host === IDENTITY_HOST;
  const isGraph = url.host === GRAPH_HOST && url.pathname.startsWith(GRAPH_PATH_PREFIX);
  const hasCredentials = url.username !== '' || url.password !== '';
  if (url.protocol !== 'https:' || hasCredentials || (!isIdentity && !isGraph)) {
    throw fail(
      MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
      'Refused a request URL outside the Microsoft identity and Graph hosts',
    );
  }
}

function parseRetryAfterMs(retryAfter: string | null): number | null {
  if (retryAfter === null || retryAfter.trim() === '') {
    return null;
  }
  if (/^\d+$/.test(retryAfter.trim())) {
    return Number(retryAfter.trim()) * 1000;
  }
  const date = Date.parse(retryAfter);
  if (Number.isNaN(date)) {
    return null;
  }
  return Math.max(date - Date.now(), 0);
}

function backoffMs(attempt: number, retryAfter: string | null): number {
  const retryAfterMs = parseRetryAfterMs(retryAfter);
  if (retryAfterMs !== null) {
    return Math.min(retryAfterMs, MAX_WAIT_MS);
  }
  return Math.min(BASE_BACKOFF_MS * 2 ** (attempt - 1), MAX_WAIT_MS);
}

// Frees the pooled connection: undici holds it until an unread body is garbage collected.
async function discardBody(response: Response | undefined): Promise<void> {
  try {
    await response?.body?.cancel();
  } catch {
    // Nothing to recover: the response is already being discarded.
  }
}

/** Cancels the body of a response the caller has no use for, such as a successful move. */
export const discardMicrosoftBody = discardBody;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function mapFinalStatus(status: number, request: MicrosoftRequest): MailboxReaderError {
  const text = `Microsoft answered HTTP ${status}`;
  if (status === 401 || request.credentialStatuses?.includes(status)) {
    return fail(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, text);
  }
  if (status === 403) {
    return fail(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE, text);
  }
  if (status === 404 && request.notFoundCode) {
    return fail(request.notFoundCode, text);
  }
  if (status >= 500) {
    return fail(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE, text);
  }
  return fail(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE, text);
}

/**
 * The single door to Microsoft, through the `fetch` it receives: host allow-list, per-attempt timeout, bounded retry on
 * 429/503/504 and network errors (a non-idempotent POST only on 429), and status-to-error mapping.
 * Returns only 2xx responses; the caller owns that body, every other body is cancelled here.
 */
export async function sendMicrosoftRequest(
  fetchImpl: typeof fetch,
  request: MicrosoftRequest,
): Promise<Response> {
  assertAllowedUrl(request.url);
  const isIdempotent = (request.method ?? 'GET') === 'GET' || request.idempotent === true;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let response: Response | undefined;
    try {
      response = await fetchImpl(request.url, {
        method: request.method ?? 'GET',
        headers: request.headers,
        body: request.body,
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
        // A redirect would leave the allow-listed hosts unchecked; a 3xx is an unexpected response.
        redirect: 'manual',
      });
    } catch {
      response = undefined;
    }

    if (response?.ok) {
      return response;
    }
    await discardBody(response);
    const retryable = isIdempotent
      ? response === undefined || RETRYABLE_STATUSES.includes(response.status)
      : response?.status === 429;
    if (!retryable) {
      throw response
        ? mapFinalStatus(response.status, request)
        : fail(
            MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
            'The connection to Microsoft failed and the request is not safe to repeat',
          );
    }
    if (attempt === MAX_ATTEMPTS) {
      const reason = response ? `HTTP ${response.status}` : 'a network failure';
      throw fail(
        MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
        `Microsoft stayed unavailable after ${MAX_ATTEMPTS} attempts (last: ${reason})`,
      );
    }
    await wait(backoffMs(attempt, response?.headers.get('Retry-After') ?? null));
  }

  // Unreachable: the loop always returns or throws on its last attempt.
  throw fail(
    MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
    'Request loop ended without an outcome',
  );
}

// The per-attempt timeout stays armed while the body streams, so a read can fail in transport
// (TimeoutError/AbortError, or undici's TypeError "terminated") after a 2xx status. That is an
// availability problem; a body that arrived whole but does not parse is an unexpected answer.
function isTransportFailure(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
}

/** Runs one body read of a response and keeps raw transport errors out of the port's contract. */
export async function readMicrosoftBody<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    if (isTransportFailure(error)) {
      throw fail(
        MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
        'The connection to Microsoft failed while reading the response body',
      );
    }
    throw fail(
      MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
      'Microsoft answered with a body that could not be read as expected',
    );
  }
}
