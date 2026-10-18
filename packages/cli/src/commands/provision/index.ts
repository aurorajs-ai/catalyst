import 'dotenv/config';
import { Command, Flags } from '@oclif/core';

import type { AuroraConfig } from '../../deploy/domain/config.js';
import type { ResolvedDeployment } from '../../deploy/domain/deployment-resolver.js';
import type { CiCdPort } from '../../deploy/ports/cicd.port.js';
import type { LoggerPort } from '../../deploy/ports/logger.port.js';
import type { RemoteShellPort } from '../../deploy/ports/remote-shell.port.js';
import type { ProvisionRun } from '../../deploy/services/provision.service.js';

import { OpenSshRemoteShellAdapter } from '../../deploy/adapters/openssh-remote-shell.adapter.js';
import { loadConfig } from '../../deploy/domain/config.js';
import { resolveDeployment } from '../../deploy/domain/deployment-resolver.js';
import { resolveEnvironments } from '../../deploy/domain/environments.js';
import {
  type BackupInputsIo,
  type CoolifyInputsIo,
  createCoolifyAdapters,
  createCoolifyRun,
  createGithubCicd,
  defaultBackupInputsIo,
  defaultCoolifyInputsIo,
  readBackupSecrets,
  readCoolifyAppSecrets,
  readCoolifySecrets,
} from '../../deploy/factories/adapter.factory.js';
import { ProvisionService } from '../../deploy/services/provision.service.js';

export default class Provision extends Command {
  static override description =
    'Provision Aurora project infrastructure on Coolify: the server layer and the application layer (project, PostgreSQL and Redis if declared, both applications, their variables, the deploy trigger and its GitHub secret and variables).';
  static override examples = [
    '<%= config.bin %> provision --env dev',
    'CATALYST_GHCR_TOKEN=ghp_x <%= config.bin %> provision --env prod   # servers and applications',
  ];
  static override flags = {
    config: Flags.string({
      char: 'c',
      default: './aurora.yaml',
      description: 'Path to aurora.yaml config file',
    }),
    env: Flags.string({
      description: 'Provision only this environment (e.g. dev, qa, prod)',
    }),
    'full-upgrade': Flags.boolean({
      default: false,
      description:
        'Besides the security updates, upgrade every installed package. This can upgrade Docker, which restarts Coolify and every application on the server.',
    }),
  };

  protected backupInputsIo(): BackupInputsIo {
    return defaultBackupInputsIo();
  }

  /** The GitHub side of the deploy trigger. */
  protected createCicd(logger: LoggerPort): CiCdPort {
    return createGithubCicd(logger);
  }

  protected createRemoteShell(): RemoteShellPort {
    return new OpenSshRemoteShellAdapter();
  }

  protected createService(): { logger: LoggerPort; service: ProvisionService } {
    const secrets = readCoolifySecrets();
    const ports = createCoolifyAdapters(secrets);
    const service = new ProvisionService(ports, {
      adminPasswordSet: Boolean(secrets.adminPassword),
    });

    return { logger: ports.logger, service };
  }

  protected inputsIo(): CoolifyInputsIo {
    return defaultCoolifyInputsIo();
  }

  /**
   * Reads every local input and builds the application layer. It runs before the service makes
   * its first remote call, so a missing file, key, token or GitHub login stops the run untouched.
   */
  protected async prepareRun(
    deployment: Extract<ResolvedDeployment, { provider: 'coolify' }>,
    logger: LoggerPort,
    fullUpgrade: boolean,
  ): Promise<ProvisionRun> {
    // Every local input, the backup destination secrets included, is read before the first remote call.
    const secrets = readCoolifyAppSecrets(deployment, this.inputsIo());
    const backupSecrets = readBackupSecrets(deployment, this.backupInputsIo());

    return createCoolifyRun({
      backupSecrets,
      cicd: this.createCicd(logger),
      deployment,
      fullUpgrade,
      logger,
      platformSecrets: readCoolifySecrets(),
      remoteShell: this.createRemoteShell(),
      secrets,
    });
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(Provision);

    const config = loadConfig(flags.config);
    const environments = resolveEnvironments(config, flags.env);

    const deployment = this.resolveDeployment(config, environments);
    await this.provisionCoolify(deployment, flags['full-upgrade']);
  }

  private async provisionCoolify(
    deployment: Extract<ResolvedDeployment, { provider: 'coolify' }>,
    fullUpgrade: boolean,
  ): Promise<void> {
    const { logger, service } = this.createService();

    try {
      const run = await this.prepareRun(deployment, logger, fullUpgrade);
      await service.provision(deployment.servers, run);
    } catch (error) {
      logger.logError('Coolify provisioning failed', error);
      this.error((error as Error).message);
    }
  }

  private resolveDeployment(
    config: AuroraConfig,
    environments: string[],
  ): ResolvedDeployment {
    try {
      return resolveDeployment(config, environments);
    } catch (error) {
      return this.error((error as Error).message);
    }
  }
}
