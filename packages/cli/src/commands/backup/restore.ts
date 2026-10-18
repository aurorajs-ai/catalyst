import 'dotenv/config';
import { Command, Flags } from '@oclif/core';

import type { LoggerPort } from '../../deploy/ports/logger.port.js';
import type { RemoteShellPort } from '../../deploy/ports/remote-shell.port.js';

import { CliLoggerAdapter } from '../../deploy/adapters/cli-logger.adapter.js';
import { OpenSshRemoteShellAdapter } from '../../deploy/adapters/openssh-remote-shell.adapter.js';
import { assertCopyId } from '../../deploy/domain/backup-entry-point.js';
import { resolveBackupTarget } from '../../deploy/domain/backup-target.js';
import { loadConfig } from '../../deploy/domain/config.js';
import { createBackupAdapter } from '../../deploy/factories/adapter.factory.js';

export default class BackupRestore extends Command {
  static override description =
    'Restore a backup copy into the same Coolify environment: the database (when the copy holds one) and the uploaded files are REPLACED by the copy, with no confirmation prompt. The backend is stopped during the restore and started again. Running it again with the same copy is safe. Reads no destination secret.';
  static override examples = ['<%= config.bin %> backup restore --env prod --copy 7k2m9qx4ab'];
  static override flags = {
    config: Flags.string({
      char: 'c',
      default: './aurora.yaml',
      description: 'Path to aurora.yaml config file',
    }),
    copy: Flags.string({
      description: 'Id of the copy to restore (see "backup list")',
      required: true,
    }),
    env: Flags.string({
      description: 'Environment that declares backups (e.g. prod)',
      required: true,
    }),
  };

  protected createLogger(): LoggerPort {
    return new CliLoggerAdapter();
  }

  protected createRemoteShell(): RemoteShellPort {
    return new OpenSshRemoteShellAdapter();
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(BackupRestore);

    try {
      assertCopyId(flags.copy);
    } catch (error) {
      return this.error((error as Error).message);
    }

    let target;
    try {
      target = resolveBackupTarget(loadConfig(flags.config), flags.env);
    } catch (error) {
      return this.error((error as Error).message);
    }

    const logger = this.createLogger();
    try {
      const backups = createBackupAdapter({ logger, remoteShell: this.createRemoteShell() });
      await backups.restoreCopy(target, flags.copy);
      logger.success(`Restored copy ${flags.copy} into ${flags.env}.`);
    } catch (error) {
      logger.logError(`Restore of ${flags.copy} into ${flags.env} failed`, error);
      this.error((error as Error).message);
    }
  }
}
