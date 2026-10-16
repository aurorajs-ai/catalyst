import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { DeployKeyEntry } from './deploy-key.js';
import type { CoolifyServerTarget } from './deployment-resolver.js';

import { assertDeployKeyEntry } from './deploy-key.js';

/**
 * The declarations the playbook reads as extra vars. Secrets are not here: they
 * travel on the standard input of the run, see `ansible/coolify-server/run-playbook.sh`.
 */
export interface PlaybookVars {
  automatic_reboot: false | string;
  coolify_admin_email: string;
  coolify_admin_username: string;
  coolify_version: string;
  /** Public halves only: the `deploy` role writes exactly these `authorized_keys` entries. */
  deploy_keys: Array<{ environment: string; public_key: string }>;
  docker_address_pool: string;
  /** An action of the run (`provision --full-upgrade`), not a declaration of `aurora.yaml`. */
  full_upgrade: boolean;
  ssh_port: number;
}

export function buildPlaybookVars(
  target: CoolifyServerTarget,
  options: { deployKeys?: DeployKeyEntry[]; fullUpgrade?: boolean } = {},
): PlaybookVars {
  const deployKeys = options.deployKeys ?? [];
  const seen = new Set<string>();
  for (const entry of deployKeys) {
    assertDeployKeyEntry(entry);
    if (seen.has(entry.environment)) {
      throw new Error(`Two deploy keys were given for "${entry.environment}".`);
    }

    seen.add(entry.environment);
  }

  /* eslint-disable camelcase -- Ansible variable names are snake_case */
  return {
    automatic_reboot: target.automaticReboot,
    coolify_admin_email: target.admin.email,
    coolify_admin_username: target.admin.username,
    coolify_version: target.coolifyVersion,
    deploy_keys: [...deployKeys]
      .sort((a, b) => a.environment.localeCompare(b.environment))
      .map((entry) => ({ environment: entry.environment, public_key: entry.publicKey })),
    docker_address_pool: target.dockerAddressPool,
    full_upgrade: options.fullUpgrade ?? false,
    ssh_port: target.port,
  };
  /* eslint-enable camelcase */
}

/** Names the virtualenv directory on the server: new pins mean a new venv, unchanged pins reuse it. */
export function readRequirementsHash(bundleDir: string): string {
  const hash = createHash('sha256');
  for (const file of ['requirements.txt', 'requirements.yml']) {
    hash.update(readFileSync(join(bundleDir, file)));
  }

  return hash.digest('hex').slice(0, 12);
}

/** `src/` and `dist/` sit at the same depth, so the package root is three levels up from either. */
export function resolveBundleDir(): string {
  return fileURLToPath(new URL('../../../ansible/coolify-server', import.meta.url));
}
