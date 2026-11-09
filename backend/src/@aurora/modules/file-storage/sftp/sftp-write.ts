import { randomBytes } from 'node:crypto';

import type SftpClient from 'ssh2-sftp-client';

import { FILE_STORAGE_ERROR_CODE, FileStorageError } from '../file-storage.error.js';
import {
  FILE_STORAGE_CONFLICT_STRATEGY,
  type FileStorageWriteRequest,
  type FileStorageWriteResult,
} from '../file-storage.types.js';
import { withSftpConnection } from './sftp-connection.js';
import { InactivityGuard } from './sftp-inactivity.js';
import type { SftpSecret } from './sftp-secret.js';

const MESSAGE = {
  WRITE_FAILED: 'The SFTP server did not accept the file',
  TARGET_EXISTS: 'A file already exists at the target path',
} as const;

const writeFailed = (): FileStorageError =>
  new FileStorageError(FILE_STORAGE_ERROR_CODE.WRITE_FAILED, MESSAGE.WRITE_FAILED);

const targetExistsError = (): FileStorageError =>
  new FileStorageError(FILE_STORAGE_ERROR_CODE.TARGET_EXISTS, MESSAGE.TARGET_EXISTS);

// An empty base is the home folder of the user, so the path stays relative.
function resolveRemotePath(basePath: string, path: string): string {
  if (basePath === '') return path;

  return basePath.endsWith('/') ? `${basePath}${path}` : `${basePath}/${path}`;
}

/** `prefix` keeps its trailing slash (empty for a file with no folder); `folder` has none, except the root. */
function splitRemotePath(remotePath: string): { prefix: string; folder: string; name: string } {
  const slash = remotePath.lastIndexOf('/');
  const prefix = remotePath.slice(0, slash + 1);

  return {
    prefix,
    folder: prefix.length > 1 ? prefix.slice(0, -1) : prefix,
    name: remotePath.slice(slash + 1),
  };
}

async function targetExists(
  sftp: SftpClient,
  guard: InactivityGuard,
  target: string,
): Promise<boolean> {
  try {
    return (await guard.run(sftp.exists(target))) !== false;
  } catch {
    throw writeFailed();
  }
}

/**
 * Stores the content under a temporary name in the target folder and renames it to the final name
 * only when it is complete, so a reader of the folder never sees a partial file at the target.
 * `fail` uses the plain SFTP rename, which refuses an existing target; `overwrite` uses
 * `posix-rename@openssh.com`, which replaces it atomically without ever deleting it. A failure
 * deletes only this write's own temporary file.
 */
export async function writeToSftp(
  secret: SftpSecret,
  request: FileStorageWriteRequest,
): Promise<FileStorageWriteResult> {
  const target = resolveRemotePath(secret.basePath, request.path);
  const { prefix, folder, name } = splitRemotePath(target);
  const temporary = `${prefix}.${name}.${randomBytes(8).toString('hex')}.aurora-tmp`;
  const isFail = request.onConflict === FILE_STORAGE_CONFLICT_STRATEGY.FAIL;

  return withSftpConnection(secret, async (sftp) => {
    const guard = new InactivityGuard(
      secret.timeoutSeconds * 1000,
      () => void sftp.end().catch(() => undefined),
      writeFailed,
    );

    if (isFail && (await targetExists(sftp, guard, target))) {
      throw targetExistsError();
    }

    let renaming = false;
    try {
      if (folder !== '') {
        await guard.run(sftp.mkdir(folder, true));
      }

      // Each time the server takes more of the content the window restarts, so only a stall expires it.
      await guard.run(sftp.put(guard.watch(request.content), temporary));

      renaming = true;
      await guard.run(
        isFail ? sftp.rename(temporary, target) : sftp.posixRename(temporary, target),
      );
    } catch (error) {
      // After an expiry the client is gone: there is nothing left to clean up or to re-check.
      if (guard.hasExpired) throw writeFailed();

      await guard.run(sftp.delete(temporary)).catch(() => undefined);

      // A plain rename fails when another writer created the target after the early check.
      if (isFail && renaming && (await targetExists(sftp, guard, target).catch(() => false))) {
        throw targetExistsError();
      }
      throw error instanceof FileStorageError ? error : writeFailed();
    }

    return { path: request.path, providerRef: target };
  });
}
