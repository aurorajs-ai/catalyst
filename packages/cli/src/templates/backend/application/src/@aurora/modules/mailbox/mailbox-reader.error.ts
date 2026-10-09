export const MAILBOX_READER_ERROR_CODE = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  MAILBOX_UNREACHABLE: 'MAILBOX_UNREACHABLE',
  FOLDER_NOT_FOUND: 'FOLDER_NOT_FOUND',
  MESSAGE_NOT_FOUND: 'MESSAGE_NOT_FOUND',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  UNEXPECTED_RESPONSE: 'UNEXPECTED_RESPONSE',
} as const;

export type MailboxReaderErrorCode =
  (typeof MAILBOX_READER_ERROR_CODE)[keyof typeof MAILBOX_READER_ERROR_CODE];

/**
 * The single failure type of the mailbox port: consumers switch on `code`, never on a provider
 * type. The message may name the status, mailbox address or folder path — never a secret, a
 * token, a header or a response body.
 */
export class MailboxReaderError extends Error {
  constructor(
    readonly code: MailboxReaderErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'MailboxReaderError';
  }
}
