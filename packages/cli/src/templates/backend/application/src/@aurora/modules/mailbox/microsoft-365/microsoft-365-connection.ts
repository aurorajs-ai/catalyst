import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MailboxConnection } from '../mailbox-reader.types.js';

export interface Microsoft365Connection {
  address: string;
  tenantId: string;
  clientId: string;
  clientSecret: string;
}

const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DOMAIN_PATTERN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
// One `@` between a local part and a domain, and no path, query, fragment, escape character or
// whitespace anywhere: the address is interpolated into a Graph URL path (still
// `encodeURIComponent`-ed), and legal local parts such as `o'neill` or `a&b` must pass.
const ADDRESS_PATTERN = /^[^@/?#%\\\s]+@[^@/?#%\\\s]+$/;

function invalidCredentials(reason: string): MailboxReaderError {
  // The reason names the offending field, never its value: the secret must not reach an error.
  return new MailboxReaderError(
    MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    `Invalid Microsoft 365 credentials: ${reason}`,
  );
}

function readRequiredString(source: Record<string, unknown>, field: string): string {
  const value = source[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw invalidCredentials(`"${field}" must be a non-empty string`);
  }
  return value;
}

/**
 * Parses the opaque secret (JSON with tenantId, clientId, clientSecret) and validates it together
 * with the mailbox address BEFORE any request is built.
 */
export function parseMicrosoft365Connection(connection: MailboxConnection): Microsoft365Connection {
  if (!ADDRESS_PATTERN.test(connection.address)) {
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
  if (typeof parsed !== 'object' || parsed === null) {
    throw invalidCredentials('the secret must be a JSON object');
  }

  const source = parsed as Record<string, unknown>;
  const tenantId = readRequiredString(source, 'tenantId');
  const clientId = readRequiredString(source, 'clientId');
  const clientSecret = readRequiredString(source, 'clientSecret');

  if (!GUID_PATTERN.test(tenantId) && !DOMAIN_PATTERN.test(tenantId)) {
    throw invalidCredentials('"tenantId" must be a GUID or a domain name');
  }
  if (!GUID_PATTERN.test(clientId)) {
    throw invalidCredentials('"clientId" must be a GUID');
  }

  return { address: connection.address, tenantId, clientId, clientSecret };
}
