import 'dotenv/config';
import { Command, Flags } from '@oclif/core';

import { loadConfig } from '../../deploy/domain/config.js';
import { resolveDeployment } from '../../deploy/domain/deployment-resolver.js';
import { resolveEnvironments } from '../../deploy/domain/plan-builder.js';
import {
  createCoolifyAdapters,
  readCoolifySecrets,
} from '../../deploy/factories/adapter.factory.js';
import { ProvisionService } from '../../deploy/services/provision.service.js';

export default class ProvisionAudit extends Command {
  static override description =
    'Compare Coolify servers with the state aurora.yaml declares, without changing them. Exits non-zero on drift or when an expected port state is violated.';
  static override examples = [
    '<%= config.bin %> provision audit',
    '<%= config.bin %> provision audit --env prod',
  ];
  static override flags = {
    config: Flags.string({
      char: 'c',
      default: './aurora.yaml',
      description: 'Path to aurora.yaml config file',
    }),
    env: Flags.string({
      description: 'Audit only this environment (e.g. dev, qa, prod)',
    }),
  };

  protected createService(): ProvisionService {
    const secrets = readCoolifySecrets();
    return new ProvisionService(createCoolifyAdapters(secrets), {
      adminPasswordSet: Boolean(secrets.adminPassword),
    });
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(ProvisionAudit);

    const config = loadConfig(flags.config);
    const environments = resolveEnvironments(config, flags.env);

    let deployment;
    try {
      deployment = resolveDeployment(config, environments);
    } catch (error) {
      return this.error((error as Error).message);
    }

    if (deployment.provider !== 'coolify') {
      return this.error(
        `provision audit supports coolify; deployment.provider is "${deployment.provider}".`,
      );
    }

    let report;
    try {
      report = await this.createService().audit(deployment.servers, {
        backupDestination: deployment.backupDestination,
      });
    } catch (error) {
      return this.error((error as Error).message);
    }

    if (!report.clean) {
      return this.error(
        'The audit found drift or a port that violates the expected state; see the warnings above.',
      );
    }

    this.log('No drift: every server matches aurora.yaml.');
  }
}
