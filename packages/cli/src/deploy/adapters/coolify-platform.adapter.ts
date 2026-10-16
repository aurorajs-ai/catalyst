import { basename } from 'node:path';

import type { DeployKeyEntry } from '../domain/deploy-key.js';
import type { CoolifyServerTarget } from '../domain/deployment-resolver.js';
import type { LoggerPort } from '../ports/logger.port.js';
import type {
  AuditOptions,
  EnsureOptions,
  PlatformAudit,
  PlatformItem,
  PlatformPort,
  PlatformResult,
} from '../ports/platform.port.js';
import type {
  RemoteRunResult,
  RemoteShellPort,
  RemoteTarget,
} from '../ports/remote-shell.port.js';

import { assertCoolifyAdminPassword } from '../domain/admin-password.js';
import { parseAnsibleRecap, splitTaskName } from '../domain/ansible-recap.js';
import { parseDeployKeyEntries } from '../domain/deploy-key.js';
import {
  buildPlaybookVars,
  readRequirementsHash,
  resolveBundleDir,
} from '../domain/playbook-vars.js';
import {
  checkPreflight,
  parsePreflight,
  parseRootUserState,
  PREFLIGHT_PROBE_SCRIPT,
  ROOT_USER_PROBE_SCRIPT,
  type SudoMode,
} from '../domain/preflight.js';

const LOCK_FILE = '/run/lock/catalyst-provision.lock';
/** `flock -E`: a distinct exit code, so a busy lock is not confused with an ansible failure. */
const LOCK_BUSY_EXIT = 75;
/** Both the bootstrap and the playbook hold this lock, so two runs never overlap on a server. */
const LOCK_COMMAND = ['flock', '-n', '-E', String(LOCK_BUSY_EXIT), LOCK_FILE];
const VENV_ROOT = '/opt/catalyst/ansible';
/** Inside the deploy account's 0700 home: only root reads it. */
const DEPLOY_ENTRIES_FILE = '/var/lib/catalyst-deploy/.ssh/authorized_keys';
/** Fixed script, the path is its first argument: a missing file exits 3, which sudo and cat never use. */
const READ_ENTRIES_SCRIPT = '[ -e "$1" ] || exit 3; cat -- "$1"';
const MISSING_FILE_EXIT = 3;
const ADMIN_PASSWORD_ENV_VAR = 'CATALYST_COOLIFY_ADMIN_PASSWORD';

const PROBE_TIMEOUT_MS = 60_000;
const BOOTSTRAP_TIMEOUT_MS = 10 * 60_000;
const PLAYBOOK_TIMEOUT_MS = 30 * 60_000;
const STDERR_TAIL_LINES = 15;
const FAILURE_MESSAGE_LIMIT = 2000;

export interface CoolifyPlatformSecrets {
  /** Required only when the Coolify root user does not exist yet. */
  adminPassword?: string;
  /** Required only when the SSH user's sudo asks for a password. */
  sudoPassword?: string;
}

export interface CoolifyPlatformAdapterOptions {
  /** Directory of the playbook bundle; defaults to the one shipped in the package. */
  bundleDir?: string;
  logger: LoggerPort;
  remoteShell: RemoteShellPort;
  secrets: CoolifyPlatformSecrets;
}

type Mode = 'audit' | 'ensure';

interface Privilege {
  /** Words that put a command in root context. */
  prefix: string[];
  /** The first stdin line `sudo -S` consumes, or an empty string. */
  stdinHead: string;
}

function stderrTail(stderr: string): string {
  return stderr.trim().split('\n').slice(-STDERR_TAIL_LINES).join('\n');
}

function toRemoteTarget(target: CoolifyServerTarget): RemoteTarget {
  return {
    host: target.host,
    port: target.port,
    privateKeyPath: target.privateKeyPath,
    user: target.user,
  };
}

/**
 * Applies and audits the Coolify server layer by running the Ansible bundle
 * shipped in `ansible/coolify-server/` on the target itself (local connection).
 *
 * Secrets reach the server only through stdin: the sudo password as the first
 * line (consumed by `sudo -S`), then one JSON line the bundle wrapper turns into
 * environment variables of the playbook run.
 */
