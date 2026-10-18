import type { BackupPort } from '../../../src/deploy/ports/backup.port.js';

/** A backup port for tests that must not touch backups: every call fails loudly. */
export const unusedBackups: BackupPort = {
  async ensureBackups() {
    throw new Error('backups are not expected here');
  },
  async lastSuccess() {
    throw new Error('backups are not expected here');
  },
  async listCopies() {
    throw new Error('backups are not expected here');
  },
  async restoreCopy() {
    throw new Error('backups are not expected here');
  },
  async runBackup() {
    throw new Error('backups are not expected here');
  },
};
