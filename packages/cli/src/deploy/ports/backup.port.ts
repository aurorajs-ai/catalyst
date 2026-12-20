import type { BackupCopy } from '../domain/backup-entry-point.ts';
import type { CoolifyEnvironmentTarget } from '../domain/deployment-resolver.ts';
import type { ApplicationResources } from './application.port.ts';
import type { PlatformItem } from './platform.port.ts';

export type { BackupCopy } from '../domain/backup-entry-point.ts';

/**
 * Port for the backups of one environment: setting them up on its server, listing and taking
 * copies, restoring one, and reading the last successful one. It speaks intent: the script, the
 * remote shell and the Coolify session stay in the adapter.
 *
 * Secret contract: the destination secrets come in through the adapter's constructor, only for a
 * `provision` run; the commands that list, run and restore build the adapter without them. No
 * secret (destination credentials, encryption password, the restore token) is ever part of a
 * result, a log line or an error message.
 *
 * `ensureBackups` is idempotent: it reports an item only when it wrote something. A failing
 * `runBackup` or `restoreCopy` rejects, naming the step that failed.
 */
export interface BackupPort {
  /** Writes the project's destination configuration (once per server) and the environment's settings. */
  ensureBackups(target: CoolifyEnvironmentTarget, resources: ApplicationResources): Promise<PlatformItem[]>;
  /** The last successful copy recorded on the server; it never contacts the destination. */
  lastSuccess(target: CoolifyEnvironmentTarget): Promise<BackupCopy | undefined>;
  /** The complete copies at the destination, newest first. */
  listCopies(target: CoolifyEnvironmentTarget): Promise<BackupCopy[]>;
  /** Replaces what the copy holds with its content, without a prompt. */
  restoreCopy(target: CoolifyEnvironmentTarget, copyId: string): Promise<void>;
  /** The same job as the timer. */
  runBackup(target: CoolifyEnvironmentTarget): Promise<{ id: string }>;
}
