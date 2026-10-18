import 'dotenv/config';
import { Command, Flags } from '@oclif/core';

import type { LoggerPort } from '../../deploy/ports/logger.port.js';
import type { RemoteShellPort } from '../../deploy/ports/remote-shell.port.js';

import { CliLoggerAdapter } from '../../deploy/adapters/cli-logger.adapter.js';
import { OpenSshRemoteShellAdapter } from '../../deploy/adapters/openssh-remote-shell.adapter.js';
import { formatCopyTable, resolveBackupTarget } from '../../deploy/domain/backup-target.js';
import { loadConfig } from '../../deploy/domain/config.js';
import { createBackupAdapter } from '../../deploy/factories/adapter.factory.js';

export default class BackupList extends Command {
  static override description =
    'List the complete backup copies of a Coolify environment at its destination, newest first: id, UTC date, size and contents. Reads no destination secret.';
  static override examples = ['<%= config.bin %> backup list --env prod'];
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
    const { flags } = await this.parse(BackupList);

    let target;
    try {
      target = resolveBackupTarget(loadConfig(flags.config), flags.env);
    } catch (error) {
      return this.error((error as Error).message);
    }

    try {
      const backups = createBackupAdapter({ logger: this.createLogger(), remoteShell: this.createRemoteShell() });
      const copies = await backups.listCopies(target);

      if (copies.length === 0) {
        this.log(`No copies of ${flags.env} yet. Take one with "catalyst backup run --env ${flags.env}".`);
        return;
      }

      for (const line of formatCopyTable(copies)) {
        this.log(line);
      }
    } catch (error) {
      this.error((error as Error).message);
    }
  }
}
