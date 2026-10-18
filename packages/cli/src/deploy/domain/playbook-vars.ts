import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { BackupDestination } from './backup-declaration.js';
import type { DeployKeyEntry } from './deploy-key.js';
import type { CoolifyServerTarget } from './deployment-resolver.js';

import { deployIdentity } from './deploy-identity.js';
import { assertDeployKeyEntry } from './deploy-key.js';

/**
 * The declarations the playbook reads as extra vars. Secrets are not here: they
 * travel on the standard input of the run, see `ansible/coolify-server/run-playbook.sh`.
 */
export interface PlaybookVars {
  automatic_reboot: false | string;
  /** Public data only: the declared host key line, once per project, for an sftp destination. */
  backup_known_hosts: Array<{ line: string; project: string }>;
  /** The environments of this run that declare backups. */
  backup_schedules: Array<{ identity: string; schedule: string }>;
  /** The environments of this run that do not: their timers are removed. */
  backup_unscheduled: string[];
  coolify_admin_email: string;
  coolify_admin_username: string;
  coolify_version: string;
  /** Public halves only: the `deploy` role writes exactly these `authorized_keys` entries. */
  deploy_keys: Array<{ identity: string; public_key: string }>;
  docker_address_pool: string;
  /** An action of the run (`provision --full-upgrade`), not a declaration of `aurora.yaml`. */
  full_upgrade: boolean;
  ssh_port: number;
}

function buildBackupVars(
  target: CoolifyServerTarget,
  destination: BackupDestination | undefined,
): Pick<PlaybookVars, 'backup_known_hosts' | 'backup_schedules' | 'backup_unscheduled'> {
  const schedules = new Map<string, string>();
  const unscheduled = new Set<string>();
  const projects = new Set<string>();

  for (const environment of target.environments) {
    const identity = deployIdentity(environment.project.name, environment.name);

    if (!environment.backups) {
      unscheduled.add(identity);
      continue;
    }

    if (schedules.has(identity)) {
      throw new Error(`Two backup schedules were given for "${identity}".`);
    }

    schedules.set(identity, environment.backups.schedule);
    projects.add(environment.project.name);
  }

  const knownHosts =
    destination?.type === 'sftp'
      ? [...projects].sort().map((project) => ({ line: destination.hostKey, project }))
      : [];

  /* eslint-disable camelcase -- Ansible variable names are snake_case */
  return {
    backup_known_hosts: knownHosts,
    backup_schedules: [...schedules]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([identity, schedule]) => ({ identity, schedule })),
    backup_unscheduled: [...unscheduled].sort((a, b) => a.localeCompare(b)),
  };
  /* eslint-enable camelcase */
}

export function buildPlaybookVars(
  target: CoolifyServerTarget,
  options: {
    backupDestination?: BackupDestination;
    deployKeys?: DeployKeyEntry[];
    fullUpgrade?: boolean;
  } = {},
): PlaybookVars {
  const deployKeys = options.deployKeys ?? [];
  const seen = new Set<string>();
  for (const entry of deployKeys) {
    assertDeployKeyEntry(entry);
    if (seen.has(entry.identity)) {
      throw new Error(`Two deploy keys were given for "${entry.identity}".`);
    }

    seen.add(entry.identity);
  }

  /* eslint-disable camelcase -- Ansible variable names are snake_case */
  return {
    automatic_reboot: target.automaticReboot,
    ...buildBackupVars(target, options.backupDestination),
    coolify_admin_email: target.admin.email,
    coolify_admin_username: target.admin.username,
    coolify_version: target.coolifyVersion,
    deploy_keys: [...deployKeys]
      .sort((a, b) => a.identity.localeCompare(b.identity))
      .map((entry) => ({ identity: entry.identity, public_key: entry.publicKey })),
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
