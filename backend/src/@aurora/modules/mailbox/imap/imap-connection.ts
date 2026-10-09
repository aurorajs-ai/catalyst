import { isIP } from 'node:net';

import { isMailboxAddress } from '../mailbox-address.js';
import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MailboxConnection } from '../mailbox-reader.types.js';

export interface ImapConnection {
  address: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
}

const HOST_NAME_PATTERN =
  /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i;
const MAX_PORT = 65535;

function invalidCredentials(reason: string): MailboxReaderError {
  // The reason names the offending field, never its value: the secret must not reach an error.
  return new MailboxReaderError(
    MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    `Invalid IMAP credentials: ${reason}`,
  );
}

function readRequiredString(source: Record<string, unknown>, field: string): string {
  const value = source[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw invalidCredentials(`"${field}" must be a non-empty string`);
  }
  return value;
}

function readHost(source: Record<string, unknown>): string {
  const host = readRequiredString(source, 'host');
  if (!HOST_NAME_PATTERN.test(host) && isIP(host) === 0) {
    throw invalidCredentials('"host" must be a host name or an IP address');
  }
  return host;
}

function readPort(source: Record<string, unknown>): number {
  const port = source['port'];
  if (typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw invalidCredentials(`"port" must be an integer from 1 to ${MAX_PORT}`);
  }
  return port;
}

function readSecure(source: Record<string, unknown>): boolean {
  const secure = source['secure'];
  if (typeof secure !== 'boolean') {
    throw invalidCredentials('"secure" must be a boolean');
  }
  return secure;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Parses the opaque secret (JSON with host, port, secure, username, password) and validates it
 * together with the mailbox address BEFORE any connection is opened. Unknown keys are dropped, so
 * nothing in the secret can reach the client options.
 */
export function parseImapConnection(connection: MailboxConnection): ImapConnection {
  if (!isMailboxAddress(connection.address)) {
    throw new MailboxReaderError(
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
      'The mailbox address is not a single valid e-mail address',
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(connection.secret);
  } catch {
    // No `cause`: the JSON parser's message can quote a fragment of the secret.
    throw invalidCredentials('the secret is not valid JSON');
  }
  if (!isRecord(parsed)) {
    throw invalidCredentials('the secret must be a JSON object');
  }

  return {
    address: connection.address,
    host: readHost(parsed),
    port: readPort(parsed),
    secure: readSecure(parsed),
    username: readRequiredString(parsed, 'username'),
    password: readRequiredString(parsed, 'password'),
  };
}
