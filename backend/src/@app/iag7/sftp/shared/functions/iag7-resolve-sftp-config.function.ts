import { Crypt } from '@aurorajs.dev/core-back';
import type { Iag7SftpConfig } from '../types/iag7-sftp-config.types.js';
import { IAG7_SFTP_CUSTOM_FIELD_KEY } from '../types/iag7-sftp-custom-field.constants.js';

export const IAG7_SFTP_CONFIG_STATUS = {
  READY: 'READY',
  // The legal entity lacks the host, the user or the password, or stores a port that is not one.
  INCOMPLETE: 'INCOMPLETE',
  // The password is stored but this server cannot decrypt it (corrupted value or another key).
  UNDECRYPTABLE: 'UNDECRYPTABLE',
} as const;

export type Iag7SftpConfigResult =
  | { status: typeof IAG7_SFTP_CONFIG_STATUS.READY; config: Iag7SftpConfig }
  | { status: typeof IAG7_SFTP_CONFIG_STATUS.INCOMPLETE }
  | { status: typeof IAG7_SFTP_CONFIG_STATUS.UNDECRYPTABLE };

const DEFAULT_PORT = 22;

const nonBlankText = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

/**
 * Builds the SFTP settings of a legal entity from its custom field values (by definition key). The
 * password is stored as ciphertext (ENCRYPTED) and is decrypted here, server-side, right before the
 * connection: the decrypted secret goes straight into the config, so never log, persist or return it.
 *
 * Host, user and password are required; the port defaults to 22 and the base path to the home of the
 * user. A stored port that is not an integer from 1 to 65535 is an incomplete configuration, not a
 * value to guess around.
 */
export function iag7ResolveSftpConfig(values: Record<string, unknown>): Iag7SftpConfigResult {
  const host = nonBlankText(values[IAG7_SFTP_CUSTOM_FIELD_KEY.HOST]);
  const username = nonBlankText(values[IAG7_SFTP_CUSTOM_FIELD_KEY.USER]);
  const encryptedPassword = values[IAG7_SFTP_CUSTOM_FIELD_KEY.PASSWORD];
  const storedPort = values[IAG7_SFTP_CUSTOM_FIELD_KEY.PORT];
  const port = storedPort === undefined || storedPort === null ? DEFAULT_PORT : storedPort;

  if (
    !host ||
    !username ||
    typeof encryptedPassword !== 'string' ||
    encryptedPassword === '' ||
    typeof port !== 'number' ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    return { status: IAG7_SFTP_CONFIG_STATUS.INCOMPLETE };
  }

  let password: string | null;
  try {
    password = Crypt.decryptWithAuroraPrivateKey(encryptedPassword);
  } catch {
    return { status: IAG7_SFTP_CONFIG_STATUS.UNDECRYPTABLE };
  }

  if (password === null) {
    return { status: IAG7_SFTP_CONFIG_STATUS.UNDECRYPTABLE };
  }

  const basePath = nonBlankText(values[IAG7_SFTP_CUSTOM_FIELD_KEY.BASE_PATH]) ?? '';

  return {
    status: IAG7_SFTP_CONFIG_STATUS.READY,
    config: { host, port, basePath, username, password },
  };
}