export class CoolifyPlatformAdapter implements PlatformPort {
  private readonly bundleDir: string;
  private readonly logger: LoggerPort;
  private readonly remoteShell: RemoteShellPort;
  private readonly secrets: CoolifyPlatformSecrets;

  constructor(options: CoolifyPlatformAdapterOptions) {
    this.bundleDir = options.bundleDir ?? resolveBundleDir();
    this.logger = options.logger;
    this.remoteShell = options.remoteShell;
    this.secrets = options.secrets;
  }

  async auditPlatform(
    target: CoolifyServerTarget,
    options?: AuditOptions,
  ): Promise<PlatformAudit> {
    return {
      drifted: await this.execute(target, 'audit', {
        deployKeys: options?.deployKeys ?? [],
        fullUpgrade: false,
      }),
    };
  }

  async ensurePlatform(
    target: CoolifyServerTarget,
    options?: EnsureOptions,
  ): Promise<PlatformResult> {
    return {
      changed: await this.execute(target, 'ensure', {
        deployKeys: options?.deployKeys ?? [],
        fullUpgrade: options?.fullUpgrade ?? false,
      }),
    };
  }

  /**
   * A missing file is a server that was never provisioned: no entries yet. Any other failure
   * (wrong sudo password, permissions) throws, so it never reads as "rotate every key".
   */
  async readDeployKeys(target: CoolifyServerTarget): Promise<DeployKeyEntry[]> {
    const remote = toRemoteTarget(target);
    const privilege = this.privilegeFor(await this.preflight(target, remote));
    const result = await this.remoteShell.run({
      argv: [...privilege.prefix, 'sh', '-c', READ_ENTRIES_SCRIPT, 'sh', DEPLOY_ENTRIES_FILE],
      stdin: privilege.stdinHead || undefined,
      target: remote,
      timeoutMs: PROBE_TIMEOUT_MS,
    });

    if (result.exitCode === MISSING_FILE_EXIT) {
      return [];
    }

    this.assertSuccess(result, `Reading ${DEPLOY_ENTRIES_FILE}`, target);

    return parseDeployKeyEntries(result.stdout);
  }

  private assertBusy(
    result: RemoteRunResult,
    mode: 'provision' | Mode,
    target: CoolifyServerTarget,
  ): void {
    if (result.exitCode === LOCK_BUSY_EXIT) {
      throw new Error(
        `Cannot ${mode === 'audit' ? 'audit' : 'provision'} ${target.host}: another provisioning run is in progress on that server.`,
      );
    }
  }

  private assertSuccess(
    result: RemoteRunResult,
    what: string,
    target: CoolifyServerTarget,
  ): void {
    if (result.exitCode !== 0) {
      throw new Error(
        `${what} failed on ${target.host} (exit ${result.exitCode}): ${stderrTail(result.stderr)}`,
      );
    }
  }

  /** The audit must not install anything, so a missing environment is reported, not repaired. */
  private async assertVenvExists(
    target: CoolifyServerTarget,
    remote: RemoteTarget,
  ): Promise<void> {
    const result = await this.remoteShell.run({
      argv: ['test', '-f', `${this.venvDir()}/.complete`],
      target: remote,
      timeoutMs: PROBE_TIMEOUT_MS,
    });

    if (result.exitCode !== 0) {
      throw new Error(
        `Cannot audit ${target.host}: it has no Ansible environment for the versions pinned by this CLI. Either the server was never provisioned, or it was provisioned by a CLI with different pinned versions. Run "catalyst provision" first.`,
      );
    }
  }

  private async bootstrap(
    target: CoolifyServerTarget,
    remote: RemoteTarget,
    privilege: Privilege,
    remoteBundle: string,
  ): Promise<void> {
    const spinner = this.logger.step(`Preparing Ansible on ${target.host}`);

    try {
      const result = await this.remoteShell.run({
        argv: [
          ...privilege.prefix,
          ...LOCK_COMMAND,
          'bash',
          `${remoteBundle}/bootstrap.sh`,
          this.venvDir(),
        ],
        stdin: privilege.stdinHead || undefined,
        target: remote,
        timeoutMs: BOOTSTRAP_TIMEOUT_MS,
      });
      this.assertBusy(result, 'provision', target);
      this.assertSuccess(result, 'Preparing Ansible', target);
      spinner.succeed(`Ansible is ready on ${target.host}`);
    } catch (error) {
      spinner.fail(`Preparing Ansible on ${target.host} failed`);
      throw error;
    }
  }

