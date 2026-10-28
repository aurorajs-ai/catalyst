import { isMailboxAddress } from '../mailbox-address.js';
import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MailboxConnection } from '../mailbox-reader.types.js';
import {
  parseSecretObject,
  readHost,
  readPort,
  readRequiredString,
  readSecure,
} from '../mailbox-secret-fields.js';

export interface ImapConnection {
  address: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
}

export type ImapSecret = Omit<ImapConnection, 'address'>;

function invalidCredentials(reason: string): MailboxReaderError {
  // The reason names the offending field, never its value: the secret must not reach an error.
  return new MailboxReaderError(
    MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    `Invalid IMAP credentials: ${reason}`,
  );
}

/**
 * Parses the opaque secret (JSON with host, port, secure, username, password). Unknown keys are
 * dropped, so nothing in the secret can reach the client options.
 */
export function parseImapSecret(secret: string): ImapSecret {
  const parsed = parseSecretObject(secret, invalidCredentials);

  return {
    host: readHost(parsed, invalidCredentials),
    port: readPort(parsed, invalidCredentials),
    secure: readSecure(parsed, invalidCredentials),
    username: readRequiredString(parsed, 'username', invalidCredentials),
    password: readRequiredString(parsed, 'password', invalidCredentials),
  };
}

/** Validates the secret together with the mailbox address BEFORE any connection is opened. */
export function parseImapConnection(connection: MailboxConnection): ImapConnection {
  if (!isMailboxAddress(connection.address)) {
    throw new MailboxReaderError(
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
      'The mailbox address is not a single valid e-mail address',
    );
  }
  return { address: connection.address, ...parseImapSecret(connection.secret) };
}
