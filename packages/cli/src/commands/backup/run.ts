import 'dotenv/config';
import { Command, Flags } from '@oclif/core';

import type { LoggerPort } from '../../deploy/ports/logger.port.js';
import type { RemoteShellPort } from '../../deploy/ports/remote-shell.port.js';

import { CliLoggerAdapter } from '../../deploy/adapters/cli-logger.adapter.js';
import { OpenSshRemoteShellAdapter } from '../../deploy/adapters/openssh-remote-shell.adapter.js';
import { resolveBackupTarget } from '../../deploy/domain/backup-target.js';
import { loadConfig } from '../../deploy/domain/config.js';
import { createBackupAdapter } from '../../deploy/factories/adapter.factory.js';

export default class BackupRun extends Command {
  static override description =
    'Take a backup copy of a Coolify environment now: the same job as its timer. Prints the id of the new copy and exits zero only when the job succeeded. Reads no destination secret.';
  static override examples = ['<%= config.bin %> backup run --env prod'];
  static override flags = {
    config: Flags.string({
      char: 'c',
      default: './aurora.yaml',
      description: 'Path to aurora.yaml config file',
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
    const { flags } = await this.parse(BackupRun);

    let target;
    try {
      target = resolveBackupTarget(loadConfig(flags.config), flags.env);
    } catch (error) {
      return this.error((error as Error).message);
    }

    const logger = this.createLogger();
    try {
      const backups = createBackupAdapter({ logger, remoteShell: this.createRemoteShell() });
      const copy = await backups.runBackup(target);
      this.log(`Backup copy ${copy.id} of ${flags.env} is complete.`);
    } catch (error) {
      logger.logError(`Backup of ${flags.env} failed`, error);
      this.error((error as Error).message);
    }
  }
}