  private async cleanup(
    target: CoolifyServerTarget,
    remote: RemoteTarget,
    remoteDir: string,
  ): Promise<void> {
    try {
      await this.remoteShell.run({
        argv: ['rm', '-rf', remoteDir],
        target: remote,
        timeoutMs: PROBE_TIMEOUT_MS,
      });
    } catch (error) {
      // The run's own outcome is what the developer needs; a leftover temp directory is not.
      this.logger.warn(
        `Could not remove ${remoteDir} on ${target.host}: ${(error as Error).message}`,
      );
    }
  }

  private describePlaybookFailure(
    target: CoolifyServerTarget,
    result: RemoteRunResult,
    recap: ReturnType<typeof parseAnsibleRecap>,
  ): string {
    if (!recap || recap.failedTasks.length === 0) {
      return `The playbook failed on ${target.host} (exit ${result.exitCode}) before reporting a task result:\n${stderrTail(result.stderr) || stderrTail(result.stdout)}`;
    }

    const failures = recap.failedTasks.map(
      (task) =>
        `  - ${task.name}: ${task.message.slice(0, FAILURE_MESSAGE_LIMIT)}`,
    );
    return `The playbook failed on ${target.host}:\n${failures.join('\n')}`;
  }

  private async execute(
    target: CoolifyServerTarget,
    mode: Mode,
    options: { deployKeys: DeployKeyEntry[]; fullUpgrade: boolean },
  ): Promise<PlatformItem[]> {
    const remote = toRemoteTarget(target);
    const sudoMode = await this.preflight(target, remote);
    const privilege = this.privilegeFor(sudoMode);

    const adminPasswordRequired =
      mode === 'ensure' && (await this.rootUserIsAbsent(target, remote, privilege));
    if (adminPasswordRequired) {
      assertCoolifyAdminPassword(this.secrets.adminPassword);
    }

    const remoteDir = await this.makeRemoteDir(target, remote);

    try {
      const remoteBundle = `${remoteDir}/${basename(this.bundleDir)}`;
      if (mode === 'audit') {
        await this.assertVenvExists(target, remote);
      }

      await this.upload(target, remote, remoteDir);
      if (mode === 'ensure') {
        await this.bootstrap(target, remote, privilege, remoteBundle);
      }

      return await this.runPlaybook(target, remote, privilege, {
        adminPasswordRequired,
        deployKeys: options.deployKeys,
        fullUpgrade: options.fullUpgrade,
        mode,
        remoteBundle,
      });
    } finally {
      await this.cleanup(target, remote, remoteDir);
    }
  }

  private async makeRemoteDir(
    target: CoolifyServerTarget,
    remote: RemoteTarget,
  ): Promise<string> {
    const result = await this.remoteShell.run({
      argv: ['mktemp', '-d'],
      target: remote,
      timeoutMs: PROBE_TIMEOUT_MS,
    });
    this.assertSuccess(result, 'Creating the temporary directory', target);

    return result.stdout.trim();
  }

  private async preflight(
    target: CoolifyServerTarget,
    remote: RemoteTarget,
  ): Promise<SudoMode> {
    const spinner = this.logger.step(`Checking ${target.host}`);

    try {
      const result = await this.remoteShell.run({
        argv: ['sh', '-c', PREFLIGHT_PROBE_SCRIPT],
        target: remote,
        timeoutMs: PROBE_TIMEOUT_MS,
      });
      this.assertSuccess(result, 'The preflight probe', target);

      const facts = parsePreflight(result.stdout);
      const problems = checkPreflight(facts, {
        sudoPasswordSupplied: Boolean(this.secrets.sudoPassword),
      });
      if (problems.length > 0) {
        throw new Error(
          `${target.host} cannot be provisioned:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`,
        );
      }

      spinner.succeed(`${target.host} is ready to be provisioned`);
      return facts.sudo;
    } catch (error) {
      spinner.fail(`${target.host} did not pass the preflight`);
      throw error;
    }
  }

