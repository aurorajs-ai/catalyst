import { createHash, timingSafeEqual } from 'node:crypto';

import SftpClient from 'ssh2-sftp-client';

import { FILE_STORAGE_ERROR_CODE, FileStorageError } from '../file-storage.error.js';
import type { SftpSecret } from './sftp-secret.js';

// What ssh2 says when the server refuses the login (`level: client-authentication`); the sftp client
// rewraps the error and keeps only the message.
const AUTHENTICATION_FAILURE = /authentication (methods )?failed|authentication failure/i;

// A silent connection that the network drops (a firewall idle timeout) fails the attempt after about
// `interval * count` ms instead of hanging the job.
const KEEPALIVE_INTERVAL_MS = 10_000;
const KEEPALIVE_COUNT_MAX = 3;

// Built from the code alone: the library message can carry the host, the user or the path.
const MESSAGE = {
  INVALID_CREDENTIALS: 'The SFTP server refused the stored credentials',
  CONNECTION_FAILED: 'The SFTP server could not be reached',
  HOST_KEY_MISMATCH: 'The host key of the SFTP server does not match the configured fingerprint',
} as const;

/** Constant-time comparison of the SHA-256 of the presented key with the configured fingerprint. */
function matchesFingerprint(hostKey: Buffer, fingerprint: string): boolean {
  const presented = Buffer.from(
    `SHA256:${createHash('sha256').update(hostKey).digest('base64').replace(/=+$/, '')}`,
  );
  const configured = Buffer.from(fingerprint);

  return presented.length === configured.length && timingSafeEqual(presented, configured);
}

function connectionFailure(error: unknown): FileStorageError {
  const message = error instanceof Error ? error.message : '';

  return AUTHENTICATION_FAILURE.test(message)
    ? new FileStorageError(FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS, MESSAGE.INVALID_CREDENTIALS)
    : new FileStorageError(FILE_STORAGE_ERROR_CODE.CONNECTION_FAILED, MESSAGE.CONNECTION_FAILED);
}

async function closeWithin(sftp: SftpClient, timeoutMs: number): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const expired = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });

  try {
    await Promise.race([
      sftp.end().then(
        () => undefined,
        () => undefined,
      ),
      expired,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs `operation` over one SFTP connection that is always closed: a write is rare and a few seconds
 * long, so a pool would only add state to leak. The server key is verified against the fingerprint
 * inside `hostVerifier`, before the login sends the password; a key that does not match is a
 * `HOST_KEY_MISMATCH` (a retry would meet the same key), never a network failure.
 */
export async function withSftpConnection<T>(
  { host, port, username, password, hostKeyFingerprint, timeoutSeconds }: SftpSecret,
  operation: (sftp: SftpClient) => Promise<T>,
): Promise<T> {
  const sftp = new SftpClient();
  let hostKeyRejected = false;
  let startupTimer: NodeJS.Timeout | undefined;

  // ssh2 clears `readyTimeout` at login and the library then asks for the SFTP subsystem with no
  // timer: from 'ready' on, the same window bounds that last step.
  const startupStalled = new Promise<never>((_resolve, reject) => {
    sftp.on('ready', () => {
      startupTimer = setTimeout(() => {
        // `end()` is a no-op until the subsystem exists, so close the SSH client itself.
        (sftp as unknown as { client?: { end(): void } }).client?.end();
        void sftp.end().catch(() => undefined);
        reject(new Error('The SFTP subsystem did not answer'));
      }, timeoutSeconds * 1000);
    });
  });
  startupStalled.catch(() => undefined);

  try {
    try {
      await Promise.race([
        sftp.connect({
          host,
          port,
          username,
          password,
          // A host that does not answer the handshake fails the attempt, not the job.
          readyTimeout: timeoutSeconds * 1000,
          keepaliveInterval: KEEPALIVE_INTERVAL_MS,
          keepaliveCountMax: KEEPALIVE_COUNT_MAX,
          // Without `hostHash`, ssh2 hands over the raw key. Returning false aborts the handshake
          // before authentication, so the password never reaches an unverified server.
          hostVerifier: (hostKey: Buffer): boolean => {
            const isTrusted = matchesFingerprint(hostKey, hostKeyFingerprint);
            hostKeyRejected = !isTrusted;

            return isTrusted;
          },
        }),
        startupStalled,
      ]);
    } catch (error) {
      throw hostKeyRejected
        ? new FileStorageError(FILE_STORAGE_ERROR_CODE.HOST_KEY_MISMATCH, MESSAGE.HOST_KEY_MISMATCH)
        : connectionFailure(error);
    }

    clearTimeout(startupTimer);
    return await operation(sftp);
  } finally {
    clearTimeout(startupTimer);
    // A failure to close must not hide the result of the operation.
    // `end` waits for the socket to close; a half-open one must not hold the job past the window.
    await closeWithin(sftp, timeoutSeconds * 1000);
  }
}
