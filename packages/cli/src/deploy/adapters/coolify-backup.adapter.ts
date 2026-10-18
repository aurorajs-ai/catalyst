import type { BackupDestination } from '../domain/backup-declaration.js';
import type { BackupDestinationSecrets } from '../domain/backup-secrets.js';
import type { CoolifyEnvironmentTarget } from '../domain/deployment-resolver.js';
import type { Privilege } from '../domain/privilege.js';
import type { ApplicationResources } from '../ports/application.port.js';
import type { BackupCopy, BackupPort } from '../ports/backup.port.js';
import type { LoggerPort } from '../ports/logger.port.js';
import type { PlatformItem } from '../ports/platform.port.js';
import type { RemoteRunResult, RemoteShellPort } from '../ports/remote-shell.port.js';

import {
  assertCopyId,
  backupExitError,
  type BackupSubcommand,
  buildBackupArgv,
  parseConfigureResult,
  parseCopyList,
  parseLastSuccess,
  parseRunCopyId,
} from '../domain/backup-entry-point.js';
import { renderRcloneConfig } from '../domain/backup-rclone-config.js';
import { renderEnvironmentSettings } from '../domain/backup-settings.js';
import { closeSession, detectPrivilege, openSession } from './coolify-session.js';

const SHORT_TIMEOUT_MS = 5 * 60_000;
const LONG_TIMEOUT_MS = 4 * 60 * 60_000;

export interface CoolifyBackupAdapterOptions {
  /** The declared destination (public values). */
  destination?: BackupDestination;
  logger: LoggerPort;
  remoteShell: RemoteShellPort;
  secrets: {
    /** Present only in a `provision` run: `list`, `run` and `restore` never read a destination secret. */
    destination?: BackupDestinationSecrets;
    sudoPassword?: string;
  };
}

interface ScriptCall {
  copyId?: string;
  privilege: Privilege;
  stdin?: string;
  subcommand: BackupSubcommand;
  subject: string;
  target: CoolifyEnvironmentTarget;
  timeoutMs: number;
}

/**
 * Drives `catalyst-backup` on the server over `RemoteShellPort`: every payload (the destination
 * configuration, the environment settings, the restore token) travels on stdin after the sudo
 * password head, and argv holds only constants and validated names.
 */
export class CoolifyBackupAdapter implements BackupPort {
  /** `host:port/project` of the destinations already written in this run. */
  private readonly configured = new Set<string>();
  private readonly options: CoolifyBackupAdapterOptions;

  constructor(options: CoolifyBackupAdapterOptions) {
    this.options = options;
  }

  async ensureBackups(
    target: CoolifyEnvironmentTarget,
    resources: ApplicationResources,
  ): Promise<PlatformItem[]> {
    const { destination, secrets } = this.options;
    if (!destination || !secrets.destination) {
      throw new Error(
        'The backup adapter was built without the destination secrets: only a provision run configures backups.',
      );
    }

    const { backups } = target;
    if (!backups) {
      throw new Error(`The environment ${target.name} declares no backups.`);
    }

    const privilege = await this.privilege(target);
    const items: PlatformItem[] = [];
    const project = target.project.name;
    const destinationKey = `${target.server.host}:${target.server.port}/${project}`;

    if (!this.configured.has(destinationKey)) {
      const written = await this.configure(target, privilege, 'configure-destination', project, renderRcloneConfig({
        destination,
        project,
        secrets: secrets.destination,
      }));
      this.configured.add(destinationKey);
      if (written) {
        items.push({ area: 'backup', description: `wrote the destination configuration of ${project}` });
      }
    }

    const common = {
      backendUuid: resources.backendUuid,
      encrypted: destination.encryption,
      retentionDays: backups.retentionDays,
    };
    const { database } = target.back;
    const settings =
      backups.contents === 'db+files'
        ? renderEnvironmentSettings({
            ...common,
            contents: 'db+files',
            postgres: {
              database: database!.name,
              user: database!.user,
              uuid: resources.postgresUuid!,
            },
          })
        : renderEnvironmentSettings({ ...common, contents: 'files' });

    if (await this.configure(target, privilege, 'configure-environment', identityOf(target), settings)) {
      items.push({ area: 'backup', description: `wrote the backup settings of ${target.name}` });
    }

    return items;
  }

