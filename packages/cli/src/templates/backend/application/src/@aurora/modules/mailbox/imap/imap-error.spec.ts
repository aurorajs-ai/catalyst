import {
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderErrorCode,
} from '../mailbox-reader.error.js';
import { toMailboxReaderError } from './imap-error.js';

const USERNAME = 'login-user-SENTINEL';
const SERVER_TEXT = 'server-text-SENTINEL';
const HOST = 'imap.secret-host-SENTINEL.example';

// A failure shaped like the ones imapflow and Node raise: an Error carrying extra properties.
function failure(properties: Record<string, unknown>, message = 'Command failed'): Error {
  return Object.assign(new Error(message), properties);
}

describe('toMailboxReaderError', () => {
  it('passes an existing MailboxReaderError through unchanged', () => {
    const original = new MailboxReaderError(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND, 'gone');

    expect(toMailboxReaderError(original)).toBe(original);
  });

  it.each([
    MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
  ])('keeps the %s a service raised for a missing folder or message', (code) => {
    const original = new MailboxReaderError(code, 'missing');

    expect(toMailboxReaderError(original).code).toBe(code);
  });

  const cases: [string, Record<string, unknown>, MailboxReaderErrorCode][] = [
    [
      'AuthenticationFailure marker',
      { authenticationFailed: true },
      MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    ],
    [
      'AUTHENTICATIONFAILED response code',
      { serverResponseCode: 'AUTHENTICATIONFAILED' },
      MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    ],
    ['STARTTLS not offered', { tlsFailed: true }, MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE],
    [
      'unable to verify the leaf signature',
      { code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' },
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    ],
    [
      'self-signed certificate',
      { code: 'DEPTH_ZERO_SELF_SIGNED_CERT' },
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    ],
    [
      'expired certificate',
      { code: 'CERT_HAS_EXPIRED' },
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    ],
    [
      'certificate host mismatch',
      { code: 'ERR_TLS_CERT_ALTNAME_INVALID' },
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    ],
    [
      'SSL handshake failure',
      { code: 'ERR_SSL_WRONG_VERSION_NUMBER' },
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    ],
    [
      'connection refused',
      { code: 'ECONNREFUSED' },
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    ],
    ['name not resolved', { code: 'ENOTFOUND' }, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    [
      'temporary name failure',
      { code: 'EAI_AGAIN' },
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    ],
    ['timed out', { code: 'ETIMEDOUT' }, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    ['connection reset', { code: 'ECONNRESET' }, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    ['broken pipe', { code: 'EPIPE' }, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    ['no connection', { code: 'NoConnection' }, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    [
      'connection timeout',
      { code: 'CONNECT_TIMEOUT' },
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    ],
    [
      'greeting timeout',
      { code: 'GREETING_TIMEOUT' },
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    ],
    ['socket timeout', { code: 'ETIMEOUT' }, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    [
      'connection closed by the server',
      { code: 'EConnectionClosed' },
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    ],
    [
      'closed after connect over TLS',
      { code: 'ClosedAfterConnectTLS' },
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    ],
    [
      'closed after connect in plain text',
      { code: 'ClosedAfterConnectText' },
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    ],
    ['host unreachable', { code: 'EHOSTUNREACH' }, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    [
      'network unreachable',
      { code: 'ENETUNREACH' },
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
    ],
    ['server throttling', { code: 'ETHROTTLE' }, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    [
      'a NO the table does not name',
      { responseStatus: 'NO', serverResponseCode: 'SERVERBUG' },
      MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
    ],
    [
      'a code nobody maps',
      { code: 'SOMETHING_ELSE' },
      MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
    ],
    ['an error without properties', {}, MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE],
  ];

  it.each(cases)('maps %s to the right category', (_label, properties, expected) => {
    expect(toMailboxReaderError(failure(properties)).code).toBe(expected);
  });

  it.each([
    ['a string', 'boom'],
    ['null', null],
    ['undefined', undefined],
    ['a number', 42],
    ['an object without any known property', { foo: 'bar' }],
  ])('maps %s to UNEXPECTED_RESPONSE', (_label, thrown) => {
    expect(toMailboxReaderError(thrown).code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
  });

  it('prefers the authentication marker over a generic code', () => {
    const error = failure({ authenticationFailed: true, code: 'SOMETHING_ELSE' });

    expect(toMailboxReaderError(error).code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
  });

  it.each(cases)(
    'builds a fresh error without cause or server text for %s',
    (_label, properties) => {
      const thrown = failure(
        {
          ...properties,
          responseText: `${SERVER_TEXT} for ${USERNAME}`,
          response: `NO [AUTHENTICATIONFAILED] ${USERNAME} ${SERVER_TEXT}`,
          host: HOST,
          cause: new Error(USERNAME),
        },
        `Command failed: ${USERNAME} ${SERVER_TEXT} ${HOST}`,
      );

      const mapped = toMailboxReaderError(thrown);

      expect(mapped).toBeInstanceOf(MailboxReaderError);
      expect(mapped).not.toBe(thrown);
      expect(mapped.cause).toBeUndefined();
      expect(Object.getOwnPropertyNames(mapped)).not.toContain('cause');
      const exposed = `${mapped.message} ${mapped.stack ?? ''} ${JSON.stringify(Object.entries(mapped))}`;
      for (const leaked of [USERNAME, SERVER_TEXT, HOST]) {
        expect(exposed).not.toContain(leaked);
      }
    },
  );
});