  private privilegeFor(sudoMode: SudoMode): Privilege {
    switch (sudoMode) {
      case 'password-required': {
        return {
          prefix: ['sudo', '-S', '-p', ''],
          stdinHead: `${this.secrets.sudoPassword}\n`,
        };
      }

      case 'passwordless': {
        return { prefix: ['sudo', '-n'], stdinHead: '' };
      }

      default: {
        return { prefix: [], stdinHead: '' };
      }
    }
  }

  private async rootUserIsAbsent(
    target: CoolifyServerTarget,
    remote: RemoteTarget,
    privilege: Privilege,
  ): Promise<boolean> {
    const result = await this.remoteShell.run({
      argv: [...privilege.prefix, 'sh', '-c', ROOT_USER_PROBE_SCRIPT],
      stdin: privilege.stdinHead || undefined,
      target: remote,
      timeoutMs: PROBE_TIMEOUT_MS,
    });
    this.assertSuccess(result, 'Reading the Coolify admin account', target);

    return parseRootUserState(result.stdout) === 'absent';
  }

  private async runPlaybook(
    target: CoolifyServerTarget,
    remote: RemoteTarget,
    privilege: Privilege,
    run: {
      adminPasswordRequired: boolean;
      deployKeys: DeployKeyEntry[];
      fullUpgrade: boolean;
      mode: Mode;
      remoteBundle: string;
    },
  ): Promise<PlatformItem[]> {
    const { adminPasswordRequired, deployKeys, fullUpgrade, mode, remoteBundle } = run;
    const verb = mode === 'audit' ? 'Auditing' : 'Provisioning';
    const spinner = this.logger.step(`${verb} ${target.host}`);

    const secrets: Record<string, string> = adminPasswordRequired
      ? { [ADMIN_PASSWORD_ENV_VAR]: this.secrets.adminPassword! }
      : {};

    const result = await this.remoteShell.run({
      argv: [
        ...privilege.prefix,
        ...LOCK_COMMAND,
        'bash',
        `${remoteBundle}/run-playbook.sh`,
        this.venvDir(),
        '-c',
        'local',
        '-i',
        'localhost,',
        '-e',
        JSON.stringify(buildPlaybookVars(target, { deployKeys, fullUpgrade })),
        ...(mode === 'audit' ? ['--check', '--diff'] : []),
        `${remoteBundle}/site.yml`,
      ],
      stdin: `${privilege.stdinHead}${JSON.stringify(secrets)}\n`,
      target: remote,
      timeoutMs: PLAYBOOK_TIMEOUT_MS,
    });

    if (result.exitCode === LOCK_BUSY_EXIT) {
      spinner.fail(`${target.host} is busy`);
      this.assertBusy(result, mode, target);
    }

    const recap = parseAnsibleRecap(result.stdout);
    if (result.exitCode !== 0 || !recap || recap.failed > 0 || recap.unreachable > 0) {
      spinner.fail(`${verb} ${target.host} failed`);
      throw new Error(this.describePlaybookFailure(target, result, recap));
    }

    spinner.succeed(`${verb} ${target.host} finished`);
    return recap.changedTasks.map((task) => splitTaskName(task));
  }

  private async upload(
    target: CoolifyServerTarget,
    remote: RemoteTarget,
    remoteDir: string,
  ): Promise<void> {
    const spinner = this.logger.step(`Uploading the playbook to ${target.host}`);

    try {
      await this.remoteShell.upload({
        localDir: this.bundleDir,
        remoteDir,
        target: remote,
      });
      spinner.succeed(`Playbook uploaded to ${target.host}`);
    } catch (error) {
      spinner.fail(`The playbook upload to ${target.host} failed`);
      throw error;
    }
  }

  private venvDir(): string {
    return `${VENV_ROOT}/${readRequirementsHash(this.bundleDir)}`;
  }
}
