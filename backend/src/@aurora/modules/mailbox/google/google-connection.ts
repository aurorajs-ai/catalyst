import { createPrivateKey } from 'node:crypto';

import { isMailboxAddress } from '../mailbox-address.js';
import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MailboxConnection } from '../mailbox-reader.types.js';
import { parseSecretObject, readRequiredString } from '../mailbox-secret-fields.js';

export interface GoogleSecret {
  clientEmail: string;
  privateKey: string;
}

export interface GoogleConnection extends GoogleSecret {
  address: string;
}

function invalidCredentials(reason: string): MailboxReaderError {
  // The reason names the offending field, never its value: the secret must not reach an error.
  return new MailboxReaderError(
    MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    `Invalid Google credentials: ${reason}`,
  );
}

// The assertion is signed RS256, so only an RSA private key can ever work; parsing it here also
// rejects a public key or a truncated PEM before any request is built.
function isRsaPrivateKeyPem(pem: string): boolean {
  try {
    return createPrivateKey(pem).asymmetricKeyType === 'rsa';
  } catch {
    return false;
  }
}

/** Parses the opaque secret (JSON with the service account's clientEmail and PEM privateKey). */
export function parseGoogleSecret(secret: string): GoogleSecret {
  const source = parseSecretObject(secret, invalidCredentials);
  const clientEmail = readRequiredString(source, 'clientEmail', invalidCredentials);
  const privateKey = readRequiredString(source, 'privateKey', invalidCredentials);
  if (!isMailboxAddress(clientEmail)) {
    throw invalidCredentials('"clientEmail" must be an e-mail address');
  }
  if (!isRsaPrivateKeyPem(privateKey)) {
    throw invalidCredentials('"privateKey" must be a PEM RSA private key');
  }

  return { clientEmail, privateKey };
}

/** Validates the secret together with the mailbox address BEFORE any request is built. */
// Generic so an inbound or an outbound connection (each with its own provider set) is accepted.
export function parseGoogleConnection<T extends Pick<MailboxConnection, 'address' | 'secret'>>(
  connection: T,
): GoogleConnection {
  if (!isMailboxAddress(connection.address)) {
    throw new MailboxReaderError(
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
      'The mailbox address is not a single valid e-mail address',
    );
  }
  return { address: connection.address, ...parseGoogleSecret(connection.secret) };
}
