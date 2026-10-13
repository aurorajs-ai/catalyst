import type { DeployCredentials } from '../domain/model.js';
import type { DeployPorts } from '../services/deploy.service.js';
import type { ProvisionPorts } from '../services/provision.service.js';

import { CliLoggerAdapter } from '../adapters/cli-logger.adapter.js';
import {
  CoolifyPlatformAdapter,
  type CoolifyPlatformSecrets,
} from '../adapters/coolify-platform.adapter.js';
import { GithubCiCdAdapter } from '../adapters/github-cicd.adapter.js';
import { IonosDnsAdapter } from '../adapters/ionos-dns.adapter.js';
import { OpenSshRemoteShellAdapter } from '../adapters/openssh-remote-shell.adapter.js';
import { PleskHostingAdapter } from '../adapters/plesk-hosting.adapter.js';
import { SshKeygenAdapter } from '../adapters/ssh-keygen.adapter.js';

export function createAdapters(credentials: DeployCredentials): DeployPorts {
  const logger = new CliLoggerAdapter();

  return {
    cicd: new GithubCiCdAdapter(logger),
    dns: new IonosDnsAdapter(credentials.ionos, logger),
    hosting: new PleskHostingAdapter(credentials.plesk, logger),
    logger,
    ssh: new SshKeygenAdapter(),
  };
}

/** The Coolify secrets come from the environment only, never from `aurora.yaml`. */
export function readCoolifySecrets(): CoolifyPlatformSecrets {
  return {
    adminPassword: process.env.CATALYST_COOLIFY_ADMIN_PASSWORD || undefined,
    sudoPassword: process.env.CATALYST_SUDO_PASSWORD || undefined,
  };
}

export function createCoolifyAdapters(
  secrets: CoolifyPlatformSecrets,
): ProvisionPorts {
  const logger = new CliLoggerAdapter();
  const remoteShell = new OpenSshRemoteShellAdapter();

  return {
    logger,
    platform: new CoolifyPlatformAdapter({ logger, remoteShell, secrets }),
    remoteShell,
  };
}
