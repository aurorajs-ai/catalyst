import { randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';

import { FileStorageError } from '../file-storage.error.js';
import {
  FILE_STORAGE_CONFLICT_STRATEGY,
  type FileStorageDescriptor,
} from '../file-storage.types.js';
import { parseSftpSecret } from './sftp-secret.js';
import { writeToSftp } from './sftp-write.js';

// Placeholders that fail `parse`: an unedited template is never stored.
const TEMPLATE = {
  host: '',
  port: 22,
  timeoutSeconds: 20,
  basePath: '',
  hostKeyFingerprint: 'SHA256:<fingerprint>',
  credential: { type: 'PASSWORD', username: '', password: '' },
};

// A fixed, recognizable prefix an administrator can clean up: the test never deletes its probe.
const PROBE_PREFIX = '.aurora-file-storage-probe-';

export const sftpDescriptor: FileStorageDescriptor = {
  template: JSON.stringify(TEMPLATE, null, 2),

  parse: (secret) => {
    parseSftpSecret(secret);
  },

  // `async` so an invalid secret rejects instead of throwing before a promise exists.
  write: async (secret, request) => writeToSftp(parseSftpSecret(secret), request),

  testConnection: async (secret) => {
    try {
      // The overwrite path, so a server without `posix-rename@openssh.com` fails here and not at
      // archive time.
      await writeToSftp(parseSftpSecret(secret), {
        path: `${PROBE_PREFIX}${Date.now()}-${randomBytes(4).toString('hex')}`,
        content: Readable.from([Buffer.from('aurora file storage connection test')]),
        onConflict: FILE_STORAGE_CONFLICT_STRATEGY.OVERWRITE,
      });

      return { success: true };
    } catch (error) {
      if (error instanceof FileStorageError) {
        return { success: false, errorCode: error.code };
      }
      throw error;
    }
  },
};
