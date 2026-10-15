import 'dotenv/config';
import { Command, Flags } from '@oclif/core';

import type { AuroraConfig } from '../../deploy/domain/config.js';
import type {
  CoolifyServerTarget,
  ResolvedDeployment,
} from '../../deploy/domain/deployment-resolver.js';
import type { LoggerPort } from '../../deploy/ports/logger.port.js';
import type { EnsureOptions } from '../../deploy/ports/platform.port.js';

import { loadConfig } from '../../deploy/domain/config.js';
import { loadCredentials } from '../../deploy/domain/credentials.js';
import { resolveDeployment } from '../../deploy/domain/deployment-resolver.js';
import {
  buildPlans,
  resolveEnvironments,
} from '../../deploy/domain/plan-builder.js';
import { resolvePlanFiles } from '../../deploy/domain/plan-resolver.js';
import {
  createAdapters,
  createCoolifyAdapters,
  readCoolifySecrets,
} from '../../deploy/factories/adapter.factory.js';
import { DeployService } from '../../deploy/services/deploy.service.js';
import { ProvisionService } from '../../deploy/services/provision.service.js';

export default class Provision extends Command {
  static override description =
    'Provision Aurora project infrastructure (DNS + Hosting + CI/CD secrets).';
  static override examples = [
    '<%= config.bin %> provision --ftp-password s3cret',
    '<%= config.bin %> provision --env dev --target back',
    '<%= config.bin %> provision --skip-dns --skip-cicd',
    'FTP_PASSWORD=x aurora provision          # global password for all envs',
    'DEV_FTP_PASSWORD=x PROD_FTP_PASSWORD=y aurora provision  # per-env passwords',
  ];
  static override flags = {
    config: Flags.string({
      char: 'c',
      default: './aurora.yaml',
      description: 'Path to aurora.yaml config file',
    }),
    'db-password': Flags.string({
      description:
        'Global DB password (fallback). Per-env: DEV_DB_PASSWORD, PROD_DB_PASSWORD, etc.',
      env: 'DB_PASSWORD',
    }),
    env: Flags.string({
      description: 'Provision only this environment (e.g. dev, qa, prod)',
    }),
    'ftp-password': Flags.string({
      description:
        'Global FTP password (fallback). Per-env: DEV_FTP_PASSWORD, PROD_FTP_PASSWORD, etc.',
      env: 'FTP_PASSWORD',
    }),
    'full-upgrade': Flags.boolean({
      default: false,
      description:
        'Coolify only: besides the security updates, upgrade every installed package. This can upgrade Docker, which restarts Coolify and every application on the server.',
    }),
    'plesk-ssh-user': Flags.string({
      default: 'root',
      description: 'SSH user for Plesk server commands',
      env: 'PLESK_SSH_USER',
    }),
    'skip-cicd': Flags.boolean({
      default: false,
      description: 'Skip CI/CD secrets/variables setup',
    }),
    'skip-dns': Flags.boolean({
      default: false,
      description: 'Skip DNS record creation',
    }),
    'skip-hosting': Flags.boolean({
      default: false,
      description: 'Skip Plesk hosting setup',
    }),
    'skip-ssh': Flags.boolean({
      default: false,
      description: 'Skip SSH key generation and installation',
    }),
    target: Flags.string({
      description: 'Provision only this target (back or front)',
      options: ['back', 'front'],
    }),
  };

  protected createService(): { logger: LoggerPort; service: ProvisionService } {
    const secrets = readCoolifySecrets();
    const ports = createCoolifyAdapters(secrets);
    const service = new ProvisionService(ports, {
      adminPasswordSet: Boolean(secrets.adminPassword),
    });

    return { logger: ports.logger, service };
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(Provision);

    const config = loadConfig(flags.config);
    const environments = resolveEnvironments(config, flags.env);

    const deployment = this.resolveDeployment(config, environments);
    if (deployment.provider === 'coolify') {
      await this.provisionCoolify(deployment.servers, {
        fullUpgrade: flags['full-upgrade'],
      });
      return;
    }

    if (flags['full-upgrade']) {
      this.error('--full-upgrade applies only to deployment.provider coolify.');
    }

    const envFtpPasswords = scanEnvPasswords(environments, 'FTP_PASSWORD');
    const envDbPasswords = scanEnvPasswords(environments, 'DB_PASSWORD');

    const plans = buildPlans(
      config,
      environments,
      {
        dbPassword: flags['db-password'],
        envDbPasswords,
        envFtpPasswords,
        ftpPassword: flags['ftp-password'],
        pleskSshUser: flags['plesk-ssh-user'],
        skipCicd: flags['skip-cicd'],
        skipDns: flags['skip-dns'],
        skipHosting: flags['skip-hosting'],
        skipSsh: flags['skip-ssh'],
      },
      flags.target,
    );

    if (plans.length === 0) {
      this.error('No deployment plans generated. Check your config and flags.');
    }

    const credentials = loadCredentials({
      skipDns: flags['skip-dns'],
      skipHosting: flags['skip-hosting'],
    });
    const adapters = createAdapters(credentials);
    const service = new DeployService(adapters);

    if (!flags['skip-cicd']) {
      await adapters.cicd.verifyAuth();
    }

    for (const plan of plans) {
      const { keysGenerated, warnings } = resolvePlanFiles(plan);

      if (keysGenerated) {
        this.log(`OAuth keys generated in ${plan.dir}/`);
      }

      for (const w of warnings) {
        this.warn(w);
      }

      try {
        await service.execute(plan); // eslint-disable-line no-await-in-loop
      } catch (error) {
        const label = `[${plan.environment}/${plan.target}]`;
        adapters.logger.logError(
          `Deploy failed ${label} — ${plan.domain}`,
          error,
        );
        this.error(
          `Error en el despliegue ${label} de ${plan.domain}. Revisa ${adapters.logger.logFilePath} para más detalles.`,
        );
      }
    }
  }

  private async provisionCoolify(
    servers: CoolifyServerTarget[],
    options: EnsureOptions,
  ): Promise<void> {
    const { logger, service } = this.createService();

    try {
      await service.provision(servers, options);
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

function scanEnvPasswords(
  environments: string[],
  suffix: string,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const env of environments) {
    const key = `${env.toUpperCase()}_${suffix}`;
    const value = process.env[key];
    if (value) {
      result[env] = value;
    }
  }

  return result;
}
