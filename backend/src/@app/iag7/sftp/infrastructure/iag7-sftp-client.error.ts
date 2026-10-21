export const IAG7_SFTP_CLIENT_ERROR_KIND = {
  /** The server refused the stored credentials: a retry repeats the answer. */
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  /** The server presented a key that does not match the configured fingerprint: a retry repeats the answer. */
  HOST_KEY_MISMATCH: 'HOST_KEY_MISMATCH',
  /** The server could not be reached or the handshake failed: the same call may succeed later. */
  CONNECTION_FAILED: 'CONNECTION_FAILED',
  /** The connection worked but the folder or the file could not be written: may succeed later. */
  UPLOAD_FAILED: 'UPLOAD_FAILED',
} as const;

export type Iag7SftpClientErrorKind =
  (typeof IAG7_SFTP_CLIENT_ERROR_KIND)[keyof typeof IAG7_SFTP_CLIENT_ERROR_KIND];

/**
 * What the SFTP client raises. The message is built from the kind only: never from the message of
 * the library, which can carry the host, the user or the path, and never from the password, because
 * it ends up in the invoice trace and in the logs.
 */
export class Iag7SftpClientError extends Error {
  readonly kind: Iag7SftpClientErrorKind;

  constructor(message: string, kind: Iag7SftpClientErrorKind) {
    super(message);
    this.name = 'Iag7SftpClientError';
    this.kind = kind;
  }

  get isRetryable(): boolean {
    return (
      this.kind !== IAG7_SFTP_CLIENT_ERROR_KIND.INVALID_CREDENTIALS &&
      this.kind !== IAG7_SFTP_CLIENT_ERROR_KIND.HOST_KEY_MISMATCH
    );
  }
}