  async lastSuccess(target: CoolifyEnvironmentTarget): Promise<BackupCopy | undefined> {
    const result = await this.call({
      privilege: await this.privilege(target),
      subcommand: 'last',
      subject: identityOf(target),
      target,
      timeoutMs: SHORT_TIMEOUT_MS,
    });

    return parseLastSuccess(result.stdout);
  }

  async listCopies(target: CoolifyEnvironmentTarget): Promise<BackupCopy[]> {
    const result = await this.call({
      privilege: await this.privilege(target),
      subcommand: 'list',
      subject: identityOf(target),
      target,
      timeoutMs: SHORT_TIMEOUT_MS,
    });

    return parseCopyList(result.stdout);
  }

  async restoreCopy(target: CoolifyEnvironmentTarget, copyId: string): Promise<void> {
    assertCopyId(copyId);
    const { remoteShell } = this.options;
    const privilege = await this.privilege(target);
    // The least privilege M1 and M2 measured; the token lives for this one call.
    const session = await openSession(remoteShell, target.server, privilege, ['deploy', 'write', 'read']);
    let failure: unknown;

    try {
      const result = await this.call({
        copyId,
        privilege,
        stdin: `${session.token}\n`,
        subcommand: 'restore',
        subject: identityOf(target),
        target,
        timeoutMs: LONG_TIMEOUT_MS,
      });
      this.logSteps(result);
    } catch (error) {
      failure = error;
    }

    try {
      await closeSession(remoteShell, target.server, privilege, session.id);
    } catch (error) {
      if (failure === undefined) {
        failure = error;
      } else {
        this.options.logger.warn(`The session token on ${target.server.host} could not be revoked: ${(error as Error).message}`);
      }
    }

    if (failure !== undefined) {
      throw failure;
    }
  }

  async runBackup(target: CoolifyEnvironmentTarget): Promise<{ id: string }> {
    const result = await this.call({
      privilege: await this.privilege(target),
      subcommand: 'run',
      subject: identityOf(target),
      target,
      timeoutMs: LONG_TIMEOUT_MS,
    });
    this.logSteps(result);

    return { id: parseRunCopyId(result.stdout) };
  }

  /** Runs a script call and turns a non-zero exit into its error. */
  private async call(call: ScriptCall): Promise<RemoteRunResult> {
    const { copyId, privilege, stdin, subcommand, subject, target, timeoutMs } = call;
    const payload = `${privilege.stdinHead}${stdin ?? ''}`;
    const result = await this.options.remoteShell.run({
      argv: [...privilege.prefix, ...buildBackupArgv({ copyId, subcommand, subject })],
      stdin: payload === '' ? undefined : payload,
      target: target.server,
      timeoutMs,
    });

    if (result.exitCode !== 0) {
      throw backupExitError(result.exitCode, {
        copyId,
        environment: target.name,
        host: target.server.host,
        stderr: result.stderr,
        stdout: result.stdout,
      });
    }

    return result;
  }

  /** Writes one configuration; true when the script wrote it, false when it was already there. */
  private async configure(
    target: CoolifyEnvironmentTarget,
    privilege: Privilege,
    subcommand: 'configure-destination' | 'configure-environment',
    subject: string,
    stdin: string,
  ): Promise<boolean> {
    const result = await this.call({ privilege, stdin, subcommand, subject, target, timeoutMs: SHORT_TIMEOUT_MS });

    return parseConfigureResult(result.stdout) === 'WRITTEN';
  }

  /** The script prints one line per step: none holds a secret. */
  private logSteps(result: RemoteRunResult): void {
    for (const line of result.stdout.split('\n')) {
      if (line.trim() !== '') {
        this.options.logger.info(line);
      }
    }
  }

  private async privilege(target: CoolifyEnvironmentTarget): Promise<Privilege> {
    return detectPrivilege(this.options.remoteShell, target.server, this.options.secrets.sudoPassword);
  }
}

function identityOf(target: CoolifyEnvironmentTarget): string {
  return `${target.project.name}.${target.name}`;
}
