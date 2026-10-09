import {
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderErrorCode,
} from '../mailbox-reader.error.js';

const TLS_ERROR_CODE_PATTERN =
  /^(CERT_|ERR_SSL_|ERR_TLS_|UNABLE_TO_|DEPTH_ZERO_SELF_SIGNED_CERT$|SELF_SIGNED_CERT_IN_CHAIN$)/;

// Node's socket and DNS codes plus imapflow's own connection and timeout codes.
const UNAVAILABLE_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'ECONNRESET',
  'EPIPE',
  'NoConnection',
  'CONNECT_TIMEOUT',
  'GREETING_TIMEOUT',
  'UPGRADE_TIMEOUT',
  'ETIMEOUT',
  'EConnectionClosed',
  'ClosedAfterConnectTLS',
  'ClosedAfterConnectText',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ETHROTTLE',
]);

const MESSAGES: Record<MailboxReaderErrorCode, string> = {
  [MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS]: 'The IMAP server rejected the credentials',
  [MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE]:
    'The IMAP server could not be reached over verified TLS',
  [MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND]: 'The folder does not exist in the mailbox',
  [MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND]: 'The message does not exist in the mailbox',
  [MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE]: 'The IMAP server is temporarily unavailable',
  [MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE]: 'The IMAP server answered unexpectedly',
};

function readProperty(error: unknown, property: string): unknown {
  return typeof error === 'object' && error !== null ? Reflect.get(error, property) : undefined;
}

function categoryOf(error: unknown): MailboxReaderErrorCode {
  const code = readProperty(error, 'code');

  if (
    readProperty(error, 'authenticationFailed') === true ||
    readProperty(error, 'serverResponseCode') === 'AUTHENTICATIONFAILED'
  ) {
    return MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS;
  }
  if (
    readProperty(error, 'tlsFailed') === true ||
    (typeof code === 'string' && TLS_ERROR_CODE_PATTERN.test(code))
  ) {
    return MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE;
  }
  if (typeof code === 'string' && UNAVAILABLE_ERROR_CODES.has(code)) {
    return MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE;
  }
  return MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE;
}

/**
 * Maps whatever an IMAP call threw onto the port's single error type. The result is built fresh,
 * with a fixed message and no `cause`: an imapflow error can carry the server's response text,
 * and that text can echo the username.
 */
export function toMailboxReaderError(error: unknown): MailboxReaderError {
  if (error instanceof MailboxReaderError) {
    return error;
  }
  const code = categoryOf(error);
  return new MailboxReaderError(code, MESSAGES[code]);
}

export function providerUnavailableError(): MailboxReaderError {
  const code = MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE;
  return new MailboxReaderError(code, MESSAGES[code]);
}
