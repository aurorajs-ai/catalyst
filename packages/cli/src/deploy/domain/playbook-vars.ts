import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { BackupDestination } from './backup-declaration.ts';
import type { DeployKeyEntry } from './deploy-key.ts';
import type { CoolifyServerTarget } from './deployment-resolver.ts';

import { deployIdentity } from './deploy-identity.ts';
import { assertDeployKeyEntry } from './deploy-key.ts';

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
  /** The identities of the run without `runner: true`: their runner service, account and directory are removed. */
  runner_absent: Array<{ account: string; identity: string }>;
  /** The environments of this run that declare `runner: true`. The registration token is a secret, not a variable. */
  runner_identities: Array<{ account: string; identity: string; name: string; repo_url: string }>;
  ssh_port: number;
}

const identityOf = (environment: CoolifyServerTarget['environments'][number]): string =>
  deployIdentity(environment.project.name, environment.name);

function buildBackupVars(
  target: CoolifyServerTarget,
  destination: BackupDestination | undefined,
): Pick<PlaybookVars, 'backup_known_hosts' | 'backup_schedules' | 'backup_unscheduled'> {
  const scheduled = target.environments.filter((environment) => environment.backups);
  const unscheduled = target.environments.filter((environment) => !environment.backups);
  // One aurora.yaml is one project: every environment of the server carries the same name.
  const [first] = scheduled;
  const knownHosts =
    destination?.type === 'sftp' && first ? [{ line: destination.hostKey, project: first.project.name }] : [];

  /* eslint-disable camelcase -- Ansible variable names are snake_case */
  return {
    backup_known_hosts: knownHosts,
    backup_schedules: scheduled
      .map((environment) => ({ identity: identityOf(environment), schedule: environment.backups!.schedule }))
      .sort((a, b) => a.identity.localeCompare(b.identity)),
    backup_unscheduled: unscheduled.map((environment) => identityOf(environment)).sort((a, b) => a.localeCompare(b)),
  };
  /* eslint-enable camelcase */
}

/**
 * Linux account names stop at 32 characters and an identity can be longer, so the account is a
 * fixed-length digest of it; the identity travels in the account's GECOS field.
 */
const runnerAccount = (identity: string): string =>
  `catalyst-runner-${createHash('sha256').update(identity).digest('hex').slice(0, 10)}`;

const byIdentity = (a: { identity: string }, b: { identity: string }): number => a.identity.localeCompare(b.identity);

function buildRunnerVars(target: CoolifyServerTarget): Pick<PlaybookVars, 'runner_absent' | 'runner_identities'> {
  const declared = target.environments.filter((environment) => environment.runner);
  const absent = target.environments.filter((environment) => !environment.runner);

  /* eslint-disable camelcase -- Ansible variable names are snake_case */
  return {
    runner_absent: absent
      .map((environment) => ({ account: runnerAccount(identityOf(environment)), identity: identityOf(environment) }))
      .sort(byIdentity),
    runner_identities: declared
      .map((environment) => ({
        account: runnerAccount(identityOf(environment)),
        identity: identityOf(environment),
        name: `${environment.project.name}-${environment.name}`,
        repo_url: `https://github.com/${environment.project.repo}`,
      }))
      .sort(byIdentity),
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
    ...buildRunnerVars(target),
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
