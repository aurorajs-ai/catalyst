import { createHash, timingSafeEqual } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import SftpClient from 'ssh2-sftp-client';
import type { Iag7SftpConfig } from '../shared/types/index.js';
import { IAG7_SFTP_CLIENT_ERROR_KIND, Iag7SftpClientError } from './iag7-sftp-client.error.js';

// How long ssh2 waits for the handshake: a host that does not answer fails the attempt, not the job.
const CONNECTION_TIMEOUT_MS = 20_000;

// What ssh2 says when the server refuses the login (`level: client-authentication`); the sftp client
// rewraps the error and keeps only the message.
const AUTHENTICATION_FAILURE = /authentication (methods )?failed|authentication failure/i;

const MESSAGE = {
  INVALID_CREDENTIALS: 'The SFTP server refused the stored credentials',
  CONNECTION_FAILED: 'The SFTP server could not be reached',
  UPLOAD_FAILED: 'The SFTP server did not accept the file',
  HOST_KEY_MISMATCH: 'The host key of the SFTP server does not match the configured fingerprint',
  BASE_FOLDER: 'The base folder of the SFTP archive does not exist or is not a folder',
} as const;

/**
 * Client of the SFTP server of a legal entity. One connection per operation, always closed: an
 * archive is rare and a few seconds long, so a pool would only add state to leak. It speaks only
 * SFTP and knows nothing of the portal.
 *
 * A failure is an `Iag7SftpClientError` whose message is built from the kind alone: a refused login is
 * `INVALID_CREDENTIALS` (a retry repeats the answer); everything else that goes wrong while
 * connecting is `CONNECTION_FAILED` and while writing `UPLOAD_FAILED` (a later attempt can succeed).
 *
 * The server key is always verified against the configured fingerprint, before the login sends the
 * password. A key that does not match is reported as `INVALID_CREDENTIALS` (a configuration error:
 * a retry would meet the same key), never as a network failure.
 */
@Injectable()
export class Iag7SftpClient {
  /**
   * Stores `content` at `remotePath`, creating the missing folders. Writing the same path again
   * overwrites it, so a retry after a confirmed upload is harmless.
   */
  async upload(config: Iag7SftpConfig, remotePath: string, content: Buffer): Promise<void> {
    await this.withConnection(config, async (sftp) => {
      try {
        const folder = remotePath.slice(0, remotePath.lastIndexOf('/') + 1);
        // `a/b/` -> `a/b`; `/` stays the root; a file with no folder needs none.
        const target = folder.length > 1 ? folder.slice(0, -1) : folder;

        if (target !== '') {
          await sftp.mkdir(target, true);
        }

        await sftp.put(content, remotePath);
      } catch {
        throw new Iag7SftpClientError(
          MESSAGE.UPLOAD_FAILED,
          IAG7_SFTP_CLIENT_ERROR_KIND.UPLOAD_FAILED,
        );
      }
    });
  }

  /** Connects, authenticates and checks that the base folder (the home of the user when empty) is a folder. */
  async testConnection(config: Iag7SftpConfig): Promise<void> {
    await this.withConnection(config, async (sftp) => {
      const kind = await sftp
        .exists(config.basePath === '' ? '.' : config.basePath)
        .catch(() => false);

      if (kind !== 'd') {
        throw new Iag7SftpClientError(
          MESSAGE.BASE_FOLDER,
          IAG7_SFTP_CLIENT_ERROR_KIND.UPLOAD_FAILED,
        );
      }
    });
  }

  private async withConnection(
    { host, port, username, password, hostKeyFingerprint }: Iag7SftpConfig,
    operation: (sftp: SftpClient) => Promise<void>,
  ): Promise<void> {
    const sftp = new SftpClient();
    let hostKeyRejected = false;

    try {
      try {
        await sftp.connect({
          host,
          port,
          username,
          password,
          readyTimeout: CONNECTION_TIMEOUT_MS,
          // Without `hostHash`, ssh2 hands over the raw key. Returning false aborts the handshake
          // before authentication, so the password never reaches an unverified server.
          hostVerifier: (hostKey: Buffer): boolean => {
            const isTrusted = this.matchesFingerprint(hostKey, hostKeyFingerprint);
            hostKeyRejected = !isTrusted;

            return isTrusted;
          },
        });
      } catch (error) {
        throw hostKeyRejected
          ? new Iag7SftpClientError(
              MESSAGE.HOST_KEY_MISMATCH,
              IAG7_SFTP_CLIENT_ERROR_KIND.INVALID_CREDENTIALS,
            )
          : this.connectionFailure(error);
      }

      await operation(sftp);
    } finally {
      // A failure to close must not hide the result of the operation.
      await sftp.end().catch(() => undefined);
    }
  }

  /** Constant-time comparison of the SHA-256 of the presented key with the configured fingerprint. */
  private matchesFingerprint(hostKey: Buffer, fingerprint: string): boolean {
    const presented = Buffer.from(
      `SHA256:${createHash('sha256').update(hostKey).digest('base64').replace(/=+$/, '')}`,
    );
    const configured = Buffer.from(fingerprint);

    return presented.length === configured.length && timingSafeEqual(presented, configured);
  }

  private connectionFailure(error: unknown): Iag7SftpClientError {
    const message = error instanceof Error ? error.message : '';

    return AUTHENTICATION_FAILURE.test(message)
      ? new Iag7SftpClientError(
          MESSAGE.INVALID_CREDENTIALS,
          IAG7_SFTP_CLIENT_ERROR_KIND.INVALID_CREDENTIALS,
        )
      : new Iag7SftpClientError(
          MESSAGE.CONNECTION_FAILED,
          IAG7_SFTP_CLIENT_ERROR_KIND.CONNECTION_FAILED,
        );
  }
}
